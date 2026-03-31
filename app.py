import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go
import io
from ml_engine import (
    load_and_preprocess, engineer_features,
    run_isolation_forest, run_supervised,
    compute_risk_score, build_results
)

# ─── Page config ────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="Electricity Theft Detection",
    page_icon="⚡",
    layout="wide",
    initial_sidebar_state="expanded"
)

# ─── Admin credentials (change as needed) ───────────────────────────────────
ADMIN_CREDENTIALS = {"admin": "admin123", "analyst": "detect@2025"}

# ─── Session state ───────────────────────────────────────────────────────────
if "logged_in" not in st.session_state:
    st.session_state.logged_in = False
if "username" not in st.session_state:
    st.session_state.username = ""
if "results" not in st.session_state:
    st.session_state.results = None
if "raw_df" not in st.session_state:
    st.session_state.raw_df = None


# ─── Login page ──────────────────────────────────────────────────────────────
def login_page():
    col1, col2, col3 = st.columns([1, 1.2, 1])
    with col2:
        st.markdown("## ⚡ Electricity Theft Detection")
        st.markdown("### 🔐 Admin Login")
        with st.form("login_form"):
            username = st.text_input("Username")
            password = st.text_input("Password", type="password")
            submitted = st.form_submit_button("Login", use_container_width=True)
            if submitted:
                if username in ADMIN_CREDENTIALS and ADMIN_CREDENTIALS[username] == password:
                    st.session_state.logged_in = True
                    st.session_state.username = username
                    st.rerun()
                else:
                    st.error("Invalid username or password.")


# ─── Sidebar ─────────────────────────────────────────────────────────────────
def sidebar():
    with st.sidebar:
        st.markdown(f"### 👤 {st.session_state.username}")
        st.markdown("---")
        page = st.radio("Navigation", ["📊 Dashboard", "🔍 Analysis", "📋 Reports", "⚙️ Settings"])
        st.markdown("---")
        if st.button("🚪 Logout", use_container_width=True):
            st.session_state.logged_in = False
            st.session_state.results = None
            st.session_state.raw_df = None
            st.rerun()
    return page


# ─── Dashboard page ──────────────────────────────────────────────────────────
def dashboard_page():
    st.title("⚡ Electricity Theft Detection Dashboard")

    if st.session_state.results is None:
        st.info("Upload data in the **Analysis** tab to see results here.")
        return

    results = st.session_state.results

    # KPI cards
    total = len(results)
    suspicious = (results["status"] == "Suspicious").sum()
    high_risk = (results["risk_level"] == "High").sum()
    avg_risk = results["risk_score"].mean()

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Total Customers", total)
    c2.metric("Suspicious", suspicious, delta=f"{suspicious/total*100:.1f}%")
    c3.metric("High Risk", high_risk)
    c4.metric("Avg Risk Score", f"{avg_risk:.1f}")

    st.markdown("---")

    col_left, col_right = st.columns(2)

    with col_left:
        st.subheader("Risk Level Distribution")
        risk_counts = results["risk_level"].value_counts().reset_index()
        risk_counts.columns = ["Risk Level", "Count"]
        color_map = {"High": "#e74c3c", "Medium": "#f39c12", "Low": "#2ecc71"}
        fig = px.pie(risk_counts, names="Risk Level", values="Count",
                     color="Risk Level", color_discrete_map=color_map, hole=0.4)
        st.plotly_chart(fig, use_container_width=True)

    with col_right:
        st.subheader("Top 15 Customers by Risk Score")
        top15 = results.nlargest(15, "risk_score")
        fig2 = px.bar(top15, x="cust_id", y="risk_score", color="risk_level",
                      color_discrete_map=color_map,
                      labels={"risk_score": "Risk Score", "cust_id": "Customer"})
        fig2.update_layout(xaxis_tickangle=-45)
        st.plotly_chart(fig2, use_container_width=True)

    # Risk score histogram
    st.subheader("Risk Score Distribution")
    fig3 = px.histogram(results, x="risk_score", nbins=20, color="risk_level",
                        color_discrete_map=color_map,
                        labels={"risk_score": "Risk Score"})
    st.plotly_chart(fig3, use_container_width=True)

    # Suspicious customers table
    st.subheader("🚨 Suspicious Customers")
    susp = results[results["status"] == "Suspicious"].sort_values("risk_score", ascending=False)
    st.dataframe(susp[["cust_id", "risk_score", "risk_level", "anomaly_score", "reason"]],
                 use_container_width=True, hide_index=True)


# ─── Analysis page ───────────────────────────────────────────────────────────
def analysis_page():
    st.title("🔍 Data Analysis & Model Training")

    col1, col2 = st.columns(2)
    with col1:
        usage_file = st.file_uploader("Upload Usage CSV (required)", type="csv", key="usage")
    with col2:
        labels_file = st.file_uploader("Upload Labels CSV (optional)", type="csv", key="labels")

    model_choice = st.selectbox("Supervised Model", ["xgboost", "random_forest"])
    run_btn = st.button("🚀 Run Detection", type="primary", use_container_width=True)

    if run_btn:
        if usage_file is None:
            st.error("Please upload the usage CSV file.")
            return

        with st.spinner("Processing data and training models..."):
            usage_path = io.StringIO(usage_file.read().decode("utf-8"))
            labels_path = io.StringIO(labels_file.read().decode("utf-8")) if labels_file else None

            df, labels = load_and_preprocess(usage_path, labels_path)
            st.session_state.raw_df = df

            feat_df = engineer_features(df)

            anomaly_score, iso_labels, _, _ = run_isolation_forest(feat_df)

            supervised_proba = None
            report = None
            if labels is not None:
                supervised_proba, _, _, report = run_supervised(feat_df, labels, model_choice)

            risk_scores = compute_risk_score(feat_df, anomaly_score, supervised_proba)
            results = build_results(feat_df, anomaly_score, iso_labels, risk_scores,
                                    supervised_proba, labels)
            st.session_state.results = results

        st.success("✅ Detection complete! Go to Dashboard to view results.")

        if report:
            st.subheader("Supervised Model Performance")
            rep_df = pd.DataFrame(report).transpose().round(3)
            st.dataframe(rep_df, use_container_width=True)

        # Feature importance preview
        st.subheader("Engineered Features Preview")
        feat_display = feat_df.merge(results[["cust_id", "risk_score", "risk_level"]], on="cust_id")
        st.dataframe(feat_display.head(20), use_container_width=True, hide_index=True)

    # Customer drill-down
    if st.session_state.raw_df is not None and st.session_state.results is not None:
        st.markdown("---")
        st.subheader("📈 Customer Consumption Graph")
        cust_ids = sorted(st.session_state.raw_df["cust_id"].unique())
        selected = st.selectbox("Select Customer", cust_ids)
        cust_data = st.session_state.raw_df[st.session_state.raw_df["cust_id"] == selected].copy()
        cust_data = cust_data.sort_values("timestamp")

        fig = go.Figure()
        fig.add_trace(go.Scatter(x=cust_data["timestamp"], y=cust_data["kw_usage"],
                                 mode="lines+markers", name="kW Usage"))
        fig.add_trace(go.Scatter(x=cust_data["timestamp"], y=cust_data["voltage"] / 100,
                                 mode="lines", name="Voltage (÷100)", line=dict(dash="dash")))
        fig.update_layout(title=f"Consumption for {selected}",
                          xaxis_title="Time", yaxis_title="Value")
        st.plotly_chart(fig, use_container_width=True)

        # Show risk info for selected customer
        cust_result = st.session_state.results[st.session_state.results["cust_id"] == selected]
        if not cust_result.empty:
            r = cust_result.iloc[0]
            col_a, col_b, col_c = st.columns(3)
            col_a.metric("Risk Score", f"{r['risk_score']:.1f}")
            col_b.metric("Risk Level", r["risk_level"])
            col_c.metric("Status", r["status"])
            st.info(f"**Reason:** {r['reason']}")


# ─── Reports page ────────────────────────────────────────────────────────────
def reports_page():
    st.title("📋 Reports")

    if st.session_state.results is None:
        st.info("Run detection first in the Analysis tab.")
        return

    results = st.session_state.results

    st.subheader("Full Results Table")
    risk_filter = st.multiselect("Filter by Risk Level", ["High", "Medium", "Low"],
                                 default=["High", "Medium", "Low"])
    filtered = results[results["risk_level"].isin(risk_filter)].sort_values("risk_score", ascending=False)
    st.dataframe(filtered, use_container_width=True, hide_index=True)

    # Download
    csv = filtered.to_csv(index=False).encode("utf-8")
    st.download_button("⬇️ Download Report CSV", csv, "theft_detection_report.csv", "text/csv",
                       use_container_width=True)

    # Accuracy check if labels available
    if "actual_theft" in results.columns:
        st.markdown("---")
        st.subheader("Model vs Ground Truth")
        results["predicted_theft"] = results["status"] == "Suspicious"
        correct = (results["predicted_theft"] == results["actual_theft"]).sum()
        accuracy = correct / len(results) * 100
        st.metric("Accuracy vs Labels", f"{accuracy:.1f}%")

        confusion = pd.crosstab(results["actual_theft"], results["predicted_theft"],
                                rownames=["Actual"], colnames=["Predicted"])
        st.dataframe(confusion, use_container_width=True)


# ─── Settings page ───────────────────────────────────────────────────────────
def settings_page():
    st.title("⚙️ Settings")
    st.markdown("### Risk Score Thresholds")
    st.info("Current thresholds: **Low** < 35 | **Medium** 35–65 | **High** ≥ 65")
    st.markdown("### Admin Accounts")
    st.info("Accounts: `admin` / `analyst` — update credentials in `app.py` → `ADMIN_CREDENTIALS`")
    st.markdown("### About")
    st.markdown("""
    **AI-Based Electricity Theft Detection System**
    - Isolation Forest (unsupervised anomaly detection)
    - XGBoost / Random Forest (supervised classification)
    - Risk scoring: 40% anomaly + 30% tamper events + 30% usage deviation
    """)


# ─── Main ────────────────────────────────────────────────────────────────────
def main():
    if not st.session_state.logged_in:
        login_page()
        return

    page = sidebar()

    if page == "📊 Dashboard":
        dashboard_page()
    elif page == "🔍 Analysis":
        analysis_page()
    elif page == "📋 Reports":
        reports_page()
    elif page == "⚙️ Settings":
        settings_page()


if __name__ == "__main__":
    main()
