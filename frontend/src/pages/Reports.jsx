import { useEffect, useState, useMemo } from 'react'
import { Download, Search, Filter } from 'lucide-react'
import { RiskBadge, StatusBadge, RiskBar, Spinner, EmptyState } from '../components/UI'
import api from '../api'
import { useNavigate } from 'react-router-dom'

export default function Reports() {
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [noData, setNoData] = useState(false)
  const [search, setSearch] = useState('')
  const [riskFilter, setRiskFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortBy, setSortBy] = useState('risk_score')
  const [sortDir, setSortDir] = useState('desc')
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/results').then(r => setResults(r.data))
      .catch(e => { if (e.response?.status === 404) setNoData(true) })
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    let d = [...results]
    if (search) d = d.filter(r => r.cust_id.toLowerCase().includes(search.toLowerCase()))
    if (riskFilter !== 'All') d = d.filter(r => r.risk_level === riskFilter)
    if (statusFilter !== 'All') d = d.filter(r => r.status === statusFilter)
    d.sort((a, b) => sortDir === 'desc' ? b[sortBy] - a[sortBy] : a[sortBy] - b[sortBy])
    return d
  }, [results, search, riskFilter, statusFilter, sortBy, sortDir])

  const downloadCSV = () => {
    const cols = ['cust_id', 'risk_score', 'risk_level', 'status', 'anomaly_score', 'reason']
    const header = cols.join(',')
    const rows = filtered.map(r => cols.map(c => `"${r[c] ?? ''}"`).join(','))
    const blob = new Blob([header + '\n' + rows.join('\n')], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = 'theft_detection_report.csv'; a.click()
  }

  const toggleSort = col => {
    if (sortBy === col) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    else { setSortBy(col); setSortDir('desc') }
  }

  if (loading) return <Spinner />
  if (noData) return (
    <div className="flex flex-col items-center justify-center py-32">
      <EmptyState message="No results yet. Run detection in Analysis first." />
      <button className="btn-primary mt-6" onClick={() => navigate('/analysis')}>Go to Analysis</button>
    </div>
  )

  const suspicious = results.filter(r => r.status === 'Suspicious').length
  const accuracy = results.some(r => r.actual_theft !== undefined)
    ? (results.filter(r => (r.status === 'Suspicious') === (r.actual_theft === 'True')).length / results.length * 100).toFixed(1)
    : null

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports</h1>
          <p className="text-slate-400 text-sm mt-1">
            {results.length} customers &bull; {suspicious} suspicious
            {accuracy && <> &bull; <span className="text-green-400">{accuracy}% accuracy</span></>}
          </p>
        </div>
        <button onClick={downloadCSV} className="btn-primary flex items-center gap-2">
          <Download size={16} />Download CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input-field pl-10 py-2.5 text-sm" placeholder="Search customer ID..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <div className="flex items-center gap-2">
            <Filter size={15} className="text-slate-500" />
            {['All', 'High', 'Medium', 'Low'].map(v => (
              <button key={v} onClick={() => setRiskFilter(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                  ${riskFilter === v ? 'bg-amber-500 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}>
                {v}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {['All', 'Suspicious', 'Normal'].map(v => (
              <button key={v} onClick={() => setStatusFilter(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                  ${statusFilter === v ? 'bg-amber-500 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}>
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8 bg-white/3">
                {[
                  { key: 'cust_id', label: 'Customer ID' },
                  { key: 'risk_score', label: 'Risk Score' },
                  { key: 'risk_level', label: 'Risk Level' },
                  { key: 'status', label: 'Status' },
                  { key: 'anomaly_score', label: 'Anomaly Score' },
                  { key: 'reason', label: 'Reason' },
                ].map(({ key, label }) => (
                  <th key={key}
                    onClick={() => ['risk_score', 'anomaly_score'].includes(key) && toggleSort(key)}
                    className={`text-left text-slate-400 font-medium px-5 py-3.5 whitespace-nowrap
                      ${['risk_score', 'anomaly_score'].includes(key) ? 'cursor-pointer hover:text-white select-none' : ''}`}>
                    {label}
                    {sortBy === key && <span className="ml-1">{sortDir === 'desc' ? '↓' : '↑'}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.length === 0
                ? <tr><td colSpan={6} className="text-center py-12 text-slate-500">No results match filters</td></tr>
                : filtered.map(row => (
                  <tr key={row.cust_id} className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-3.5 text-white font-mono text-xs">{row.cust_id}</td>
                    <td className="px-5 py-3.5 w-44"><RiskBar score={row.risk_score} /></td>
                    <td className="px-5 py-3.5"><RiskBadge level={row.risk_level} /></td>
                    <td className="px-5 py-3.5"><StatusBadge status={row.status} /></td>
                    <td className="px-5 py-3.5 text-slate-300 font-mono text-xs">{row.anomaly_score?.toFixed(1)}</td>
                    <td className="px-5 py-3.5 text-slate-400 text-xs max-w-xs truncate" title={row.reason}>{row.reason}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-white/8 text-slate-500 text-xs">
          Showing {filtered.length} of {results.length} records
        </div>
      </div>
    </div>
  )
}
