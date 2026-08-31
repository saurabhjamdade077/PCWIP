# PCWIP — Predictive Cybercrime Withdrawal Intelligence Platform

<div align="center">

![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS_v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Scikit-Learn](https://img.shields.io/badge/scikit_learn-F7931E?style=for-the-badge&logo=scikit-learn&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=Leaflet&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

**An AI-driven geospatial and machine-learning intelligence platform designed for Law Enforcement Agencies (LEA) to predict, detect, and intercept cybercrime cash withdrawals (mule accounts, physical ATM cashouts, and rapid financial laundering).**

[Live Web Dashboard](https://pcwip.vercel.app) • [API Documentation](http://localhost:8000/docs) • [Deployment Guide](#-cloud-deployment-guide-render--vercel)

</div>

---

## 📌 Executive Summary

When cybercrimes (UPI fraud, phishing, loan app scams, fake investments) occur, criminals immediately transfer funds through multiple mule accounts and withdraw physical cash via ATMs or bank branches within minutes. 

**PCWIP** solves this critical law-enforcement challenge by combining:
1. **Real-world Geospatial POIs**: 6,417 real ATMs and Bank branches extracted via **OpenStreetMap Overpass API** across 5 Indian metro hubs.
2. **DBSCAN Density-Based Hotspot Clustering**: Identifies 16 high-density cash-out zones with a **Silhouette Score of 0.7933**.
3. **Random Forest Predictive Engine**: Predicts the exact physical withdrawal ATM node with **78.07% Top-3 Accuracy** given victim location, fraud amount, fraud type, and time.
4. **Defense-Grade Tactical Dashboard**: Multi-layer Leaflet visualization (Tactical Dark, Street View, Satellite Intel), real-time alerts workflow, multi-channel notification logs, and JWT-authenticated Role-Based Access Control (RBAC).

---

## 🏛️ Platform Architecture

```
                                  ┌────────────────────────────────┐
                                  │      PCWIP FULL-STACK SYSTEM   │
                                  └────────────────┬───────────────┘
                                                   │
        ┌──────────────────────────────────────────┴──────────────────────────────────────────┐
        ▼                                                                                     ▼
┌──────────────────────────────────────┐                                    ┌──────────────────────────────────────┐
│       REACT + VITE FRONTEND          │                                    │        FASTAPI PYTHON BACKEND        │
│  (TailwindCSS v4 + Leaflet.js)       │                                    │  (Python 3.13 + Uvicorn + SQLite)    │
├──────────────────────────────────────┤                                    ├──────────────────────────────────────┤
│ • Tactical Map (3 Layer Switcher)    │  ◄──────── REST API / JWT ────────►│ • Auth & RBAC (/api/auth)            │
│ • Cashout Predictor Form             │                                    │ • GeoJSON Heatmap Engine (/heatmap)  │
│ • Live Alerts & Acknowledge Modal    │                                    │ • Random Forest Inference (/predict) │
│ • Notification Dispatch Log          │                                    │ • Complaints Telemetry (/complaints) │
│ • User Directory (Admin Only)        │                                    │ • Alert & Notification Store (SQLite)│
└──────────────────────────────────────┘                                    └──────────────────┬───────────────────┘
                                                                                               │
                                                                             ┌─────────────────┴───────────────────┐
                                                                             ▼                                     ▼
                                                               ┌───────────────────────────┐         ┌───────────────────────────┐
                                                               │    DATA PIPELINE (/data)  │         │   ML PIPELINE (/ml)       │
                                                               ├───────────────────────────┤         ├───────────────────────────┤
                                                               │ • 6,417 Real OSM POIs     │         │ • Overpass POI Fetcher    │
                                                               │ • 3,500 Complaints Data   │         │ • DBSCAN Hotspot Clusters │
                                                               └───────────────────────────┘         │ • Random Forest Classifier│
                                                                                                     │ • Serialized model.pkl    │
                                                                                                     └───────────────────────────┘
```

---

## 🔑 Demo Access Credentials

The platform features strict **JWT-based Role-Based Access Control (RBAC)**. Passwords are encrypted with **Bcrypt Salted Hashing**.

| Role | Username | Password | Officer Name | Jurisdiction / Command Unit | Access Level |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 👮 **LEA Officer (Pune)** | `officer1` | `pass123` | Inspector R. Patil | Pune Cyber Crime Cell | Heatmap, Predictor, Alerts, Telemetry |
| 👮 **LEA Officer (Mumbai)** | `officer2` | `pass123` | Sub-Inspector S. Shinde | Mumbai Cyber Crime Cell | Heatmap, Predictor, Alerts, Telemetry |
| 🛡️ **Chief Admin (HQ)** | `admin1` | `adminpass` | Chief Admin K. Deshmukh | Cyber Defense Command HQ | Full Access + **User Management Directory** |

> *Tip: The login page includes 1-click auto-fill buttons for instant demo authentication.*

---

## 🚀 Key Functional Modules

### 1. 🗺️ Geospatial Tactical Defense Map
- **3 Dynamic Tile Layers**: *Tactical Dark* (covert cyber mode), *Street View* (street names & landmarks), and *Satellite Intel* (high-resolution aerial imagery).
- **Interactive Hotspot Clusters**: Color-coded risk circles (Critical $\ge 75$, High $\ge 50$, Medium $\ge 30$, Low $< 30$) with hover tooltips and rich complaint analytics popups.
- **Auto Size Invalidation & Containment**: Seamless CSS containment preventing canvas shifts during page scrolling or window resizing.
- **One-Click Actions**: `Fit All Clusters` (auto-zoom to all 16 hubs) and `India View` (reset to central coordinates `[20.5937, 78.9629]`).

### 2. ⚡ Predictive Cashout ML Engine
- **Inference Inputs**: Victim City dropdown (Pune, Mumbai, Delhi, Bengaluru, Hyderabad or custom coordinates), Fraud Type (UPI, OTP, Phishing, Loan App, Fake Investment), Fraud Amount (₹), and Timestamp.
- **Actionable Outputs**:
  - **Identified Cashout Node**: Matches the centroid to the nearest real OpenStreetMap bank/ATM name (e.g., *State Bank of India ATM - Kurla West, Mumbai*).
  - **Confidence Score**: Dynamic ML inference probability progress bar.
  - **Distance**: Calculated Great-Circle distance from victim in kilometers.
  - **Visual Beacon on Map**: Automatically plots a **Cyan Victim Pin**, a **Pulsating Red Target Beacon**, and a connecting **Dashed Vector Line** with smooth FlyTo animation.

### 3. 🚨 Tactical Alerts & Patrol Acknowledgment
- Filters hotspot clusters with composite risk scores $\ge 50$.
- SQLite persistent **Acknowledge Workflow** allowing duty officers to log patrol dispatches with timestamp and officer notes.

### 4. 🔔 Automated Notification Log
- Automatically generates multi-channel simulated dispatch records (**SMS**, **Email**, or **SMS + Email**) when critical risk surges occur.
- Search by officer, unit, or zone name with multi-channel and risk-tier filtering.
- **"Simulate Alert Dispatch"** button to test live notification broadcasts in real time.

### 5. 👥 Administrative User Directory (Admin Only)
- Dedicated management tab visible exclusively to `admin1`.
- View all authorized personnel, security clearances, badge numbers, assigned units, and account provisioning timestamps.

---

## 📂 Project Repository Structure

```text
cyber_PCWIP/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI application entrypoint & API routes
│   │   ├── auth.py              # Bcrypt hashing, JWT generation & RBAC dependencies
│   │   ├── database.py          # SQLite database manager for alerts & notifications
│   │   ├── data_service.py      # Complaints filtering engine & GeoJSON heatmap generator
│   │   ├── ml_service.py        # Real-time ML inference & OSM landmark resolver
│   │   └── schemas.py           # Pydantic request/response validation models
│   ├── requirements.txt         # Python dependencies
│   └── pcwip.db                 # SQLite database file
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── index.js         # REST API Client with dynamic VITE_API_BASE_URL
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # React Context for JWT auth state & session storage
│   │   ├── components/
│   │   │   ├── Header.jsx       # Top navigation, KPIs, user badge, and logout
│   │   │   ├── FilterBar.jsx    # Multi-criteria filter controls
│   │   │   ├── RiskMap.jsx      # Leaflet map with layer switcher & prediction vectors
│   │   │   ├── AlertsSidebar.jsx# Tactical high-risk alerts & acknowledge workflow
│   │   │   ├── PredictionPanel.jsx # ML cashout prediction form & results card
│   │   │   ├── ComplaintsFeed.jsx  # Live paginated telemetry data table
│   │   │   ├── NotificationLog.jsx # Multi-channel notification history & simulation
│   │   │   ├── UserManagement.jsx  # Admin user directory & security clearance
│   │   │   └── LoginPage.jsx    # Defense-grade dark authentication portal
│   │   ├── App.jsx              # Role-based routing & protected dashboard layout
│   │   └── index.css            # TailwindCSS v4 + Leaflet dark theme containment
│   ├── vercel.json              # Vercel SPA routing rewrite rules
│   ├── .env.example             # Environment variable template
│   └── package.json             # Frontend dependencies
├── data/
│   ├── real_locations.csv       # 6,417 Real ATM & Bank records from OpenStreetMap
│   └── complaints.csv           # 3,500 Modeled cybercrime complaint records
├── ml/
│   ├── fetch_real_locations.py  # Overpass API client for OSM POI extraction
│   ├── generate_data.py         # Realistic complaint generator with spatial clustering
│   ├── risk_model.py            # DBSCAN clustering & Random Forest training pipeline
│   ├── predict.py               # Standalone CLI prediction utility
│   └── model.pkl                # Serialized machine learning model bundle
├── render.yaml                  # Render cloud deployment blueprint
└── README.md                    # Platform documentation
```

---

## 💻 Local Installation & Setup

### Prerequisites
- **Python 3.11+** (Python 3.13 recommended)
- **Node.js 18+** and **npm**

---

### 1. Backend Setup (FastAPI)

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
source .venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Launch FastAPI backend server
python -m uvicorn app.main:app --reload --port 8000
```

- **Swagger API Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Backend Health Check**: [http://localhost:8000/health](http://localhost:8000/health)

---

### 2. Frontend Setup (React + Vite)

```bash
# Open a new terminal and navigate to frontend directory
cd frontend

# Install npm dependencies
npm install

# Start Vite development server
npm run dev
```

- **Frontend Application**: [http://localhost:5173](http://localhost:5173)

---

## ☁️ Cloud Deployment Guide (Render + Vercel)

### Step 1: Deploy Backend to **Render** (FastAPI Service)

1. Push your repository to **GitHub**.
2. Log in to **[Render.com](https://render.com)** and click **New +** ➔ **Web Service**.
3. Connect your GitHub repository and configure the following settings:
   - **Name**: `pcwip-backend`
   - **Region**: `Singapore` (or nearest location)
   - **Root Directory**: *(leave blank / repository root)*
   - **Runtime**: `Python 3`
   - **Build Command**: 
     ```bash
     pip install -r backend/requirements.txt
     ```
   - **Start Command**: 
     ```bash
     uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT
     ```
4. Add the following **Environment Variables**:
   - `PYTHON_VERSION` = `3.11.9`
   - `PCWIP_SECRET_KEY` = `generate-your-secure-random-32-char-string`
5. Click **Deploy Web Service**.
6. Once deployed, copy your live backend URL (e.g., `https://pcwip-backend.onrender.com`).

---

### Step 2: Deploy Frontend to **Vercel** (React App)

1. Log in to **[Vercel.com](https://vercel.com)** and click **Add New...** ➔ **Project**.
2. Select and import your GitHub repository.
3. In the **Configure Project** screen:
   - **Root Directory**: Click *Edit* and select `frontend`.
   - **Framework Preset**: `Vite` *(auto-detected)*.
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. In the **Environment Variables** section, add:
   - **Key**: `VITE_API_BASE_URL`
   - **Value**: `https://pcwip-backend.onrender.com` *(your Render backend URL from Step 1)*
5. Click **Deploy**.
6. Your application will be live worldwide in less than a minute (e.g., `https://pcwip.vercel.app`).

---

## 📡 REST API Reference

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Authenticate officer/admin and issue signed JWT bearer token | No |
| `GET` | `/api/auth/me` | Fetch authenticated user profile and security clearance | Bearer JWT |
| `GET` | `/api/auth/users` | Admin only: List all registered officers & administrators | Bearer JWT (Admin) |
| `GET` | `/api/complaints` | Paginated cybercrime telemetry with multi-criteria filters | Bearer JWT |
| `GET` | `/api/heatmap` | GeoJSON FeatureCollection of 16 hotspot clusters for maps | Bearer JWT |
| `POST` | `/api/predict` | ML inference predicting withdrawal node, confidence & distance | Bearer JWT |
| `GET` | `/api/alerts` | Tactical active high-risk alerts ($\text{Risk} \ge 50$) | Bearer JWT |
| `POST` | `/api/alerts/{id}/acknowledge` | Acknowledge alert with patrol dispatch notes | Bearer JWT |
| `GET` | `/api/notifications` | Tactical notification dispatch logs with filters & counters | Bearer JWT |
| `POST` | `/api/notifications/simulate` | Trigger simulated incident broadcast dispatch | Bearer JWT |

---

## 📊 Machine Learning Model Details

- **Clustering Algorithm**: DBSCAN (Density-Based Spatial Clustering of Applications with Noise)
  - `eps`: $0.035^\circ$ ($\approx 3.8\text{ km}$)
  - `min_samples`: 15 complaints
  - **Silhouette Score**: `0.7933` (indicating well-defined, distinct spatial clusters)
- **Classifier**: Random Forest Classifier (`n_estimators=150`, `max_depth=12`, `random_state=42`)
  - **Top-1 Accuracy**: `40.80%`
  - **Top-3 Zone Accuracy**: `78.07%`
  - **Weighted F1 Score**: `0.4178`
- **Composite Risk Scoring Formula**:
  $$\text{Risk Score} = 0.45 \times \text{Incident Volume} + 0.35 \times \text{Total Scam Loss} + 0.20 \times \text{Peak Velocity Surge}$$

---

## 📄 License & Attribution

- Built for **Cybercrime Law Enforcement Agencies & Analytical Teams**.
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, [CARTO](https://carto.com/), and [Esri](https://www.esri.com/).
- Developed with standard open-source technologies under the **MIT License**.
