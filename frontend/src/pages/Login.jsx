import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Zap, Lock, User, Eye, EyeOff, AlertCircle } from 'lucide-react'
import { useAuth } from '../AuthContext'
import api from '../api'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/login', { username, password })
      login(data.username, data.token)
      navigate('/dashboard')
    } catch {
      setError('Invalid username or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-[#0f1117] to-slate-900" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse" style={{animationDelay:'1s'}} />
      <div className="absolute inset-0 opacity-5"
        style={{backgroundImage:'linear-gradient(rgba(255,255,255,.1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.1) 1px,transparent 1px)',backgroundSize:'50px 50px'}} />

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500 to-red-500 shadow-2xl mb-4">
            <Zap size={40} className="text-white" fill="white" />
          </div>
          <h1 className="text-3xl font-bold gradient-text">PowerGuard AI</h1>
          <p className="text-slate-400 mt-1 text-sm">Electricity Theft Detection System</p>
        </div>

        <div className="card shadow-2xl">
          <h2 className="text-xl font-semibold text-white mb-1">Admin Login</h2>
          <p className="text-slate-400 text-sm mb-6">Sign in to access the detection dashboard</p>

          {error && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 mb-4 text-red-400 text-sm">
              <AlertCircle size={16} />{error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-slate-400 text-sm mb-1.5 block">Username</label>
              <div style={{position:'relative'}}>
                <User size={16} style={{position:'absolute',left:'14px',top:'50%',transform:'translateY(-50%)',color:'#64748b',pointerEvents:'none'}} />
                <input className="input-field" style={{paddingLeft:'42px'}} placeholder="Enter username"
                  value={username} onChange={e => setUsername(e.target.value)} required />
              </div>
            </div>
            <div>
              <label className="text-slate-400 text-sm mb-1.5 block">Password</label>
              <div style={{position:'relative'}}>
                <Lock size={16} style={{position:'absolute',left:'14px',top:'50%',transform:'translateY(-50%)',color:'#64748b',pointerEvents:'none'}} />
                <input className="input-field" style={{paddingLeft:'42px',paddingRight:'42px'}} type={showPw ? 'text' : 'password'}
                  placeholder="Enter password" value={password} onChange={e => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  style={{position:'absolute',right:'14px',top:'50%',transform:'translateY(-50%)',color:'#64748b',background:'none',border:'none',cursor:'pointer',padding:0,display:'flex'}}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading
                ? <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>Signing in...
                  </span>
                : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-white/8">
            <p className="text-slate-500 text-xs text-center">
              Demo: <span className="text-slate-400">admin / admin123</span> &nbsp;|&nbsp;
              <span className="text-slate-400">analyst / detect@2025</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
