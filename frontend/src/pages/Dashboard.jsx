import { useEffect, useState } from 'react'
import { Users, AlertTriangle, ShieldAlert, Activity } from 'lucide-react'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  AreaChart, Area
} from 'recharts'
import { StatCard, RiskBadge, StatusBadge, RiskBar, Spinner, EmptyState } from '../components/UI'
import api from '../api'
import { useNavigate } from 'react-router-dom'

const COLORS = { High: '#ef4444', Medium: '#eab308', Low: '#22c55e' }
const CHART_COLORS = ['#ef4444', '#eab308', '#22c55e']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass rounded-xl px-3 py-2 text-xs text-slate-200 shadow-xl">
      <p className="font-semibold mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [topRisky, setTopRisky] = useState([])
  const [histogram, setHistogram] = useState([])
  const [loading, setLoading] = useState(true)
  const [noData, setNoData] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([
      api.get('/stats'),
      api.get('/top-risky?n=15'),
      api.get('/risk-histogram'),
    ]).then(([s, t, h]) => {
      setStats(s.data)
      setTopRisky(t.data)
      setHistogram(h.data)
    }).catch(err => {
      if (err.response?.status === 404) setNoData(true)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  if (noData) return (
    <div className="flex flex-col items-center justify-center h-full py-32">
      <EmptyState message="No detection results yet. Run analysis first." />
      <button className="btn-primary mt-6" onClick={() => navigate('/analysis')}>
        Go to Analysis
      </button>
    </div>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">Real-time electricity theft detection overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Customers" value={stats.total} sub="Monitored accounts"
          icon={Users} color="blue" />
        <StatCard title="Suspicious" value={stats.suspicious}
          sub={`${((stats.suspicious / stats.total) * 100).toFixed(1)}% of total`}
          icon={AlertTriangle} color="red" glow />
        <StatCard title="High Risk" value={stats.high_risk} sub="Immediate attention"
          icon={ShieldAlert} color="amber" glow />
        <StatCard title="Avg Risk Score" value={stats.avg_risk.toFixed(1)} sub="Out of 100"
          icon={Activity} color="green" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut */}
        <div className="card">
          <h3 className="text-white font-semibold mb-4">Risk Level Distribution</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={stats.risk_distribution} cx="50%" cy="50%"
                innerRadius={65} outerRadius={95} paddingAngle={4} dataKey="value">
                {stats.risk_distribution.map((entry, i) => (
                  <Cell key={i} fill={CHART_COLORS[i]} stroke="transparent" />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-6 mt-2">
            {stats.risk_distribution.map((d, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: CHART_COLORS[i] }} />
                <span className="text-slate-400 text-xs">{d.name} ({d.value})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Risk Histogram */}
        <div className="card">
          <h3 className="text-white font-semibold mb-4">Risk Score Distribution</h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={histogram} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="range" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="count" name="Customers"
                stroke="#f59e0b" fill="url(#riskGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top risky bar chart */}
      <div className="card">
        <h3 className="text-white font-semibold mb-4">Top 15 Customers by Risk Score</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={topRisky} margin={{ top: 5, right: 10, left: -20, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="cust_id" tick={{ fill: '#64748b', fontSize: 10 }} angle={-35} textAnchor="end" />
            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} domain={[0, 100]} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="risk_score" name="Risk Score" radius={[4, 4, 0, 0]}>
              {topRisky.map((entry, i) => (
                <Cell key={i} fill={COLORS[entry.risk_level] || '#64748b'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top risky table */}
      <div className="card">
        <h3 className="text-white font-semibold mb-4">High Risk Customers</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8">
                {['Customer ID', 'Risk Score', 'Risk Level', 'Status'].map(h => (
                  <th key={h} className="text-left text-slate-400 font-medium pb-3 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {topRisky.map(row => (
                <tr key={row.cust_id} className="hover:bg-white/3 transition-colors">
                  <td className="py-3 pr-4 text-white font-mono text-xs">{row.cust_id}</td>
                  <td className="py-3 pr-4 w-40"><RiskBar score={row.risk_score} /></td>
                  <td className="py-3 pr-4"><RiskBadge level={row.risk_level} /></td>
                  <td className="py-3"><StatusBadge status={row.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
