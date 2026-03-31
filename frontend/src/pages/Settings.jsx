import { Zap, Shield, Brain, BarChart2, Info } from 'lucide-react'

const Section = ({ icon: Icon, title, children }) => (
  <div className="card">
    <div className="flex items-center gap-3 mb-4">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-red-500/20 border border-amber-500/20 flex items-center justify-center">
        <Icon size={17} className="text-amber-400" />
      </div>
      <h3 className="text-white font-semibold">{title}</h3>
    </div>
    {children}
  </div>
)

const Row = ({ label, value }) => (
  <div className="flex items-center justify-between py-2.5 border-b border-white/5 last:border-0">
    <span className="text-slate-400 text-sm">{label}</span>
    <span className="text-white text-sm font-medium">{value}</span>
  </div>
)

export default function Settings() {
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 text-sm mt-1">System configuration and information</p>
      </div>

      <Section icon={Shield} title="Admin Accounts">
        <Row label="admin" value="admin123" />
        <Row label="analyst" value="detect@2025" />
        <p className="text-slate-500 text-xs mt-3">To change credentials, edit <code className="text-amber-400">ADMIN_CREDENTIALS</code> in <code className="text-amber-400">backend/main.py</code></p>
      </Section>

      <Section icon={BarChart2} title="Risk Score Thresholds">
        <div className="space-y-3 mt-1">
          {[
            { label: 'Low Risk', range: '0 – 34', color: 'bg-green-500', badge: 'badge-low' },
            { label: 'Medium Risk', range: '35 – 64', color: 'bg-yellow-500', badge: 'badge-medium' },
            { label: 'High Risk', range: '65 – 100', color: 'bg-red-500', badge: 'badge-high' },
          ].map(({ label, range, color, badge }) => (
            <div key={label} className="flex items-center justify-between bg-white/4 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3">
                <div className={`w-2.5 h-2.5 rounded-full ${color}`} />
                <span className="text-slate-300 text-sm">{label}</span>
              </div>
              <span className={badge}>{range}</span>
            </div>
          ))}
        </div>
        <p className="text-slate-500 text-xs mt-3">
          Formula: <code className="text-amber-400">40% anomaly + 30% tamper events + 30% usage deviation</code>
          <br />Blended 50/50 with supervised model probability when labels are provided.
        </p>
      </Section>

      <Section icon={Brain} title="ML Models">
        <Row label="Unsupervised" value="Isolation Forest (contamination=15%)" />
        <Row label="Supervised" value="XGBoost / Random Forest" />
        <Row label="Train/Test Split" value="70% / 30%" />
        <Row label="Scaler" value="StandardScaler" />
      </Section>

      <Section icon={Zap} title="Feature Engineering">
        {[
          'Average / Std / Min / Max kW usage per customer',
          'Tamper event counts (short circuit, meter reset, meter reverse)',
          'Voltage-current inconsistency (expected vs actual kW)',
          'Usage drop ratio (min / avg)',
          'Low power factor flag (PF < 0.8)',
          'Timestamp features: hour, day, month, day-of-week',
        ].map(f => (
          <div key={f} className="flex items-start gap-2 py-1.5 border-b border-white/5 last:border-0">
            <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
            <span className="text-slate-400 text-sm">{f}</span>
          </div>
        ))}
      </Section>

      <Section icon={Info} title="About">
        <Row label="System" value="PowerGuard AI" />
        <Row label="Frontend" value="React + Vite + Tailwind CSS" />
        <Row label="Backend" value="FastAPI + Python" />
        <Row label="Charts" value="Recharts" />
        <Row label="Version" value="1.0.0" />
      </Section>
    </div>
  )
}
