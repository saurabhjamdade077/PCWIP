"""
PCWIP SQLite Database Module for Alerts and Notification Log Management
"""

import sqlite3
import os
import random
from datetime import datetime, timedelta
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "pcwip.db"

RECIPIENT_UNITS = [
    "LEA Officer - Mumbai Cyber Crime Cell",
    "Inspector R. Patil - Pune Cyber Cell",
    "Rapid Intervention Patrol - Delhi NCR Cyber Unit",
    "Duty Officer - Bengaluru Cyber Command",
    "Cyber Crime Investigation Unit - Hyderabad",
    "Mule Account Interception Squad - Maharashtra Police",
    "Chief Admin K. Deshmukh - Cyber Defense HQ"
]

CHANNELS = ["SMS", "Email", "SMS + Email"]


def get_db_connection():
    """Create and return a SQLite connection with dict-like row access."""
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db(seed_clusters: dict = None):
    """Initialize alerts and notifications tables and populate initial records."""
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Alerts Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cluster_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            risk_tier TEXT NOT NULL,
            risk_score REAL NOT NULL,
            centroid_lat REAL NOT NULL,
            centroid_lng REAL NOT NULL,
            complaint_count INTEGER NOT NULL,
            total_fraud_amount INTEGER NOT NULL,
            top_fraud_type TEXT NOT NULL,
            top_withdrawal_type TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'ACTIVE',
            created_at TEXT NOT NULL,
            acknowledged_at TEXT,
            acknowledged_by TEXT,
            notes TEXT
        )
    """)

    # 2. Notifications Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            alert_id INTEGER,
            cluster_id INTEGER NOT NULL,
            timestamp TEXT NOT NULL,
            recipient TEXT NOT NULL,
            channel TEXT NOT NULL,
            zone_name TEXT NOT NULL,
            risk_tier TEXT NOT NULL,
            risk_score REAL NOT NULL,
            message_preview TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Sent (Simulated)'
        )
    """)
    conn.commit()

    # Seed initial alerts from high-risk clusters if table is empty
    cursor.execute("SELECT COUNT(*) as count FROM alerts")
    alerts_count = cursor.fetchone()["count"]

    if alerts_count == 0 and seed_clusters:
        now = datetime.utcnow()
        for cid, meta in seed_clusters.items():
            if meta.get("risk_score", 0) >= 50.0:  # High and Critical clusters
                title = f"High-Density Withdrawal Alert #{cid} [{meta.get('risk_tier', 'HIGH')}]"
                now_str = (now - timedelta(minutes=random.randint(10, 300))).strftime("%Y-%m-%d %H:%M:%S")
                cursor.execute("""
                    INSERT INTO alerts (
                        cluster_id, title, risk_tier, risk_score, centroid_lat, centroid_lng,
                        complaint_count, total_fraud_amount, top_fraud_type, top_withdrawal_type,
                        status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
                """, (
                    cid,
                    title,
                    meta.get("risk_tier", "HIGH"),
                    meta.get("risk_score", 50.0),
                    meta.get("centroid_lat", 0.0),
                    meta.get("centroid_lng", 0.0),
                    meta.get("complaint_count", 0),
                    meta.get("total_fraud_amount", 0),
                    meta.get("top_fraud_type", "UPI Fraud"),
                    meta.get("top_withdrawal_type", "ATM"),
                    now_str
                ))
        conn.commit()

    # Seed initial simulated notifications from High/Critical alerts if table is empty
    cursor.execute("SELECT COUNT(*) as count FROM notifications")
    notif_count = cursor.fetchone()["count"]

    if notif_count == 0:
        cursor.execute("SELECT * FROM alerts WHERE risk_score >= 50.0 ORDER BY risk_score DESC")
        high_alerts = cursor.fetchall()
        now = datetime.utcnow()

        for idx, alt in enumerate(high_alerts):
            recipient = RECIPIENT_UNITS[idx % len(RECIPIENT_UNITS)]
            channel = CHANNELS[idx % len(CHANNELS)]
            tier = alt["risk_tier"]
            score = alt["risk_score"]
            cid = alt["cluster_id"]
            zone_name = f"Hotspot #{cid} ({alt['top_withdrawal_type']})"
            time_str = (now - timedelta(minutes=random.randint(5, 180))).strftime("%Y-%m-%d %H:%M:%S")

            msg = f"[{tier} ALERT #{cid}] High withdrawal velocity detected at {zone_name} (Risk: {score}/100, Loss: ₹{alt['total_fraud_amount']:,}). Immediate patrol response dispatched."

            cursor.execute("""
                INSERT INTO notifications (
                    alert_id, cluster_id, timestamp, recipient, channel,
                    zone_name, risk_tier, risk_score, message_preview, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Sent (Simulated)')
            """, (
                alt["id"],
                cid,
                time_str,
                recipient,
                channel,
                zone_name,
                tier,
                score,
                msg
            ))

        # Add 2-3 additional recent broadcast notifications for realism
        for j in range(3):
            cid = random.choice([3, 6, 8, 11])
            recipient = random.choice(RECIPIENT_UNITS)
            channel = random.choice(CHANNELS)
            tier = "CRITICAL" if j == 0 else "HIGH"
            score = round(78.5 + j * 3.2, 1)
            time_str = (now - timedelta(minutes=j * 15 + 4)).strftime("%Y-%m-%d %H:%M:%S")
            msg = f"[{tier} BROADCAST #{cid}] Coordinated ATM mule withdrawal surge detected (Score: {score}/100). CCTV surveillance and interception initiated."

            cursor.execute("""
                INSERT INTO notifications (
                    alert_id, cluster_id, timestamp, recipient, channel,
                    zone_name, risk_tier, risk_score, message_preview, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Sent (Simulated)')
            """, (
                j + 1,
                cid,
                time_str,
                recipient,
                channel,
                f"Hotspot Cluster #{cid}",
                tier,
                score,
                msg
            ))

        conn.commit()

    conn.close()


def fetch_alerts(min_risk: float = 0.0, status: str = None):
    """Retrieve alerts filtered by risk threshold and optional status."""
    conn = get_db_connection()
    cursor = conn.cursor()

    query = "SELECT * FROM alerts WHERE risk_score >= ?"
    params = [min_risk]

    if status:
        query += " AND status = ?"
        params.append(status.upper())

    query += " ORDER BY risk_score DESC, created_at DESC"
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    return [dict(row) for row in rows]


def acknowledge_alert(alert_id: int, acknowledged_by: str = "Investigation Officer", notes: str = None):
    """Update alert status to ACKNOWLEDGED."""
    conn = get_db_connection()
    cursor = conn.cursor()

    now_str = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    cursor.execute("""
        UPDATE alerts
        SET status = 'ACKNOWLEDGED', acknowledged_at = ?, acknowledged_by = ?, notes = ?
        WHERE id = ?
    """, (now_str, acknowledged_by, notes, alert_id))
    conn.commit()

    cursor.execute("SELECT * FROM alerts WHERE id = ?", (alert_id,))
    updated_row = cursor.fetchone()
    conn.close()

    if updated_row:
        return dict(updated_row)
    return None


def fetch_notifications(
    recipient: str = None,
    channel: str = None,
    risk_tier: str = None,
    search: str = None,
    limit: int = 50,
    offset: int = 0
):
    """Fetch notifications with search, filters, and pagination ordered newest first."""
    conn = get_db_connection()
    cursor = conn.cursor()

    query = "SELECT * FROM notifications WHERE 1=1"
    params = []

    if channel and channel.upper() != "ALL":
        query += " AND channel LIKE ?"
        params.append(f"%{channel}%")

    if risk_tier and risk_tier.upper() != "ALL":
        query += " AND risk_tier = ?"
        params.append(risk_tier.upper())

    if recipient and recipient.strip():
        query += " AND recipient LIKE ?"
        params.append(f"%{recipient}%")

    if search and search.strip():
        search_pattern = f"%{search}%"
        query += " AND (recipient LIKE ? OR zone_name LIKE ? OR message_preview LIKE ? OR risk_tier LIKE ?)"
        params.extend([search_pattern, search_pattern, search_pattern, search_pattern])

    # Count total matching records
    count_query = query.replace("SELECT *", "SELECT COUNT(*) as total")
    cursor.execute(count_query, params)
    total_count = cursor.fetchone()["total"]

    # Order newest first
    query += " ORDER BY id DESC, timestamp DESC LIMIT ? OFFSET ?"
    params.extend([limit, offset])

    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    return {
        "total_records": total_count,
        "limit": limit,
        "offset": offset,
        "data": [dict(r) for r in rows]
    }


def create_notification(
    alert_id: int = None,
    cluster_id: int = 1,
    recipient: str = "LEA Officer - Mumbai Cyber Cell",
    channel: str = "SMS + Email",
    zone_name: str = "Hotspot #1",
    risk_tier: str = "CRITICAL",
    risk_score: float = 85.0,
    message_preview: str = None,
    status: str = "Sent (Simulated)"
):
    """Insert a new simulated notification dispatch record."""
    conn = get_db_connection()
    cursor = conn.cursor()

    now_str = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    if not message_preview:
        message_preview = f"[{risk_tier} ALERT #{cluster_id}] Rapid cashout activity detected at {zone_name} (Risk: {risk_score}/100). Patrol alert dispatched."

    cursor.execute("""
        INSERT INTO notifications (
            alert_id, cluster_id, timestamp, recipient, channel,
            zone_name, risk_tier, risk_score, message_preview, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        alert_id,
        cluster_id,
        now_str,
        recipient,
        channel,
        zone_name,
        risk_tier,
        risk_score,
        message_preview,
        status
    ))
    conn.commit()
    new_id = cursor.lastrowid

    cursor.execute("SELECT * FROM notifications WHERE id = ?", (new_id,))
    row = cursor.fetchone()
    conn.close()

    return dict(row) if row else None


def get_notification_summary():
    """Calculate KPI statistics for the notification log."""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) as total FROM notifications")
    total = cursor.fetchone()["total"]

    cursor.execute("SELECT COUNT(*) as count FROM notifications WHERE risk_tier = 'CRITICAL'")
    critical_count = cursor.fetchone()["count"]

    cursor.execute("SELECT COUNT(*) as count FROM notifications WHERE channel LIKE '%SMS%'")
    sms_count = cursor.fetchone()["count"]

    cursor.execute("SELECT COUNT(*) as count FROM notifications WHERE channel LIKE '%Email%'")
    email_count = cursor.fetchone()["count"]

    conn.close()

    return {
        "total_notifications": total,
        "critical_dispatches": critical_count,
        "sms_dispatches": sms_count,
        "email_dispatches": email_count
    }
