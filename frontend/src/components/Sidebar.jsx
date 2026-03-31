import { NavLink, useNavigate } from 'react-router-dom'
import { Zap, LayoutDashboard, Search, FileText, Settings, LogOut, User } from 'lucide-react'
import { useAuth } from '../AuthContext'

const links = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/analysis',  icon: Search,          label: 'Analysis'  },
  { to: '/reports',   icon: FileText,         label: 'Reports'   },
  { to: '/settings',  icon: Settings,         label: 'Settings'  },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/') }

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 glass border-r border-white/8 flex flex-col z-50">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/8">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-red-500 flex items-center justify-center shadow-lg">
          <Zap size={18} className="text-white" fill="white" />
        </div>
        <div>
          <p className="font-bold text-white text-sm leading-tight">PowerGuard AI</p>
          <p className="text-slate-500 text-xs">Theft Detection</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
            <Icon size={18} />
            <span className="text-sm font-medium">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-white/8 space-y-1">
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/4">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-red-500 flex items-center justify-center">
            <User size={14} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium truncate">{user}</p>
            <p className="text-slate-500 text-xs">Administrator</p>
          </div>
        </div>
        <button onClick={handleLogout}
          className="sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-500/10">
          <LogOut size={18} />
          <span className="text-sm font-medium">Logout</span>
        </button>
      </div>
    </aside>
  )
}
