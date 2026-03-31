# ⚡ PowerGuard AI — Electricity Theft Detection System

<div align="center">

![PowerGuard AI](https://img.shields.io/badge/PowerGuard-AI-orange?style=for-the-badge&logo=lightning&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.68-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

**An AI-powered smart meter analytics platform that detects electricity theft, flags suspicious customers, and assigns risk scores — all through a beautiful dark-themed React dashboard.**

[Features](#-features) • [Architecture](#-architecture) • [Quick Start](#-quick-start) • [API Reference](#-api-reference) • [ML Pipeline](#-ml-pipeline) • [Screenshots](#-screenshots)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Architecture](#-architecture)
- [Project Structure](#-project-structure)
- [Quick Start](#-quick-start)
- [Running the App](#-running-the-app)
- [Dataset Format](#-dataset-format)
- [ML Pipeline](#-ml-pipeline)
- [API Reference](#-api-reference)
- [Tech Stack](#-tech-stack)
- [Configuration](#-configuration)
- [Contributing](#-contributing)

---

## 🔍 Overview

PowerGuard AI analyzes smart meter time-series data to automatically identify abnormal consumption patterns that indicate electricity theft or meter tampering. It combines **unsupervised anomaly detection** (Isolation Forest) with **supervised classification** (XGBoost / Random Forest) and a **rule-based risk scoring engine** to produce actionable alerts for utility companies.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 **Admin Login** | JWT-secured authentication with role-based access |
| 📊 **Live Dashboard** | KPI cards, donut chart, area chart, risk bar chart |
| 🤖 **Dual ML Engine** | Isolation Forest + XGBoost/Random Forest hybrid |
| 📈 **Customer Drill-Down** | Per-customer time-series consumption graph |
| 🎯 **Risk Scoring** | 0–100 composite score with High / Medium / Low labels |
| 📋 **Reports** | Searchable, filterable, sortable table + CSV export |
| 🔎 **Reason Tagging** | Auto-generated human-readable theft reason per customer |
| ⚙️ **Settings Page** | Threshold info, model details, account management |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Frontend                        │
│         (Vite + Tailwind CSS + Recharts)                 │
│   Login → Dashboard → Analysis → Reports → Settings     │
└──────────────────────┬──────────────────────────────────┘
                       │  HTTP / REST (port 3000 → 8000)
                       │  JWT Bearer Token
┌──────────────────────▼──────────────────────────────────┐
│                  FastAPI Backend                         │
│              (Uvicorn, port 8000)                        │
│   /api/login  /api/detect  /api/stats  /api/results     │
└──────────────────────┬──────────────────────────────────┘
                       │  Python function calls
┌──────────────────────▼──────────────────────────────────┐
│                   ML Engine                              │
│   Preprocessing → Feature Engineering → Models          │
│   Isolation Forest + XGBoost/RandomForest + Risk Score  │
└─────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
New folder/
│
├── 📂 backend/
│   └── main.py              # FastAPI app — all REST endpoints + JWT auth
│
├── 📂 frontend/
│   ├── 📂 src/
│   │   ├── 📂 pages/
│   │   │   ├── Login.jsx        # Animated login page
│   │   │   ├── Dashboard.jsx    # KPI cards + charts overview
│   │   │   ├── Analysis.jsx     # File upload + model run + drill-down
│   │   │   ├── Reports.jsx      # Full results table + CSV export
│   │   │   └── Settings.jsx     # Config info + about
│   │   ├── 📂 components/
│   │   │   ├── Sidebar.jsx      # Fixed dark sidebar navigation
│   │   │   ├── Layout.jsx       # Protected route wrapper
│   │   │   └── UI.jsx           # StatCard, RiskBadge, RiskBar, Spinner
│   │   ├── App.jsx              # Router + route definitions
│   │   ├── AuthContext.jsx      # JWT auth state (login/logout)
│   │   ├── api.js               # Axios instance with auth interceptor
│   │   └── index.css            # Global styles + Tailwind v4
│   ├── vite.config.js           # Vite + Tailwind + proxy to :8000
│   └── package.json
│
├── ml_engine.py             # Core ML pipeline (preprocessing → scoring)
├── advanced_usage.csv       # Sample smart meter dataset
├── labels.csv               # Ground truth theft labels
├── requirements.txt         # Python dependencies
├── start_backend.bat        # One-click backend start (Windows CMD)
└── start_frontend.bat       # One-click frontend start (Windows CMD)
```

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
|---|---|
| Python | 3.10 or higher |
| Node.js | 18 or higher |
| npm | 9 or higher |

### 1. Clone the repository

```bash
git clone https://github.com/your-username/powerguard-ai.git
cd powerguard-ai
```

### 2. Install Python dependencies

```bash
pip install fastapi uvicorn python-multipart pyjwt pandas numpy scikit-learn xgboost
```

### 3. Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

---

## ▶️ Running the App

> **Important:** Both servers must run simultaneously in two separate terminals.

### Terminal 1 — Start Backend

```bash
# From the project root (d:\komal\New folder)
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

### Terminal 2 — Start Frontend

```bash
cd frontend
npm run dev
```

### Open in browser

```
http://localhost:3000
```

### Login credentials

| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | Administrator |
| `analyst` | `detect@2025` | Analyst |

---

## 📂 Dataset Format

### `advanced_usage.csv` — Smart Meter Readings

| Column | Type | Description |
|---|---|---|
| `cust_id` | string | Unique customer identifier (e.g. `CUST0001`) |
| `timestamp` | datetime | Reading timestamp |
| `kw_usage` | float | Power consumption in kilowatts |
| `voltage` | float | Voltage level (V) |
| `current` | float | Current flow (A) |
| `pf` | float | Power factor (0–1) |
| `short_circuit` | int (0/1) | Short circuit event flag |
| `meter_reset` | int (0/1) | Meter reset event flag |
| `meter_reverse` | int (0/1) | Meter reverse event flag |

```csv
cust_id,timestamp,kw_usage,voltage,current,pf,short_circuit,meter_reset,meter_reverse
CUST0000,2026-03-05 21:27:26,0.929,216.02,2.376,0.928,0,0,0
CUST0001,2026-03-05 21:27:26,1.613,226.10,2.322,0.911,0,0,0
```

### `labels.csv` — Ground Truth (optional)

```csv
cust_id,is_theft
CUST0000,False
CUST0008,True
CUST0011,True
```

---

## 🤖 ML Pipeline

```
Raw CSV
   │
   ▼
┌─────────────────────────────────┐
│  1. Preprocessing               │
│  • Parse timestamps             │
│  • Extract hour/day/month/dow   │
│  • Fill missing values (median) │
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│  2. Feature Engineering         │
│  • avg/std/min/max kW per user  │
│  • Tamper event counts          │
│  • Voltage-current inconsistency│
│  • Usage drop ratio             │
│  • Low power factor flag        │
└────────────────┬────────────────┘
                 │
        ┌────────┴────────┐
        ▼                 ▼
┌──────────────┐  ┌──────────────────┐
│  Isolation   │  │  XGBoost /       │
│  Forest      │  │  Random Forest   │
│  (always)    │  │  (if labels.csv) │
└──────┬───────┘  └────────┬─────────┘
       │                   │
       └─────────┬─────────┘
                 ▼
┌─────────────────────────────────┐
│  3. Risk Score (0–100)          │
│                                 │
│  Without labels:                │
│  40% anomaly + 30% tamper       │
│  + 30% usage deviation          │
│                                 │
│  With labels:                   │
│  50% above + 50% supervised     │
└────────────────┬────────────────┘
                 ▼
┌─────────────────────────────────┐
│  4. Output                      │
│  • Risk Level: High/Medium/Low  │
│  • Status: Suspicious/Normal    │
│  • Reason: human-readable text  │
└─────────────────────────────────┘
```

### Risk Thresholds

| Score Range | Risk Level | Status |
|---|---|---|
| 0 – 34 | 🟢 Low | Normal |
| 35 – 64 | 🟡 Medium | Suspicious |
| 65 – 100 | 🔴 High | Suspicious |

### Theft Detection Rules

- Meter reverse flag detected
- Frequent meter resets
- Short circuit events
- Power factor below 0.8
- Voltage-current inconsistency > 0.3 kW
- Sudden usage drop ratio < 0.3

---

## 🔌 API Reference

All endpoints (except `/api/login`) require:
```
Authorization: Bearer <jwt_token>
```

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/login` | Authenticate and receive JWT token |
| `POST` | `/api/detect` | Upload CSVs and run full ML detection |
| `GET` | `/api/stats` | Dashboard KPIs and risk distribution |
| `GET` | `/api/results` | Full results for all customers |
| `GET` | `/api/top-risky?n=15` | Top N customers by risk score |
| `GET` | `/api/customer/{id}` | Single customer detail + timeseries |
| `GET` | `/api/customers` | List of all customer IDs |
| `GET` | `/api/report` | Supervised model classification report |
| `GET` | `/api/risk-histogram` | Risk score distribution (binned) |

### Example — Login

```bash
curl -X POST http://127.0.0.1:8000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "username": "admin"
}
```

### Example — Run Detection

```bash
curl -X POST http://127.0.0.1:8000/api/detect \
  -H "Authorization: Bearer <token>" \
  -F "usage_file=@advanced_usage.csv" \
  -F "labels_file=@labels.csv" \
  -F "model_type=xgboost"
```

Interactive API docs available at: **http://127.0.0.1:8000/docs**

---

## 🛠 Tech Stack

### Backend
| Package | Purpose |
|---|---|
| `FastAPI` | REST API framework |
| `Uvicorn` | ASGI server |
| `PyJWT` | JWT token generation & verification |
| `scikit-learn` | Isolation Forest, StandardScaler, metrics |
| `XGBoost` | Gradient boosted classifier |
| `Pandas / NumPy` | Data processing & feature engineering |

### Frontend
| Package | Purpose |
|---|---|
| `React 19` | UI framework |
| `Vite 8` | Build tool & dev server |
| `Tailwind CSS v4` | Utility-first styling |
| `Recharts` | Charts (donut, area, bar, line) |
| `Lucide React` | Icon library |
| `Axios` | HTTP client with interceptors |
| `React Router v7` | Client-side routing |

---

## ⚙️ Configuration

### Change Admin Credentials

Edit `backend/main.py`:

```python
ADMIN_CREDENTIALS = {
    "admin":   "your_new_password",
    "analyst": "another_password",
}
```

### Change JWT Secret

Edit `backend/main.py`:

```python
SECRET_KEY = "your_strong_secret_key_here"
```

### Change Risk Thresholds

Edit `ml_engine.py`:

```python
def risk_label(score):
    if score >= 65:    # change High threshold
        return "High"
    elif score >= 35:  # change Medium threshold
        return "Medium"
    return "Low"
```

### Change Risk Score Weights

Edit `ml_engine.py`:

```python
risk = 0.40 * anomaly_score      # anomaly weight
     + 0.30 * tamper_norm        # tamper events weight
     + 0.30 * usage_dev_norm     # usage deviation weight
```

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Built with ❤️ for smarter energy management

**PowerGuard AI** — Protecting the grid, one meter at a time.

---

### 👨‍💻 Author

**Akash Kumbhar**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Akash%20Kumbhar-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/akash-kumbhar-67540a22a/)
[![Instagram](https://img.shields.io/badge/Instagram-akash__kumbhar______-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/akash_kumbhar______)

</div>
