"""
Pydantic Schemas for PCWIP API Endpoints
"""

from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field


class ComplaintItem(BaseModel):
    complaint_id: str
    timestamp: str
    victim_lat: float
    victim_lng: float
    fraud_amount: int
    fraud_type: str
    withdrawal_lat: float
    withdrawal_lng: float
    withdrawal_type: str
    status: str


class ComplaintsResponse(BaseModel):
    total_records: int
    filtered_records: int
    limit: int
    offset: int
    data: List[ComplaintItem]


class PredictRequest(BaseModel):
    victim_lat: float = Field(..., description="Latitude of victim location", example=18.5204)
    victim_lng: float = Field(..., description="Longitude of victim location", example=73.8567)
    fraud_amount: float = Field(..., description="Fraud amount in INR", example=25000.0)
    fraud_type: str = Field(..., description="Category of fraud (e.g. UPI Fraud, OTP Fraud, Fake Investment)", example="UPI Fraud")
    timestamp: Optional[str] = Field(None, description="Complaint timestamp YYYY-MM-DD HH:MM:SS", example="2026-08-27 15:30:00")


class PredictionZone(BaseModel):
    cluster_id: int
    confidence_score: float
    risk_score: float
    risk_tier: str
    area_name: Optional[str] = "Identified Hotspot Zone"
    predicted_withdrawal_lat: float
    predicted_withdrawal_lng: float
    cluster_radius_km: float
    distance_from_victim_km: float
    historical_complaints: int
    historical_fraud_amount: int
    top_withdrawal_type: str


class PredictResponse(BaseModel):
    status: str
    query: Dict[str, Any]
    primary_prediction: PredictionZone
    alternative_predictions: List[PredictionZone]
    model_metrics: Dict[str, Any]


class AcknowledgeRequest(BaseModel):
    acknowledged_by: Optional[str] = "Investigation Officer"
    notes: Optional[str] = "Patrol dispatched to target withdrawal node"


class AlertItem(BaseModel):
    id: int
    cluster_id: int
    title: str
    risk_tier: str
    risk_score: float
    centroid_lat: float
    centroid_lng: float
    complaint_count: int
    total_fraud_amount: int
    top_fraud_type: str
    top_withdrawal_type: str
    status: str
    created_at: str
    acknowledged_at: Optional[str] = None
    acknowledged_by: Optional[str] = None
    notes: Optional[str] = None


class NotificationItem(BaseModel):
    id: int
    alert_id: Optional[int] = None
    cluster_id: int
    timestamp: str
    recipient: str
    channel: str
    zone_name: str
    risk_tier: str
    risk_score: float
    message_preview: str
    status: str


class NotificationsResponse(BaseModel):
    total_records: int
    limit: int
    offset: int
    summary: Dict[str, int]
    data: List[NotificationItem]


class NotificationSimulateRequest(BaseModel):
    cluster_id: Optional[int] = 3
    recipient: Optional[str] = "LEA Officer - Mumbai Cyber Crime Cell"
    channel: Optional[str] = "SMS + Email"
    zone_name: Optional[str] = "Hotspot #3 - State Bank of India ATM (Mumbai)"
    risk_tier: Optional[str] = "CRITICAL"
    risk_score: Optional[float] = 89.4
    message_preview: Optional[str] = None
