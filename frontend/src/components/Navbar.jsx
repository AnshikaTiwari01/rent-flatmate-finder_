import { NavLink, useNavigate } from 'react-router-dom'
import { Home, LayoutDashboard, LogOut, MessageCircle, Search, Shield, UserCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const roleLinks = {
    tenant: [
      { to: '/browse', label: 'Browse', icon: Search },
      { to: '/profile', label: 'Profile', icon: UserCircle },
      { to: '/interests', label: 'Interests', icon: LayoutDashboard },
      { to: '/chat', label: 'Chat', icon: MessageCircle },
    ],
    owner: [
      { to: '/owner', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/owner/listings/new', label: 'List Room', icon: Home },
      { to: '/chat', label: 'Chat', icon: MessageCircle },
    ],
    admin: [{ to: '/admin', label: 'Admin', icon: Shield }],
  }

  const links = user ? roleLinks[user.role] || [] : []

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0b1220]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <NavLink to="/" className="flex items-center gap-3 text-white">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-400 to-orange-400 text-lg font-extrabold text-white shadow-lg shadow-indigo-500/30">
            N
          </div>
          <div>
            <p className="font-display text-xl leading-none">NestFind</p>
            <p className="text-xs text-indigo-200">Rent & Flatmate Finder</p>
          </div>
        </NavLink>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="hidden rounded-full border border-white/10 bg-white/5 px-4 py-2 text-right sm:block">
                <p className="text-sm font-semibold text-white">{user.full_name}</p>
                <p className="text-xs capitalize text-indigo-200">{user.role}</p>
              </div>
              <button onClick={() => { logout(); navigate('/') }} className="btn-secondary !rounded-full !py-2 !text-sm">
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">Login</NavLink>
              <NavLink to="/register" className="btn-primary !py-2 !text-sm">Get Started</NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
