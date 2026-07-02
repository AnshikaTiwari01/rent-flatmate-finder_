import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { Button, Input, Panel } from '../components/ui'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const body = new URLSearchParams({ username: email, password })
      const { data } = await api.post('/api/auth/login', body, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
      login(data.access_token, { role: data.role, user_id: data.user_id, full_name: data.full_name, email })
      navigate({ tenant: '/browse', owner: '/owner', admin: '/admin' }[data.role] || '/')
    } catch {
      setError('Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md items-center px-4 py-12">
      <Panel className="w-full p-8">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Welcome back</p>
        <h1 className="mt-2 font-display text-4xl text-ink">Sign in to NestFind</h1>
        <p className="mt-2 text-muted">Continue as tenant, owner, or admin.</p>
        {error && <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button disabled={loading} className="w-full">{loading ? 'Signing in...' : 'Sign in'}</Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted">New here? <Link to="/register" className="font-bold text-indigo-600">Create account</Link></p>
        <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-xs text-muted">
          Demo admin: <strong>admin@rentflatmate.local</strong> / <strong>Admin@12345</strong>
        </div>
      </Panel>
    </div>
  )
}
