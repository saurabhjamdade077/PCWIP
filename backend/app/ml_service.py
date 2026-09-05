"""
ML Service for PCWIP Backend
Loads /ml/model.pkl and handles fast inference for predict endpoint.
"""

import os
import joblib
import numpy as np
import pandas as pd
from datetime import datetime
from pathlib import Path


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


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great circle distance in kilometers between two points."""
    r = 6371.0088
    phi1, phi2 = np.radians(lat1), np.radians(lat2)
    dphi = np.radians(lat2 - lat1)
    dlambda = np.radians(lon2 - lon1)
    a = np.sin(dphi / 2.0) ** 2 + np.cos(phi1) * np.cos(phi2) * np.sin(dlambda / 2.0) ** 2
    return float(2 * r * np.arcsin(np.sqrt(a)))


class MLService:
    _instance = None

    def __init__(self):
        self.bundle = None
        self.classifier = None
        self.classes = []
        self.feature_cols = []
        self.fraud_types = []
        self.cluster_metadata = {}
        self.metrics = {}
        self.load_model()

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = MLService()
        return cls._instance

    def load_model(self):
        model_candidates = [
            "../../ml/model.pkl",
            "../../../ml/model.pkl",
            "../../cyber_PCWIP/ml/model.pkl",
            "../../PCWIP/ml/model.pkl",
            "ml/model.pkl",
            "../ml/model.pkl"
        ]
        model_path = find_file_in_candidates(model_candidates)

        if not model_path:
            print("[WARN] Model bundle not found in candidate paths.")
            return
        
        try:
            self.bundle = joblib.load(str(model_path))
            self.classifier = self.bundle["classifier"]
            self.classes = self.bundle["classes"]
            self.feature_cols = self.bundle["feature_cols"]
            self.fraud_types = self.bundle["fraud_types"]
            self.cluster_metadata = self.bundle["cluster_metadata"]
            self.metrics = self.bundle["metrics"]
            print(f"[+] Loaded ML model from {model_path} ({len(self.classes)} clusters)")
        except Exception as e:
            print(f"[ERROR] Failed to load ML model from {model_path}: {e}")

    def predict(
        self,
        victim_lat: float,
        victim_lng: float,
        fraud_amount: float,
        fraud_type: str,
        timestamp_str: str = None,
        top_k: int = 3
    ) -> dict:
        if self.classifier is None:
            self.load_model()
            if self.classifier is None:
                raise RuntimeError("ML Model is not loaded. Please ensure /ml/model.pkl exists.")

        if timestamp_str is None:
            t = datetime.utcnow()
        else:
            try:
                t = datetime.strptime(timestamp_str, "%Y-%m-%d %H:%M:%S")
            except ValueError:
                t = datetime.utcnow()

        hour = t.hour
        dayofweek = t.weekday()
        log_amount = np.log1p(fraud_amount)

        # Build feature DataFrame with exact columns expected by the trained model
        feature_dict = {
            "victim_lat": [victim_lat],
            "victim_lng": [victim_lng],
            "log_amount": [log_amount],
            "hour": [hour],
            "dayofweek": [dayofweek]
        }

        # One-hot encoded columns for fraud types
        for ft in self.fraud_types:
            col_name = f"ft_{ft}"
            feature_dict[col_name] = [1.0 if ft == fraud_type else 0.0]

        X_input = pd.DataFrame(feature_dict)
        X_input = X_input[self.feature_cols]

        probabilities = self.classifier.predict_proba(X_input)[0]
        top_indices = np.argsort(probabilities)[::-1][:top_k]

        # Load real locations for nearest landmark resolution if available
        real_locs_df = None
        real_locs_candidates = [
            "../../data/real_locations.csv",
            "../../../data/real_locations.csv",
            "../../cyber_PCWIP/data/real_locations.csv",
            "../../PCWIP/data/real_locations.csv",
            "data/real_locations.csv",
            "../data/real_locations.csv"
        ]
        real_locs_path = find_file_in_candidates(real_locs_candidates)
        if real_locs_path:
            try:
                real_locs_df = pd.read_csv(str(real_locs_path))
            except Exception:
                real_locs_df = None

        predictions = []
        for idx in top_indices:
            cid = int(self.classes[idx])
            prob = float(probabilities[idx])
            meta = self.cluster_metadata.get(cid, {})

            centroid_lat = meta.get("centroid_lat", victim_lat)
            centroid_lng = meta.get("centroid_lng", victim_lng)
            distance_km = round(haversine(victim_lat, victim_lng, centroid_lat, centroid_lng), 2)

            # Resolve nearest landmark or city area name
            area_name = f"Cluster #{cid} Withdrawal Hub"
            if real_locs_df is not None and not real_locs_df.empty:
                dists = [haversine(centroid_lat, centroid_lng, r_lat, r_lng) 
                         for r_lat, r_lng in zip(real_locs_df["lat"], real_locs_df["lng"])]
                min_idx = int(np.argmin(dists))
                nearest_row = real_locs_df.iloc[min_idx]
                area_name = f"{nearest_row['name']} ({nearest_row['city']})"

            predictions.append({
                "cluster_id": cid,
                "confidence_score": round(prob * 100, 2),
                "risk_score": meta.get("risk_score", 50.0),
                "risk_tier": meta.get("risk_tier", "MEDIUM"),
                "area_name": area_name,
                "predicted_withdrawal_lat": centroid_lat,
                "predicted_withdrawal_lng": centroid_lng,
                "cluster_radius_km": meta.get("radius_km", 1.0),
                "distance_from_victim_km": distance_km,
                "historical_complaints": meta.get("complaint_count", 0),
                "historical_fraud_amount": meta.get("total_fraud_amount", 0),
                "top_withdrawal_type": meta.get("top_withdrawal_type", "ATM")
            })

        return {
            "query": {
                "victim_lat": victim_lat,
                "victim_lng": victim_lng,
                "fraud_amount": fraud_amount,
                "fraud_type": fraud_type,
                "timestamp": t.strftime("%Y-%m-%d %H:%M:%S")
            },
            "primary_prediction": predictions[0],
            "alternative_predictions": predictions[1:],
            "model_metrics": self.metrics
        }
