"""
Data Service for PCWIP Backend
Handles /api/complaints filtering and /api/heatmap GeoJSON generation.
"""

import os
from pathlib import Path
from typing import Optional, Dict, Any, List
import pandas as pd
from datetime import datetime

DATA_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "complaints.csv"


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
        if not DATA_PATH.exists():
            print(f"[WARN] Data file not found at {DATA_PATH}")
            self.df = pd.DataFrame()
            return
        
        self.df = pd.read_csv(str(DATA_PATH))
        self.df["timestamp"] = pd.to_datetime(self.df["timestamp"])
        print(f"[+] Loaded {len(self.df)} complaints into DataService")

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
        if self.df is None or self.df.empty:
            self.load_data()

        filtered_df = self.df.copy()

        if start_date:
            try:
                dt_start = pd.to_datetime(start_date)
                filtered_df = filtered_df[filtered_df["timestamp"] >= dt_start]
            except Exception:
                pass

        if end_date:
            try:
                dt_end = pd.to_datetime(end_date)
                filtered_df = filtered_df[filtered_df["timestamp"] <= dt_end]
            except Exception:
                pass

        if fraud_type:
            filtered_df = filtered_df[filtered_df["fraud_type"].str.lower() == fraud_type.lower()]

        if withdrawal_type:
            filtered_df = filtered_df[filtered_df["withdrawal_type"].str.lower() == withdrawal_type.lower()]

        if status:
            filtered_df = filtered_df[filtered_df["status"].str.lower() == status.lower()]

        if min_amount is not None:
            filtered_df = filtered_df[filtered_df["fraud_amount"] >= min_amount]

        if max_amount is not None:
            filtered_df = filtered_df[filtered_df["fraud_amount"] <= max_amount]

        # City-based bounding box filtering if city query provided
        city_centers = {
            "mumbai": (19.0760, 72.8777, 0.4),
            "delhi": (28.6139, 77.2090, 0.5),
            "bengaluru": (12.9716, 77.5946, 0.35),
            "pune": (18.5204, 73.8567, 0.35),
            "hyderabad": (17.3850, 78.4867, 0.35),
        }
        if city and city.lower() in city_centers:
            c_lat, c_lng, radius_deg = city_centers[city.lower()]
            filtered_df = filtered_df[
                (filtered_df["victim_lat"].between(c_lat - radius_deg, c_lat + radius_deg)) &
                (filtered_df["victim_lng"].between(c_lng - radius_deg, c_lng + radius_deg))
            ]

        total_records = len(self.df)
        filtered_count = len(filtered_df)

        # Pagination & formatting
        paginated_df = filtered_df.iloc[offset : offset + limit]
        
        # Convert timestamp back to string format
        records = []
        for _, row in paginated_df.iterrows():
            records.append({
                "complaint_id": str(row["complaint_id"]),
                "timestamp": str(row["timestamp"]),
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
            "filtered_records": filtered_count,
            "limit": limit,
            "offset": offset,
            "data": records
        }

    def get_heatmap_geojson(self, cluster_metadata: dict) -> Dict[str, Any]:
        """
        Builds a standard GeoJSON FeatureCollection of withdrawal hotspot clusters
        with risk scores, intensity weights, and financial metrics.
        """
        features = []
        critical_count = 0
        high_count = 0
        medium_count = 0

        for cid, meta in cluster_metadata.items():
            risk_tier = meta.get("risk_tier", "MEDIUM")
            if risk_tier == "CRITICAL":
                critical_count += 1
            elif risk_tier == "HIGH":
                high_count += 1
            else:
                medium_count += 1

            feature = {
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [meta["centroid_lng"], meta["centroid_lat"]]  # GeoJSON standard: [lng, lat]
                },
                "properties": {
                    "cluster_id": int(cid),
                    "risk_score": float(meta["risk_score"]),
                    "risk_tier": risk_tier,
                    "complaint_count": int(meta["complaint_count"]),
                    "total_fraud_amount": int(meta["total_fraud_amount"]),
                    "avg_fraud_amount": float(meta["avg_fraud_amount"]),
                    "radius_km": float(meta["radius_km"]),
                    "top_fraud_type": str(meta["top_fraud_type"]),
                    "top_withdrawal_type": str(meta["top_withdrawal_type"]),
                    "intensity": round(meta["risk_score"] / 100.0, 2)
                }
            }
            features.append(feature)

        return {
            "type": "FeatureCollection",
            "features": features,
            "summary": {
                "total_clusters": len(features),
                "critical_clusters": critical_count,
                "high_risk_clusters": high_count,
                "medium_risk_clusters": medium_count,
                "generated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
            }
        }
