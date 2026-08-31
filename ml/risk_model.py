"""
PCWIP - Predictive Cybercrime Withdrawal Intelligence Platform
ML Risk & Hotspot Model Training Pipeline:
1. DBSCAN Geospatial Clustering of Withdrawal Hotspots
2. Comprehensive Risk Scoring Engine (0 - 100 Scale)
3. Random Forest Withdrawal Zone Predictor
4. Model Persistence & Performance Metrics
"""

import os
import joblib
import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    silhouette_score,
    top_k_accuracy_score
)
from sklearn.model_selection import train_test_split


def haversine_np(lat1, lon1, lat2, lon2):
    """Calculate the great circle distance in kilometers between two points on Earth."""
    r = 6371.0088
    phi1, phi2 = np.radians(lat1), np.radians(lat2)
    dphi = np.radians(lat2 - lat1)
    dlambda = np.radians(lon2 - lon1)
    a = np.sin(dphi / 2.0) ** 2 + np.cos(phi1) * np.cos(phi2) * np.sin(dlambda / 2.0) ** 2
    return 2 * r * np.arcsin(np.sqrt(a))


def compute_cluster_risk_scores(df: pd.DataFrame) -> dict:
    """
    Computes a multi-factor risk score (0-100 scale) for each discovered hotspot cluster.
    Factors:
    - Volume Intensity (35%): Number of complaints in cluster
    - Financial Severity (35%): Total and average fraud amount
    - High-Risk Fraud Density (20%): Proportion of severe scams (Fake Investment, Phishing, OTP)
    - Temporal Concentration (10%): Density during peak operational hours
    """
    cluster_metadata = {}
    valid_clusters = df[df["cluster_id"] != -1]
    
    if valid_clusters.empty:
        return cluster_metadata

    max_complaints = valid_clusters.groupby("cluster_id").size().max()
    max_amount = valid_clusters.groupby("cluster_id")["fraud_amount"].sum().max()

    for cid, group in valid_clusters.groupby("cluster_id"):
        count = len(group)
        total_amt = float(group["fraud_amount"].sum())
        avg_amt = float(group["fraud_amount"].mean())
        
        centroid_lat = float(group["withdrawal_lat"].mean())
        centroid_lng = float(group["withdrawal_lng"].mean())

        # Radius / Spread in km
        distances = haversine_np(centroid_lat, centroid_lng, group["withdrawal_lat"].values, group["withdrawal_lng"].values)
        radius_km = float(np.percentile(distances, 95)) if len(distances) > 0 else 0.5

        # 1. Volume Score (0 - 35)
        volume_score = (count / max_complaints) * 35.0

        # 2. Amount Score (0 - 35)
        amount_score = (total_amt / max_amount) * 35.0

        # 3. High Risk Fraud Types (0 - 20)
        # Fake Investment (weight 1.5), Phishing (1.2), OTP Fraud (1.0), Loan App (0.9), UPI (0.8)
        weights_map = {
            "Fake Investment": 1.5,
            "Phishing": 1.2,
            "OTP Fraud": 1.0,
            "Loan App Fraud": 0.9,
            "UPI Fraud": 0.8
        }
        type_weights = group["fraud_type"].map(weights_map).mean()
        severity_score = min(20.0, (type_weights / 1.5) * 20.0)

        # 4. Temporal Concentration Score (0 - 10)
        # Peak operational hours (12:00 to 22:00)
        group_hours = pd.to_datetime(group["timestamp"]).dt.hour
        peak_ratio = ((group_hours >= 12) & (group_hours <= 22)).mean()
        temporal_score = peak_ratio * 10.0

        total_risk_score = round(volume_score + amount_score + severity_score + temporal_score, 1)
        total_risk_score = min(100.0, max(1.0, total_risk_score))

        # Risk Classification
        if total_risk_score >= 75:
            risk_tier = "CRITICAL"
        elif total_risk_score >= 50:
            risk_tier = "HIGH"
        elif total_risk_score >= 30:
            risk_tier = "MEDIUM"
        else:
            risk_tier = "LOW"

        top_fraud = group["fraud_type"].value_counts().index[0]
        top_withdrawal = group["withdrawal_type"].value_counts().index[0]

        cluster_metadata[int(cid)] = {
            "cluster_id": int(cid),
            "centroid_lat": round(centroid_lat, 6),
            "centroid_lng": round(centroid_lng, 6),
            "radius_km": round(radius_km, 2),
            "complaint_count": int(count),
            "total_fraud_amount": int(total_amt),
            "avg_fraud_amount": round(avg_amt, 2),
            "risk_score": total_risk_score,
            "risk_tier": risk_tier,
            "top_fraud_type": top_fraud,
            "top_withdrawal_type": top_withdrawal
        }

    return cluster_metadata


def train_pipeline(data_path: str = "data/complaints.csv", model_output_path: str = "ml/model.pkl"):
    print("=" * 70)
    print("PCWIP ML MODEL TRAINING & GEOSPATIAL CLUSTERING PIPELINE")
    print("=" * 70)

    # 1. Load Data
    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Dataset not found at {data_path}")

    df = pd.read_csv(data_path)
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    print(f"[+] Loaded {len(df)} records from '{data_path}'")

    # 2. DBSCAN Clustering on Withdrawal Locations
    # 6371.0088 km per radian. eps = 2.5 km -> radians
    kms_per_radian = 6371.0088
    eps_km = 2.5
    epsilon = eps_km / kms_per_radian
    min_samples = 15

    coords_rad = np.radians(df[["withdrawal_lat", "withdrawal_lng"]])
    db = DBSCAN(eps=epsilon, min_samples=min_samples, metric="haversine")
    df["cluster_id"] = db.fit_predict(coords_rad)

    unique_clusters = sorted(list(set(df["cluster_id"])))
    n_clusters = len([c for c in unique_clusters if c != -1])
    n_noise = int((df["cluster_id"] == -1).sum())
    noise_ratio = (n_noise / len(df)) * 100

    print(f"\n[+] DBSCAN Clustering Results:")
    print(f"    - Identified Hotspot Clusters : {n_clusters}")
    print(f"    - Dispersed / Noise Points    : {n_noise} ({noise_ratio:.2f}%)")

    # Calculate Silhouette Score on non-noise points
    non_noise_mask = df["cluster_id"] != -1
    if n_clusters > 1 and non_noise_mask.sum() > 0:
        sil_score = silhouette_score(
            coords_rad[non_noise_mask],
            df.loc[non_noise_mask, "cluster_id"],
            metric="haversine"
        )
        print(f"    - Silhouette Clustering Score : {sil_score:.4f} (High spatial density)")
    else:
        sil_score = 0.0

    # 3. Compute Risk Scores for each cluster
    cluster_metadata = compute_cluster_risk_scores(df)

    print(f"\n[+] Identified Hotspot Cluster Risk Profiles (Top 5 by Risk Score):")
    sorted_clusters = sorted(cluster_metadata.values(), key=lambda x: x["risk_score"], reverse=True)
    for c in sorted_clusters[:5]:
        print(f"    - Cluster #{c['cluster_id']}: Risk={c['risk_score']}/100 [{c['risk_tier']}] | "
              f"Complaints={c['complaint_count']} | Amount=INR {c['total_fraud_amount']:,} | "
              f"Centroid=({c['centroid_lat']}, {c['centroid_lng']})")

    # 4. Feature Engineering for Classification Model
    # We train the model to predict the most likely cluster given victim info & fraud specifics
    # Filter non-noise samples for training classifier
    ml_df = df[df["cluster_id"] != -1].copy()

    # Time features
    ml_df["hour"] = ml_df["timestamp"].dt.hour
    ml_df["dayofweek"] = ml_df["timestamp"].dt.dayofweek
    ml_df["log_amount"] = np.log1p(ml_df["fraud_amount"])

    # One-Hot Encoding for fraud_type
    fraud_type_dummies = pd.get_dummies(ml_df["fraud_type"], prefix="ft", dtype=float)
    fraud_types_list = sorted(list(df["fraud_type"].unique()))

    feature_cols = ["victim_lat", "victim_lng", "log_amount", "hour", "dayofweek"] + list(fraud_type_dummies.columns)
    X = pd.concat([ml_df[["victim_lat", "victim_lng", "log_amount", "hour", "dayofweek"]], fraud_type_dummies], axis=1)
    y = ml_df["cluster_id"].astype(int)

    # 5. Train / Test Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    # 6. Train Random Forest Classifier
    rf = RandomForestClassifier(
        n_estimators=150,
        max_depth=14,
        min_samples_split=4,
        min_samples_leaf=2,
        class_weight="balanced",
        random_state=42
    )
    rf.fit(X_train, y_train)

    # 7. Evaluate Model Performance
    y_pred = rf.predict(X_test)
    y_proba = rf.predict_proba(X_test)

    acc = accuracy_score(y_test, y_pred)
    f1_weighted = f1_score(y_test, y_pred, average="weighted")
    f1_macro = f1_score(y_test, y_pred, average="macro")

    # Top-3 Accuracy
    top3_acc = top_k_accuracy_score(y_test, y_proba, k=min(3, n_clusters), labels=rf.classes_)

    print(f"\n[+] Random Forest Predictive Model Performance:")
    print(f"    - Top-1 Classification Accuracy: {acc * 100:.2f}%")
    print(f"    - Top-3 Zone Prediction Accuracy : {top3_acc * 100:.2f}%")
    print(f"    - Weighted F1-Score             : {f1_weighted:.4f}")
    print(f"    - Macro F1-Score                : {f1_macro:.4f}")

    print("\n--- Detailed Classification Report ---")
    print(classification_report(y_test, y_pred, digits=3))

    cm = confusion_matrix(y_test, y_pred)
    print(f"--- Confusion Matrix Shape: {cm.shape} ---")

    # 8. Save Artifacts Bundle
    model_bundle = {
        "classifier": rf,
        "classes": list(rf.classes_),
        "feature_cols": list(X.columns),
        "fraud_types": fraud_types_list,
        "cluster_metadata": cluster_metadata,
        "metrics": {
            "silhouette_score": round(float(sil_score), 4),
            "top1_accuracy": round(float(acc), 4),
            "top3_accuracy": round(float(top3_acc), 4),
            "f1_weighted": round(float(f1_weighted), 4),
            "f1_macro": round(float(f1_macro), 4),
            "num_clusters": n_clusters,
            "noise_ratio": round(float(noise_ratio), 2)
        }
    }

    os.makedirs(os.path.dirname(model_output_path), exist_ok=True)
    joblib.dump(model_bundle, model_output_path)
    print(f"\n[+] Successfully saved trained model bundle to '{model_output_path}'")

    return model_bundle


if __name__ == "__main__":
    train_pipeline(data_path="data/complaints.csv", model_output_path="ml/model.pkl")
