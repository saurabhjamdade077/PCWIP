"""
Data Service for PCWIP Backend
Handles /api/complaints filtering and /api/heatmap GeoJSON generation.
"""

import os
from pathlib import Path
from typing import Optional, Dict, Any, List
import pandas as pd
from datetime import datetime


def find_file_in_candidates(relative_paths):
    """Find the first existing file among candidate paths."""
    base_dir = Path(__file__).resolve().parent
    for rel in relative_paths:
        candidate = (base_dir / rel).resolve()
        if candidate.exists():
            return candidate
        # Also check relative to CWD
        cwd_candidate = Path(rel).resolve()
        if cwd_candidate.exists():
            return cwd_candidate
    return None


class DataService:
    _instance = None

    def __init__(self):
        self.df = None
        self.load_data()

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = DataService()
        return cls._instance

    def load_data(self):
        complaints_candidates = [
            "../../data/complaints.csv",
            "../../../data/complaints.csv",
            "../../cyber_PCWIP/data/complaints.csv",
            "../../PCWIP/data/complaints.csv",
            "data/complaints.csv",
            "../data/complaints.csv"
        ]
        data_path = find_file_in_candidates(complaints_candidates)

        if not data_path:
            print("[WARN] Data file not found in candidate paths.")
            return

        try:
            self.df = pd.read_csv(str(data_path))
            self.df["timestamp"] = pd.to_datetime(self.df["timestamp"])
            print(f"[+] Loaded {len(self.df)} complaint records from {data_path}")
        except Exception as e:
            print(f"[ERROR] Failed to load data from {data_path}: {e}")

    def get_complaints(
        self,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        fraud_type: Optional[str] = None,
        withdrawal_type: Optional[str] = None,
        status: Optional[str] = None,
        min_amount: Optional[float] = None,
        max_amount: Optional[float] = None,
        city: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> Dict[str, Any]:
        if self.df is None:
            self.load_data()
            if self.df is None:
                return {
                    "total_records": 0,
                    "filtered_records": 0,
                    "limit": limit,
                    "offset": offset,
                    "data": []
                }

        filtered = self.df.copy()

        # Date range filter
        if start_date:
            try:
                sd = pd.to_datetime(start_date)
                filtered = filtered[filtered["timestamp"] >= sd]
            except Exception:
                pass

        if end_date:
            try:
                ed = pd.to_datetime(end_date) + pd.Timedelta(days=1)
                filtered = filtered[filtered["timestamp"] < ed]
            except Exception:
                pass

        # Fraud Type filter
        if fraud_type and fraud_type.upper() != "ALL":
            filtered = filtered[filtered["fraud_type"].str.lower() == fraud_type.lower()]

        # Withdrawal Type filter
        if withdrawal_type and withdrawal_type.upper() != "ALL":
            filtered = filtered[filtered["withdrawal_type"].str.lower() == withdrawal_type.lower()]

        # Status filter
        if status and status.upper() != "ALL":
            filtered = filtered[filtered["status"].str.lower() == status.lower()]

        # Amount filter
        if min_amount is not None:
            filtered = filtered[filtered["fraud_amount"] >= min_amount]
        if max_amount is not None:
            filtered = filtered[filtered["fraud_amount"] <= max_amount]

        # City filter (Spatial Geofence bounding box mapping)
        CITY_BBOXES = {
            "mumbai": (18.88, 19.30, 72.75, 73.10),
            "delhi": (28.40, 28.88, 76.90, 77.45),
            "bengaluru": (12.80, 13.15, 77.45, 77.78),
            "pune": (18.40, 18.68, 73.70, 74.00),
            "hyderabad": (17.25, 17.55, 78.30, 78.60)
        }

        if city and city.lower() in CITY_BBOXES:
            lat_min, lat_max, lng_min, lng_max = CITY_BBOXES[city.lower()]
            filtered = filtered[
                (filtered["victim_lat"] >= lat_min) &
                (filtered["victim_lat"] <= lat_max) &
                (filtered["victim_lng"] >= lng_min) &
                (filtered["victim_lng"] <= lng_max)
            ]

        total_records = len(self.df)
        filtered_records = len(filtered)

        # Sort descending by timestamp
        filtered = filtered.sort_values(by="timestamp", ascending=False)

        # Slice pagination
        paginated = filtered.iloc[offset: offset + limit]

        # Format rows
        records = []
        for _, row in paginated.iterrows():
            records.append({
                "complaint_id": str(row["complaint_id"]),
                "timestamp": row["timestamp"].strftime("%Y-%m-%d %H:%M:%S"),
                "victim_lat": float(row["victim_lat"]),
                "victim_lng": float(row["victim_lng"]),
                "fraud_amount": int(row["fraud_amount"]),
                "fraud_type": str(row["fraud_type"]),
                "withdrawal_lat": float(row["withdrawal_lat"]),
                "withdrawal_lng": float(row["withdrawal_lng"]),
                "withdrawal_type": str(row["withdrawal_type"]),
                "status": str(row["status"])
            })

        return {
            "total_records": total_records,
            "filtered_records": filtered_records,
            "limit": limit,
            "offset": offset,
            "data": records
        }

    def get_heatmap_geojson(self, cluster_metadata: dict) -> Dict[str, Any]:
        """Generate standard GeoJSON FeatureCollection of withdrawal hotspot clusters."""
        if not cluster_metadata:
            return {
                "type": "FeatureCollection",
                "features": []
            }

        features = []
        for cid, meta in cluster_metadata.items():
            lat = meta.get("centroid_lat")
            lng = meta.get("centroid_lng")
            if lat is None or lng is None or (lat == 0.0 and lng == 0.0):
                continue

            feature = {
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [float(lng), float(lat)]  # GeoJSON standard [lng, lat]
                },
                "properties": {
                    "cluster_id": int(cid),
                    "risk_score": float(meta.get("risk_score", 50.0)),
                    "risk_tier": str(meta.get("risk_tier", "MEDIUM")),
                    "complaint_count": int(meta.get("complaint_count", 0)),
                    "total_fraud_amount": int(meta.get("total_fraud_amount", 0)),
                    "avg_fraud_amount": float(meta.get("avg_fraud_amount", 0.0)),
                    "top_fraud_type": str(meta.get("top_fraud_type", "UPI Fraud")),
                    "top_withdrawal_type": str(meta.get("top_withdrawal_type", "ATM")),
                    "radius_km": float(meta.get("radius_km", 1.8))
                }
            }
            features.append(feature)

        return {
            "type": "FeatureCollection",
            "features": features,
            "summary": {
                "total_clusters": len(features),
                "critical_clusters": len([f for f in features if f["properties"]["risk_tier"] == "CRITICAL"]),
                "high_clusters": len([f for f in features if f["properties"]["risk_tier"] == "HIGH"])
            }
        }
