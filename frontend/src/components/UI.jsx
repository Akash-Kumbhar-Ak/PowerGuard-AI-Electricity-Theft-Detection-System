export function StatCard({ title, value, sub, icon: Icon, color = 'amber', glow }) {
  const colors = {
    amber: 'from-amber-500 to-orange-500',
    red:   'from-red-500 to-rose-500',
    green: 'from-green-500 to-emerald-500',
    blue:  'from-blue-500 to-cyan-500',
  }
  const glows = {
    amber: 'glow-yellow',
    red:   'glow-red',
    green: 'glow-green',
    blue:  'glow-blue',
  }
  return (
    <div className={`card ${glow ? glows[color] : ''} hover:scale-[1.02] transition-transform duration-200`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-slate-400 text-sm mb-1">{title}</p>
          <p className="text-3xl font-bold text-white">{value}</p>
          {sub && <p className="text-slate-500 text-xs mt-1">{sub}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colors[color]} flex items-center justify-center shadow-lg`}>
          <Icon size={22} className="text-white" />
        </div>
      </div>
    </div>
  )
}

export function RiskBadge({ level }) {
  if (level === 'High')   return <span className="badge-high">{level}</span>
  if (level === 'Medium') return <span className="badge-medium">{level}</span>
  return <span className="badge-low">{level}</span>
}

export function StatusBadge({ status }) {
  return status === 'Suspicious'
    ? <span className="badge-suspicious">{status}</span>
    : <span className="badge-normal">{status}</span>
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-amber-500/20" />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-amber-500 animate-spin" />
      </div>
    </div>
  )
}

export function EmptyState({ message = 'No data available' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-500">
      <div className="w-16 h-16 rounded-2xl bg-white/4 flex items-center justify-center mb-4">
        <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
        </svg>
      </div>
      <p className="text-sm">{message}</p>
    </div>
  )
}

export function RiskBar({ score }) {
  const color = score >= 65 ? '#ef4444' : score >= 35 ? '#eab308' : '#22c55e'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500"
          style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="text-xs font-mono text-slate-300 w-8 text-right">{score.toFixed(0)}</span>
    </div>
  )
}
