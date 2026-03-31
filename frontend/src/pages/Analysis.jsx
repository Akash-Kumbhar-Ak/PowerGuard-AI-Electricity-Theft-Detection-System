import { useState, useRef } from 'react'
import { Upload, Play, CheckCircle, AlertCircle, ChevronDown, TrendingUp } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts'
import { Spinner, RiskBadge, StatusBadge } from '../components/UI'
import api from '../api'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass rounded-xl px-3 py-2 text-xs text-slate-200 shadow-xl">
      <p className="font-semibold mb-1 text-slate-400">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {Number(p.value).toFixed(3)}</p>
      ))}
    </div>
  )
}

function FileDropZone({ label, file, onFile, accept = '.csv' }) {
  const ref = useRef()
  const [drag, setDrag] = useState(false)

  const handle = f => { if (f) onFile(f) }
  const onDrop = e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]) }

  return (
    <div
      onClick={() => ref.current.click()}
      onDragOver={e => { e.preventDefault(); setDrag(true) }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200
        ${drag ? 'border-amber-500 bg-amber-500/10' : file ? 'border-green-500/50 bg-green-500/5' : 'border-white/15 hover:border-amber-500/50 hover:bg-white/3'}`}>
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={e => handle(e.target.files[0])} />
      {file
        ? <div className="flex items-center justify-center gap-2 text-green-400">
            <CheckCircle size={18} />
            <span className="text-sm font-medium truncate max-w-[200px]">{file.name}</span>
          </div>
        : <>
            <Upload size={24} className="mx-auto text-slate-500 mb-2" />
            <p className="text-slate-400 text-sm font-medium">{label}</p>
            <p className="text-slate-600 text-xs mt-1">Click or drag & drop CSV</p>
          </>}
    </div>
  )
}

export default function Analysis() {
  const [usageFile, setUsageFile] = useState(null)
  const [labelsFile, setLabelsFile] = useState(null)
  const [model, setModel] = useState('xgboost')
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [customers, setCustomers] = useState([])
  const [selectedCust, setSelectedCust] = useState('')
  const [custData, setCustData] = useState(null)
  const [custLoading, setCustLoading] = useState(false)
  const [report, setReport] = useState(null)

  const runDetection = async () => {
    if (!usageFile) { setError('Please upload the usage CSV file.'); return }
    setError(''); setRunning(true); setDone(false)
    try {
      const fd = new FormData()
      fd.append('usage_file', usageFile)
      if (labelsFile) fd.append('labels_file', labelsFile)
      fd.append('model_type', model)
      await api.post('/detect', fd, { headers: { 'Content-Type': 'multipart/form-data' } })

      const [custRes, repRes] = await Promise.allSettled([
        api.get('/customers'),
        api.get('/report'),
      ])
      if (custRes.status === 'fulfilled') {
        setCustomers(custRes.value.data)
        setSelectedCust(custRes.value.data[0] || '')
      }
      if (repRes.status === 'fulfilled') setReport(repRes.value.data)
      setDone(true)
    } catch (e) {
      setError(e.response?.data?.detail || 'Detection failed.')
    } finally {
      setRunning(false)
    }
  }

  const loadCustomer = async id => {
    if (!id) return
    setSelectedCust(id); setCustLoading(true); setCustData(null)
    try {
      const { data } = await api.get(`/customer/${id}`)
      setCustData(data)
    } catch { /* ignore */ }
    finally { setCustLoading(false) }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Analysis</h1>
        <p className="text-slate-400 text-sm mt-1">Upload data and run AI-powered theft detection</p>
      </div>

      {/* Upload card */}
      <div className="card">
        <h3 className="text-white font-semibold mb-4">Upload Dataset</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <FileDropZone label="Usage CSV (required)" file={usageFile} onFile={setUsageFile} />
          <FileDropZone label="Labels CSV (optional)" file={labelsFile} onFile={setLabelsFile} />
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <div className="relative">
            <select value={model} onChange={e => setModel(e.target.value)}
              className="input-field pr-10 appearance-none cursor-pointer w-48">
              <option value="xgboost">XGBoost</option>
              <option value="random_forest">Random Forest</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          </div>

          <button onClick={runDetection} disabled={running} className="btn-primary flex items-center gap-2">
            {running
              ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>Running...</>
              : <><Play size={16} />Run Detection</>}
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 mt-4 text-red-400 text-sm">
            <AlertCircle size={16} />{error}
          </div>
        )}
        {done && (
          <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/30 rounded-xl px-4 py-3 mt-4 text-green-400 text-sm">
            <CheckCircle size={16} />Detection complete! View results in Dashboard and Reports.
          </div>
        )}
      </div>

      {/* Model report */}
      {report && (
        <div className="card">
          <h3 className="text-white font-semibold mb-4">Model Performance Report</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/8">
                  {['Class', 'Precision', 'Recall', 'F1-Score', 'Support'].map(h => (
                    <th key={h} className="text-left text-slate-400 font-medium pb-3 pr-6">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {Object.entries(report).filter(([k]) => !['accuracy','macro avg','weighted avg'].includes(k)).map(([cls, m]) => (
                  <tr key={cls} className="hover:bg-white/3">
                    <td className="py-2.5 pr-6 text-white font-medium">{cls === '0' ? 'Normal' : cls === '1' ? 'Theft' : cls}</td>
                    <td className="py-2.5 pr-6 text-slate-300">{(m.precision * 100).toFixed(1)}%</td>
                    <td className="py-2.5 pr-6 text-slate-300">{(m.recall * 100).toFixed(1)}%</td>
                    <td className="py-2.5 pr-6 text-slate-300">{(m['f1-score'] * 100).toFixed(1)}%</td>
                    <td className="py-2.5 text-slate-400">{m.support}</td>
                  </tr>
                ))}
                {report.accuracy && (
                  <tr className="border-t border-white/10">
                    <td className="py-2.5 pr-6 text-amber-400 font-semibold">Accuracy</td>
                    <td colSpan={3} className="py-2.5 text-amber-400 font-semibold">{(report.accuracy * 100).toFixed(1)}%</td>
                    <td></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer drill-down */}
      {customers.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp size={18} className="text-amber-400" />
            <h3 className="text-white font-semibold">Customer Consumption Graph</h3>
          </div>

          <div className="relative mb-4 w-64">
            <select value={selectedCust} onChange={e => loadCustomer(e.target.value)}
              className="input-field pr-10 appearance-none cursor-pointer w-full">
              {customers.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          </div>

          {custLoading && <Spinner />}

          {custData && !custLoading && (
            <>
              {/* Risk info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                {[
                  { label: 'Risk Score', value: custData.risk_score.toFixed(1) },
                  { label: 'Risk Level', value: <RiskBadge level={custData.risk_level} /> },
                  { label: 'Status', value: <StatusBadge status={custData.status} /> },
                  { label: 'Anomaly Score', value: custData.anomaly_score.toFixed(1) },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white/4 rounded-xl px-4 py-3">
                    <p className="text-slate-500 text-xs mb-1">{label}</p>
                    <p className="text-white font-semibold text-sm">{value}</p>
                  </div>
                ))}
              </div>

              {custData.reason && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3 mb-5 text-amber-300 text-sm">
                  <span className="font-semibold">Reason: </span>{custData.reason}
                </div>
              )}

              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={custData.timeseries} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="timestamp"
                    tickFormatter={v => v.slice(11, 16)}
                    tick={{ fill: '#64748b', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                  <Line type="monotone" dataKey="kw_usage" name="kW Usage"
                    stroke="#f59e0b" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="pf" name="Power Factor"
                    stroke="#3b82f6" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                </LineChart>
              </ResponsiveContainer>
            </>
          )}
        </div>
      )}
    </div>
  )
}
