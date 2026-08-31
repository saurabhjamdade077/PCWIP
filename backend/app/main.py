"""
PCWIP - Predictive Cybercrime Withdrawal Intelligence Platform
FastAPI Application Entrypoint
"""

from typing import Optional, List
from fastapi import FastAPI, HTTPException, Query, Path, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime

from app.database import (
    init_db, 
    fetch_alerts, 
    acknowledge_alert, 
    fetch_notifications, 
    create_notification, 
    get_notification_summary
)
from app.data_service import DataService
from app.ml_service import MLService
from app.auth import (
    DEMO_USERS_DB,
    LoginRequest,
    LoginResponse,
    UserProfile,
    create_access_token,
    verify_password,
    get_current_user,
    require_admin
)
from app.schemas import (
    ComplaintsResponse,
    PredictRequest,
    PredictResponse,
    AcknowledgeRequest,
    AlertItem,
    NotificationItem,
    NotificationsResponse,
    NotificationSimulateRequest
)

# Initialize FastAPI App
app = FastAPI(
    title="PCWIP REST API",
    description="Predictive Cybercrime Withdrawal Intelligence Platform API Engine",
    version="1.0.0"
)

# Enable CORS for React Frontend and external consumers
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Service Singletons
data_service = DataService.get_instance()
ml_service = MLService.get_instance()


@app.on_event("startup")
def startup_event():
    """Initialize database and seed alerts on application startup."""
    cluster_meta = ml_service.cluster_metadata
    init_db(seed_clusters=cluster_meta)
    print("[+] PCWIP FastAPI Backend initialized successfully")


@app.get("/")
def root():
    return {
        "platform": "PCWIP",
        "name": "Predictive Cybercrime Withdrawal Intelligence Platform",
        "status": "online",
        "timestamp": datetime.utcnow().isoformat(),
        "endpoints": [
            "POST /api/auth/login",
            "GET /api/auth/me",
            "GET /api/auth/users",
            "GET /api/complaints",
            "GET /api/heatmap",
            "POST /api/predict",
            "GET /api/alerts",
            "POST /api/alerts/{id}/acknowledge"
        ]
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "pcwip-backend",
        "records_loaded": len(data_service.df) if data_service.df is not None else 0,
        "ml_model_loaded": ml_service.classifier is not None,
        "timestamp": datetime.utcnow().isoformat()
    }


# ==========================================
# AUTHENTICATION & RBAC ENDPOINTS
# ==========================================
@app.post(
    "/api/auth/login",
    response_model=LoginResponse,
    summary="Authenticate LEA Officer or Admin and issue JWT Token"
)
def login(payload: LoginRequest):
    user_record = DEMO_USERS_DB.get(payload.username)
    if not user_record or not verify_password(payload.password, user_record["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password. Please check your credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Generate JWT
    token = create_access_token(data={
        "sub": user_record["username"],
        "role": user_record["role"],
        "name": user_record["full_name"],
        "badge": user_record["badge_number"]
    })

    user_profile = UserProfile(
        username=user_record["username"],
        full_name=user_record["full_name"],
        role=user_record["role"],
        badge_number=user_record["badge_number"],
        unit=user_record["unit"],
        status=user_record["status"],
        created_at=user_record["created_at"]
    )

    return LoginResponse(
        access_token=token,
        token_type="bearer",
        user=user_profile
    )


@app.get(
    "/api/auth/me",
    response_model=UserProfile,
    summary="Get current authenticated user profile"
)
def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    return UserProfile(**current_user)


@app.get(
    "/api/auth/users",
    response_model=List[UserProfile],
    summary="Admin only: List all registered LEA Officers & Admins"
)
def list_system_users(admin: dict = Depends(require_admin)):
    users = []
    for u in DEMO_USERS_DB.values():
        clean_user = u.copy()
        clean_user.pop("hashed_password", None)
        users.append(UserProfile(**clean_user))
    return users


# ==========================================
# 1. GET /api/complaints
# ==========================================
@app.get(
    "/api/complaints",
    response_model=ComplaintsResponse,
    summary="Get paginated cybercrime complaints with flexible filters"
)
def get_complaints(
    start_date: Optional[str] = Query(None, description="Filter from timestamp (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="Filter to timestamp (YYYY-MM-DD)"),
    fraud_type: Optional[str] = Query(None, description="Filter by fraud type (e.g. UPI Fraud, Phishing)"),
    withdrawal_type: Optional[str] = Query(None, description="Filter by withdrawal type (ATM, Bank Branch, UPI Cash-out)"),
    status: Optional[str] = Query(None, description="Filter by status (Reported, Under Investigation, Resolved)"),
    min_amount: Optional[float] = Query(None, description="Minimum fraud amount in INR"),
    max_amount: Optional[float] = Query(None, description="Maximum fraud amount in INR"),
    city: Optional[str] = Query(None, description="Filter by city (Mumbai, Delhi, Bengaluru, Pune, Hyderabad)"),
    limit: int = Query(50, ge=1, le=1000, description="Records limit per page"),
    offset: int = Query(0, ge=0, description="Records offset")
):
    result = data_service.get_complaints(
        start_date=start_date,
        end_date=end_date,
        fraud_type=fraud_type,
        withdrawal_type=withdrawal_type,
        status=status,
        min_amount=min_amount,
        max_amount=max_amount,
        city=city,
        limit=limit,
        offset=offset
    )
    return result


# ==========================================
# 2. GET /api/heatmap
# ==========================================
@app.get(
    "/api/heatmap",
    summary="Get GeoJSON FeatureCollection of withdrawal hotspot clusters for map heatmaps"
)
def get_heatmap():
    cluster_meta = ml_service.cluster_metadata
    if not cluster_meta:
        ml_service.load_model()
        cluster_meta = ml_service.cluster_metadata

    geojson_data = data_service.get_heatmap_geojson(cluster_meta)
    return geojson_data


# ==========================================
# 3. POST /api/predict
# ==========================================
@app.post(
    "/api/predict",
    response_model=PredictResponse,
    summary="Predict probable withdrawal hotspot zone for a given complaint"
)
def predict_withdrawal_zone(payload: PredictRequest):
    try:
        result = ml_service.predict(
            victim_lat=payload.victim_lat,
            victim_lng=payload.victim_lng,
            fraud_amount=payload.fraud_amount,
            fraud_type=payload.fraud_type,
            timestamp_str=payload.timestamp
        )
        return {
            "status": "success",
            **result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")


# ==========================================
# 4. GET /api/alerts
# ==========================================
@app.get(
    "/api/alerts",
    summary="Get high-risk withdrawal hotspot alerts"
)
def get_alerts(
    min_risk_score: float = Query(0.0, ge=0.0, le=100.0, description="Filter alerts by minimum risk score"),
    status: Optional[str] = Query(None, description="Filter by status (ACTIVE, ACKNOWLEDGED)")
):
    alerts = fetch_alerts(min_risk=min_risk_score, status=status)
    return {
        "total_alerts": len(alerts),
        "alerts": alerts
    }


# ==========================================
# 5. POST /api/alerts/{id}/acknowledge
# ==========================================
@app.post(
    "/api/alerts/{alert_id}/acknowledge",
    summary="Acknowledge an active high-risk alert"
)
def acknowledge_alert_endpoint(
    alert_id: int = Path(..., description="ID of the alert to acknowledge"),
    payload: Optional[AcknowledgeRequest] = None
):
    by_user = payload.acknowledged_by if payload and payload.acknowledged_by else "Investigation Officer"
    notes = payload.notes if payload and payload.notes else "Alert reviewed by field team"

    updated_alert = acknowledge_alert(alert_id=alert_id, acknowledged_by=by_user, notes=notes)
    if not updated_alert:
        raise HTTPException(status_code=404, detail=f"Alert with ID {alert_id} not found")

    return {
        "status": "success",
        "message": f"Alert #{alert_id} successfully marked as ACKNOWLEDGED",
        "alert": updated_alert
    }


# ==========================================
# 6. GET /api/notifications
# ==========================================
@app.get(
    "/api/notifications",
    response_model=NotificationsResponse,
    summary="Get simulated tactical notifications log with filters and summary"
)
def get_notifications(
    recipient: Optional[str] = Query(None, description="Filter by recipient unit / officer"),
    channel: Optional[str] = Query(None, description="Filter by dispatch channel (SMS, Email, SMS + Email)"),
    risk_tier: Optional[str] = Query(None, description="Filter by risk tier (CRITICAL, HIGH, MEDIUM)"),
    search: Optional[str] = Query(None, description="Search query across message, recipient, or zone"),
    limit: int = Query(50, ge=1, le=200, description="Records limit per page"),
    offset: int = Query(0, ge=0, description="Records offset")
):
    notif_data = fetch_notifications(
        recipient=recipient,
        channel=channel,
        risk_tier=risk_tier,
        search=search,
        limit=limit,
        offset=offset
    )
    summary = get_notification_summary()

    return {
        "total_records": notif_data["total_records"],
        "limit": notif_data["limit"],
        "offset": notif_data["offset"],
        "summary": summary,
        "data": notif_data["data"]
    }


# ==========================================
# 7. POST /api/notifications/simulate
# ==========================================
@app.post(
    "/api/notifications/simulate",
    response_model=NotificationItem,
    summary="Trigger a new simulated high-risk dispatch notification"
)
def simulate_notification(payload: NotificationSimulateRequest):
    new_notif = create_notification(
        cluster_id=payload.cluster_id or 3,
        recipient=payload.recipient or "LEA Officer - Mumbai Cyber Crime Cell",
        channel=payload.channel or "SMS + Email",
        zone_name=payload.zone_name or "Hotspot #3 - State Bank of India ATM (Mumbai)",
        risk_tier=payload.risk_tier or "CRITICAL",
        risk_score=payload.risk_score or 89.4,
        message_preview=payload.message_preview,
        status="Sent (Simulated)"
    )
    if not new_notif:
        raise HTTPException(status_code=500, detail="Failed to log simulated notification dispatch")

    return new_notif
