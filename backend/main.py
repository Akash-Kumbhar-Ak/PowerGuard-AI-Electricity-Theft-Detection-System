import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import pandas as pd
import io
import json
import jwt
import datetime
import warnings
warnings.filterwarnings("ignore")

from ml_engine import (
    load_and_preprocess, engineer_features,
    run_isolation_forest, run_supervised,
    compute_risk_score, build_results
)

app = FastAPI(title="Electricity Theft Detection API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SECRET_KEY = "etd_secret_2025"
ALGORITHM = "HS256"
ADMIN_CREDENTIALS = {"admin": "admin123", "analyst": "detect@2025"}

security = HTTPBearer()

# In-memory store for last run results
_store = {"results": None, "raw_df": None, "report": None}


# ── Auth ──────────────────────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    username: str
    password: str


def create_token(username: str) -> str:
    payload = {
        "sub": username,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=8)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        return payload["sub"]
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


@app.post("/api/login")
def login(req: LoginRequest):
    if req.username in ADMIN_CREDENTIALS and ADMIN_CREDENTIALS[req.username] == req.password:
        token = create_token(req.username)
        return {"token": token, "username": req.username}
    raise HTTPException(status_code=401, detail="Invalid credentials")


# ── Detection ─────────────────────────────────────────────────────────────────
@app.post("/api/detect")
async def detect(
    usage_file: UploadFile = File(...),
    labels_file: UploadFile = File(None),
    model_type: str = "xgboost",
    username: str = Depends(verify_token)
):
    usage_content = await usage_file.read()
    usage_io = io.StringIO(usage_content.decode("utf-8"))

    labels_io = None
    if labels_file:
        labels_content = await labels_file.read()
        labels_io = io.StringIO(labels_content.decode("utf-8"))

    df, labels = load_and_preprocess(usage_io, labels_io)
    feat_df = engineer_features(df)
    anomaly_score, iso_labels, _, _ = run_isolation_forest(feat_df)

    supervised_proba = None
    report = None
    if labels is not None:
        supervised_proba, _, _, report = run_supervised(feat_df, labels, model_type)

    risk_scores = compute_risk_score(feat_df, anomaly_score, supervised_proba)
    results = build_results(feat_df, anomaly_score, iso_labels, risk_scores, supervised_proba, labels)

    _store["results"] = results
    _store["raw_df"] = df
    _store["report"] = report

    return {"message": "Detection complete", "total": len(results)}


# ── Dashboard stats ───────────────────────────────────────────────────────────
@app.get("/api/stats")
def get_stats(username: str = Depends(verify_token)):
    if _store["results"] is None:
        raise HTTPException(status_code=404, detail="No results yet")
    r = _store["results"]
    total = len(r)
    suspicious = int((r["status"] == "Suspicious").sum())
    high_risk = int((r["risk_level"] == "High").sum())
    medium_risk = int((r["risk_level"] == "Medium").sum())
    low_risk = int((r["risk_level"] == "Low").sum())
    avg_risk = float(r["risk_score"].mean())
    return {
        "total": total,
        "suspicious": suspicious,
        "high_risk": high_risk,
        "medium_risk": medium_risk,
        "low_risk": low_risk,
        "avg_risk": round(avg_risk, 2),
        "risk_distribution": [
            {"name": "High", "value": high_risk},
            {"name": "Medium", "value": medium_risk},
            {"name": "Low", "value": low_risk},
        ]
    }


@app.get("/api/results")
def get_results(username: str = Depends(verify_token)):
    if _store["results"] is None:
        raise HTTPException(status_code=404, detail="No results yet")
    r = _store["results"].copy()
    if "actual_theft" in r.columns:
        r["actual_theft"] = r["actual_theft"].astype(str)
    return json.loads(r.to_json(orient="records"))


@app.get("/api/top-risky")
def get_top_risky(n: int = 15, username: str = Depends(verify_token)):
    if _store["results"] is None:
        raise HTTPException(status_code=404, detail="No results yet")
    top = _store["results"].nlargest(n, "risk_score")
    return json.loads(top[["cust_id", "risk_score", "risk_level", "status"]].to_json(orient="records"))


@app.get("/api/customer/{cust_id}")
def get_customer(cust_id: str, username: str = Depends(verify_token)):
    if _store["results"] is None or _store["raw_df"] is None:
        raise HTTPException(status_code=404, detail="No results yet")
    result_row = _store["results"][_store["results"]["cust_id"] == cust_id]
    if result_row.empty:
        raise HTTPException(status_code=404, detail="Customer not found")
    ts_data = _store["raw_df"][_store["raw_df"]["cust_id"] == cust_id].sort_values("timestamp")
    ts_data = ts_data[["timestamp", "kw_usage", "voltage", "current", "pf"]].copy()
    ts_data["timestamp"] = ts_data["timestamp"].astype(str)
    r = result_row.iloc[0]
    return {
        "cust_id": cust_id,
        "risk_score": float(r["risk_score"]),
        "risk_level": r["risk_level"],
        "status": r["status"],
        "anomaly_score": float(r["anomaly_score"]),
        "reason": r["reason"],
        "timeseries": json.loads(ts_data.to_json(orient="records"))
    }


@app.get("/api/customers")
def get_customers(username: str = Depends(verify_token)):
    if _store["raw_df"] is None:
        raise HTTPException(status_code=404, detail="No data yet")
    return sorted(_store["raw_df"]["cust_id"].unique().tolist())


@app.get("/api/report")
def get_report(username: str = Depends(verify_token)):
    if _store["report"] is None:
        raise HTTPException(status_code=404, detail="No supervised report available")
    return _store["report"]


@app.get("/api/risk-histogram")
def get_risk_histogram(username: str = Depends(verify_token)):
    if _store["results"] is None:
        raise HTTPException(status_code=404, detail="No results yet")
    r = _store["results"]
    bins = list(range(0, 110, 10))
    labels_list = [f"{b}-{b+10}" for b in bins[:-1]]
    counts = pd.cut(r["risk_score"], bins=bins, labels=labels_list, right=False).value_counts().sort_index()
    return [{"range": str(k), "count": int(v)} for k, v in counts.items()]
