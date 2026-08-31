"""
PCWIP - Predictive Cybercrime Withdrawal Intelligence Platform
Predictive Inference Module:
Loads trained model from ml/model.pkl and predicts probable withdrawal hotspot zones.
"""

import os
import joblib
import numpy as np
import pandas as pd
from datetime import datetime


def haversine(lat1, lon1, lat2, lon2):
    """Calculate the great circle distance in kilometers between two points on Earth."""
    r = 6371.0088
    phi1, phi2 = np.radians(lat1), np.radians(lat2)
    dphi = np.radians(lat2 - lat1)
    dlambda = np.radians(lon2 - lon1)
    a = np.sin(dphi / 2.0) ** 2 + np.cos(phi1) * np.cos(phi2) * np.sin(dlambda / 2.0) ** 2
    return float(2 * r * np.arcsin(np.sqrt(a)))


class PCWIPPredictor:
    def __init__(self, model_path: str = "ml/model.pkl"):
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Trained model not found at {model_path}. Please run ml/risk_model.py first.")
        
        self.bundle = joblib.load(model_path)
        self.classifier = self.bundle["classifier"]
        self.classes = self.bundle["classes"]
        self.feature_cols = self.bundle["feature_cols"]
        self.fraud_types = self.bundle["fraud_types"]
        self.cluster_metadata = self.bundle["cluster_metadata"]
        self.metrics = self.bundle["metrics"]

    def predict(
        self,
        victim_lat: float,
        victim_lng: float,
        fraud_amount: float,
        fraud_type: str,
        timestamp_str: str = None,
        top_k: int = 3
    ) -> dict:
        """
        Predicts top probable withdrawal hotspot clusters for a given cybercrime complaint.
        """
        if timestamp_str is None:
            t = datetime.now()
        else:
            try:
                t = datetime.strptime(timestamp_str, "%Y-%m-%d %H:%M:%S")
            except ValueError:
                t = datetime.now()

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

        # One-hot encoded columns for fraud types (e.g. ft_UPI Fraud, ft_OTP Fraud)
        for ft in self.fraud_types:
            col_name = f"ft_{ft}"
            feature_dict[col_name] = [1.0 if ft == fraud_type else 0.0]

        X_input = pd.DataFrame(feature_dict)
        # Ensure column ordering matches training
        X_input = X_input[self.feature_cols]

        # Predict probabilities
        probabilities = self.classifier.predict_proba(X_input)[0]
        top_indices = np.argsort(probabilities)[::-1][:top_k]

        predictions = []
        for idx in top_indices:
            cid = int(self.classes[idx])
            prob = float(probabilities[idx])
            meta = self.cluster_metadata.get(cid, {})

            centroid_lat = meta.get("centroid_lat", victim_lat)
            centroid_lng = meta.get("centroid_lng", victim_lng)
            distance_km = round(haversine(victim_lat, victim_lng, centroid_lat, centroid_lng), 2)

            predictions.append({
                "cluster_id": cid,
                "confidence_score": round(prob * 100, 2),
                "risk_score": meta.get("risk_score", 50.0),
                "risk_tier": meta.get("risk_tier", "MEDIUM"),
                "predicted_withdrawal_lat": centroid_lat,
                "predicted_withdrawal_lng": centroid_lng,
                "cluster_radius_km": meta.get("radius_km", 1.0),
                "distance_from_victim_km": distance_km,
                "historical_complaints": meta.get("complaint_count", 0),
                "historical_fraud_amount": meta.get("total_fraud_amount", 0),
                "top_withdrawal_type": meta.get("top_withdrawal_type", "ATM")
            })

        primary_prediction = predictions[0]

        return {
            "query": {
                "victim_location": {"lat": victim_lat, "lng": victim_lng},
                "fraud_amount": fraud_amount,
                "fraud_type": fraud_type,
                "timestamp": t.strftime("%Y-%m-%d %H:%M:%S")
            },
            "primary_prediction": primary_prediction,
            "alternative_predictions": predictions[1:],
            "model_metrics": self.metrics
        }


if __name__ == "__main__":
    predictor = PCWIPPredictor()
    
    print("=" * 75)
    print("PCWIP WITHDRAWAL PREDICTION & RISK INTELLIGENCE ENGINE")
    print("=" * 75)
    print(f"Model Accuracy (Top-1) : {predictor.metrics['top1_accuracy'] * 100:.1f}%")
    print(f"Model Accuracy (Top-3) : {predictor.metrics['top3_accuracy'] * 100:.1f}%")
    print(f"Hotspot Clusters       : {predictor.metrics['num_clusters']}")
    print(f"Silhouette Score       : {predictor.metrics['silhouette_score']}")

    # Sample Test Complaints
    sample_tests = [
        {
            "city": "Pune",
            "lat": 18.5204,
            "lng": 73.8567,
            "amount": 25000,
            "fraud_type": "UPI Fraud",
            "time": "2026-08-27 15:30:00"
        },
        {
            "city": "Mumbai",
            "lat": 19.0760,
            "lng": 72.8777,
            "amount": 180000,
            "fraud_type": "Fake Investment",
            "time": "2026-08-27 18:00:00"
        },
        {
            "city": "Delhi NCR",
            "lat": 28.6139,
            "lng": 77.2090,
            "amount": 12500,
            "fraud_type": "OTP Fraud",
            "time": "2026-08-27 11:15:00"
        }
    ]

    for test in sample_tests:
        print("\n" + "-" * 75)
        print(f"[*] TEST CASE: {test['city']} | Type: {test['fraud_type']} | Amount: INR {test['amount']:,}")
        print(f"    Victim Location: ({test['lat']}, {test['lng']}) at {test['time']}")
        
        result = predictor.predict(
            victim_lat=test["lat"],
            victim_lng=test["lng"],
            fraud_amount=test["amount"],
            fraud_type=test["fraud_type"],
            timestamp_str=test["time"]
        )

        p = result["primary_prediction"]
        print(f"\n    [!] PRIMARY PREDICTION:")
        print(f"        - Predicted Hotspot Cluster : #{p['cluster_id']}")
        print(f"        - Confidence Score          : {p['confidence_score']}%")
        print(f"        - Hotspot Risk Score        : {p['risk_score']}/100 [{p['risk_tier']}]")
        print(f"        - Predicted Withdrawal Area : ({p['predicted_withdrawal_lat']}, {p['predicted_withdrawal_lng']})")
        print(f"        - Estimated Distance        : {p['distance_from_victim_km']} km")
        print(f"        - Expected Cash-out Method  : {p['top_withdrawal_type']}")
        print(f"        - Historical Cluster Volume : {p['historical_complaints']} complaints (INR {p['historical_fraud_amount']:,})")
