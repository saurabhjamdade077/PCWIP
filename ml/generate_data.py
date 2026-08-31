"""
PCWIP Synthetic Cybercrime Complaint Dataset Generator
Generates realistic Indian cybercrime complaints using REAL ATM & Bank locations
from OpenStreetMap (/data/real_locations.csv).
"""

import os
import random
from datetime import datetime, timedelta
import numpy as np
import pandas as pd

# Set random seed for reproducibility
np.random.seed(42)
random.seed(42)

# City center definitions for victims
CITIES = {
    "Mumbai": {"lat": 19.0760, "lng": 72.8777, "weight": 0.28, "std": 0.08},
    "Delhi": {"lat": 28.6139, "lng": 77.2090, "weight": 0.26, "std": 0.09},
    "Bengaluru": {"lat": 12.9716, "lng": 77.5946, "weight": 0.18, "std": 0.07},
    "Pune": {"lat": 18.5204, "lng": 73.8567, "weight": 0.15, "std": 0.06},
    "Hyderabad": {"lat": 17.3850, "lng": 78.4867, "weight": 0.13, "std": 0.06},
}

FRAUD_TYPES = {
    "UPI Fraud": {
        "weight": 0.38,
        "amount_min": 500,
        "amount_max": 65000,
        "log_mean": 9.2,   # ~INR 10,000
        "log_std": 0.8
    },
    "OTP Fraud": {
        "weight": 0.22,
        "amount_min": 1000,
        "amount_max": 100000,
        "log_mean": 9.8,   # ~INR 18,000
        "log_std": 0.9
    },
    "Loan App Fraud": {
        "weight": 0.16,
        "amount_min": 1500,
        "amount_max": 80000,
        "log_mean": 9.4,   # ~INR 12,000
        "log_std": 0.7
    },
    "Phishing": {
        "weight": 0.14,
        "amount_min": 2000,
        "amount_max": 180000,
        "log_mean": 10.2,  # ~INR 27,000
        "log_std": 1.0
    },
    "Fake Investment": {
        "weight": 0.10,
        "amount_min": 25000,
        "amount_max": 500000,
        "log_mean": 11.6,  # ~INR 1,10,000
        "log_std": 0.9
    }
}

STATUSES = ["Reported", "Under Investigation", "Resolved"]
STATUS_WEIGHTS = [0.35, 0.50, 0.15]


def generate_fraud_amount(fraud_type: str) -> int:
    """Generate realistic right-skewed fraud amount bounded by ₹500 to ₹500,000."""
    props = FRAUD_TYPES[fraud_type]
    raw_amount = np.random.lognormal(mean=props["log_mean"], sigma=props["log_std"])
    clipped = np.clip(raw_amount, props["amount_min"], props["amount_max"])
    if clipped > 5000:
        return int(round(clipped / 100.0) * 100)
    return int(round(clipped / 50.0) * 50)


def generate_timestamp(end_date: datetime, days_back: int = 180) -> datetime:
    """Generate random timestamp in the last 180 days (6 months)."""
    random_seconds = random.randint(0, days_back * 86400)
    t = end_date - timedelta(seconds=random_seconds)
    hour_weights = [
        1, 1, 1, 1, 1, 2, 4, 6, 8, 10, 12, 12, 11, 10, 10, 11, 12, 13, 14, 15, 14, 10, 6, 3
    ]
    sampled_hour = random.choices(range(24), weights=hour_weights, k=1)[0]
    return t.replace(hour=sampled_hour, minute=random.randint(0, 59), second=random.randint(0, 59))


def setup_real_location_hotspots(real_locs_path: str = "data/real_locations.csv"):
    """
    Loads real OSM locations and configures weighted selection probabilities to form
    realistic high-density mule withdrawal hotspots around specific physical ATMs & Banks.
    """
    if not os.path.exists(real_locs_path):
        raise FileNotFoundError(f"Real locations dataset not found at {real_locs_path}. Please run ml/fetch_real_locations.py first.")

    df_real = pd.read_csv(real_locs_path)
    city_hotspot_pools = {}

    for city in CITIES.keys():
        city_subset = df_real[df_real["city"] == city].copy().reset_index(drop=True)
        if city_subset.empty:
            continue

        n_locs = len(city_subset)
        # Designate 4 to 6 specific real locations as primary high-density cashout hubs (Hotspots)
        n_hotspots = min(6, max(3, n_locs // 50))
        # Choose distinct real ATMs / Banks as hotspot centers
        hotspot_indices = np.random.choice(n_locs, size=n_hotspots, replace=False)
        
        weights = np.ones(n_locs) * 0.1  # base baseline weight for all real locations
        # Give 50x to 80x weight to designated hotspot nodes
        for h_idx in hotspot_indices:
            weights[h_idx] = random.uniform(50.0, 80.0)

        # Normalize probabilities
        prob_dist = weights / weights.sum()
        city_hotspot_pools[city] = {
            "df": city_subset,
            "probs": prob_dist,
            "hotspot_indices": hotspot_indices
        }

    return city_hotspot_pools


def generate_dataset(
    num_records: int = 3500, 
    output_path: str = "data/complaints.csv",
    real_locs_path: str = "data/real_locations.csv"
) -> pd.DataFrame:
    """Generate synthetic cybercrime complaints using real OpenStreetMap ATM/Bank locations."""
    print(f"[Generator] Initializing real OpenStreetMap location pools...", flush=True)
    city_pools = setup_real_location_hotspots(real_locs_path)

    city_names = list(CITIES.keys())
    city_weights = [CITIES[c]["weight"] for c in city_names]

    fraud_type_names = list(FRAUD_TYPES.keys())
    fraud_type_weights = [FRAUD_TYPES[f]["weight"] for f in fraud_type_names]

    now = datetime(2026, 8, 27, 17, 0, 0)
    records = []

    print(f"[Generator] Generating {num_records} complaints with real physical withdrawal nodes...", flush=True)

    for i in range(1, num_records + 1):
        complaint_id = f"CMP-2026-{100000 + i}"

        # 1. Victim City & Coordinates
        victim_city = random.choices(city_names, weights=city_weights, k=1)[0]
        city_info = CITIES[victim_city]
        victim_lat = round(float(np.random.normal(city_info["lat"], city_info["std"])), 6)
        victim_lng = round(float(np.random.normal(city_info["lng"], city_info["std"])), 6)

        # 2. Fraud Type & Amount
        fraud_type = random.choices(fraud_type_names, weights=fraud_type_weights, k=1)[0]
        fraud_amount = generate_fraud_amount(fraud_type)

        # 3. Timestamp
        timestamp = generate_timestamp(now, days_back=180)

        # 4. Pick Real Withdrawal Location from OpenStreetMap data
        # 85% local city withdrawal, 15% cross-city mule hub
        if random.random() < 0.85 and victim_city in city_pools:
            pool = city_pools[victim_city]
        else:
            random_city = random.choice(list(city_pools.keys()))
            pool = city_pools[random_city]

        # Sample a real ATM / Bank location based on hotspot weight distribution
        sampled_row_idx = np.random.choice(len(pool["df"]), p=pool["probs"])
        real_node = pool["df"].iloc[sampled_row_idx]

        withdrawal_lat = float(real_node["lat"])
        withdrawal_lng = float(real_node["lng"])
        node_type = str(real_node["type"])

        # 5. Withdrawal Type (ATM, Bank Branch, or UPI Cash-out)
        if node_type == "Bank Branch":
            # For Bank Branch: 70% Bank Branch withdrawal, 30% ATM/Kiosk
            withdrawal_type = "Bank Branch" if random.random() < 0.70 else "ATM"
        else:
            # For ATM: 65% ATM, 35% UPI Cash-out at ATM kiosk
            withdrawal_type = "ATM" if random.random() < 0.65 else "UPI Cash-out"

        # 6. Status
        status = random.choices(STATUSES, weights=STATUS_WEIGHTS, k=1)[0]

        records.append({
            "complaint_id": complaint_id,
            "timestamp": timestamp.strftime("%Y-%m-%d %H:%M:%S"),
            "victim_lat": victim_lat,
            "victim_lng": victim_lng,
            "fraud_amount": fraud_amount,
            "fraud_type": fraud_type,
            "withdrawal_lat": withdrawal_lat,
            "withdrawal_lng": withdrawal_lng,
            "withdrawal_type": withdrawal_type,
            "status": status
        })

    df = pd.DataFrame(records)
    # Sort chronologically
    df = df.sort_values(by="timestamp").reset_index(drop=True)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    print(f"[Generator] Successfully saved {len(df)} records to '{output_path}' using real OSM coordinates!", flush=True)
    return df


if __name__ == "__main__":
    df = generate_dataset(
        num_records=3500, 
        output_path="data/complaints.csv", 
        real_locs_path="data/real_locations.csv"
    )
    print("\n--- Summary Statistics ---", flush=True)
    print(f"Total Complaints: {len(df)}", flush=True)
    print(f"Total Fraud Amount: INR {df['fraud_amount'].sum():,}", flush=True)
    print(f"Average Fraud Amount: INR {df['fraud_amount'].mean():,.2f}", flush=True)
    print(f"Date Range: {df['timestamp'].min()} to {df['timestamp'].max()}", flush=True)
    print("\n--- Fraud Type Breakdown ---", flush=True)
    print(df['fraud_type'].value_counts(normalize=True).apply(lambda x: f"{x*100:.1f}%"), flush=True)
    print("\n--- Withdrawal Type Breakdown ---", flush=True)
    print(df['withdrawal_type'].value_counts(normalize=True).apply(lambda x: f"{x*100:.1f}%"), flush=True)
