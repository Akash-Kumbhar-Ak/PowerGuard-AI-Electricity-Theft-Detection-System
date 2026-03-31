import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import xgboost as xgb
import warnings
warnings.filterwarnings("ignore")


def load_and_preprocess(usage_path, labels_path=None):
    df = pd.read_csv(usage_path, parse_dates=["timestamp"])
    df["hour"] = df["timestamp"].dt.hour
    df["day"] = df["timestamp"].dt.day
    df["month"] = df["timestamp"].dt.month
    df["dayofweek"] = df["timestamp"].dt.dayofweek

    # Fill missing values
    df.fillna(df.median(numeric_only=True), inplace=True)

    labels = None
    if labels_path:
        labels = pd.read_csv(labels_path)
        labels["is_theft"] = labels["is_theft"].astype(str).str.strip().str.lower() == "true"

    return df, labels


def engineer_features(df):
    grp = df.groupby("cust_id")

    feat = pd.DataFrame()
    feat["avg_kw"] = grp["kw_usage"].mean()
    feat["std_kw"] = grp["kw_usage"].std().fillna(0)
    feat["min_kw"] = grp["kw_usage"].min()
    feat["max_kw"] = grp["kw_usage"].max()
    feat["avg_voltage"] = grp["voltage"].mean()
    feat["avg_current"] = grp["current"].mean()
    feat["avg_pf"] = grp["pf"].mean()
    feat["short_circuit_count"] = grp["short_circuit"].sum()
    feat["meter_reset_count"] = grp["meter_reset"].sum()
    feat["meter_reverse_count"] = grp["meter_reverse"].sum()
    feat["tamper_events"] = feat["short_circuit_count"] + feat["meter_reset_count"] + feat["meter_reverse_count"]

    # Voltage-current inconsistency: expected kw ~ V*I*pf/1000
    feat["expected_kw"] = (feat["avg_voltage"] * feat["avg_current"] * feat["avg_pf"]) / 1000
    feat["kw_inconsistency"] = abs(feat["avg_kw"] - feat["expected_kw"])

    # Sudden drop: ratio of min to avg
    feat["usage_drop_ratio"] = feat["min_kw"] / (feat["avg_kw"] + 1e-6)

    # Low PF flag
    feat["low_pf_flag"] = (feat["avg_pf"] < 0.8).astype(int)

    feat = feat.reset_index()
    return feat


def run_isolation_forest(feat_df):
    feature_cols = [c for c in feat_df.columns if c != "cust_id"]
    X = feat_df[feature_cols].values
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    iso = IsolationForest(contamination=0.15, random_state=42, n_estimators=200)
    iso.fit(X_scaled)
    scores = iso.decision_function(X_scaled)          # higher = more normal
    anomaly_score = 1 - (scores - scores.min()) / (scores.max() - scores.min() + 1e-9)
    labels_pred = iso.predict(X_scaled)               # -1 = anomaly

    return anomaly_score, labels_pred, scaler, iso


def run_supervised(feat_df, labels_df, model_type="xgboost"):
    merged = feat_df.merge(labels_df, on="cust_id")
    feature_cols = [c for c in feat_df.columns if c != "cust_id"]
    X = merged[feature_cols].values
    y = merged["is_theft"].astype(int).values

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.3, random_state=42, stratify=y if y.sum() > 1 else None
    )

    if model_type == "xgboost":
        model = xgb.XGBClassifier(n_estimators=100, use_label_encoder=False,
                                   eval_metric="logloss", random_state=42)
    else:
        model = RandomForestClassifier(n_estimators=100, random_state=42)

    model.fit(X_train, y_train)
    report = classification_report(y_test, model.predict(X_test), output_dict=True, zero_division=0)

    proba = model.predict_proba(X_scaled)[:, 1]
    return proba, model, scaler, report


def compute_risk_score(feat_df, anomaly_score, supervised_proba=None):
    tamper = feat_df["tamper_events"].values
    tamper_norm = tamper / (tamper.max() + 1e-9)

    avg_kw = feat_df["avg_kw"].values
    global_avg = avg_kw.mean()
    usage_dev = abs(avg_kw - global_avg) / (global_avg + 1e-9)
    usage_dev_norm = usage_dev / (usage_dev.max() + 1e-9)

    if supervised_proba is not None:
        risk = 0.40 * anomaly_score + 0.30 * tamper_norm + 0.30 * usage_dev_norm
        # blend with supervised
        risk = 0.5 * risk + 0.5 * supervised_proba
    else:
        risk = 0.40 * anomaly_score + 0.30 * tamper_norm + 0.30 * usage_dev_norm

    risk = np.clip(risk * 100, 0, 100)
    return risk


def risk_label(score):
    if score >= 65:
        return "High"
    elif score >= 35:
        return "Medium"
    return "Low"


def build_results(feat_df, anomaly_score, iso_labels, risk_scores, supervised_proba=None, true_labels=None):
    results = feat_df[["cust_id"]].copy()
    results["anomaly_score"] = (anomaly_score * 100).round(2)
    results["risk_score"] = risk_scores.round(2)
    results["status"] = results["risk_score"].apply(
        lambda s: "Suspicious" if s >= 35 else "Normal"
    )
    results["risk_level"] = results["risk_score"].apply(risk_label)

    if supervised_proba is not None:
        results["supervised_prob"] = (supervised_proba * 100).round(2)

    if true_labels is not None:
        results = results.merge(true_labels.rename(columns={"is_theft": "actual_theft"}), on="cust_id", how="left")

    # Reason column
    reasons = []
    for _, row in feat_df.iterrows():
        r = []
        if row["meter_reverse_count"] > 0:
            r.append("Meter reverse detected")
        if row["meter_reset_count"] > 0:
            r.append("Frequent meter resets")
        if row["short_circuit_count"] > 0:
            r.append("Short circuit events")
        if row["avg_pf"] < 0.8:
            r.append("Low power factor")
        if row["kw_inconsistency"] > 0.3:
            r.append("Voltage-current inconsistency")
        if row["usage_drop_ratio"] < 0.3:
            r.append("Sudden usage drop")
        reasons.append("; ".join(r) if r else "Statistical anomaly")

    results["reason"] = reasons
    return results
