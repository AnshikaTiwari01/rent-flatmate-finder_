import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { getApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { Button, Input, Panel } from '../components/ui'

export default function RegisterPage() {
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'tenant' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.post('/api/auth/register', form)
      const body = new URLSearchParams({ username: form.email, password: form.password })
      const { data } = await api.post('/api/auth/login', body, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
      login(data.access_token, { role: data.role, user_id: data.user_id, full_name: data.full_name, email: form.email })
      navigate(form.role === 'owner' ? '/owner' : '/profile')
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md items-center px-4 py-12">
      <Panel className="w-full p-8">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Get started</p>
        <h1 className="mt-2 font-display text-4xl text-ink">Create your account</h1>
        <p className="mt-2 text-muted">Join as a tenant or owner. Admin accounts are created automatically by the backend.</p>
        {error && <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input name="full_name" required placeholder="Full name" value={form.full_name} onChange={handleChange} />
          <Input name="email" type="email" required placeholder="Email" value={form.email} onChange={handleChange} />
          <Input name="password" type="password" required minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={handleChange} />
          <div className="grid grid-cols-2 gap-3">
            {['tenant', 'owner'].map((role) => (
              <button key={role} type="button" onClick={() => setForm((prev) => ({ ...prev, role }))}
                className={`rounded-2xl border px-4 py-3 capitalize font-semibold transition ${form.role === role ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-line bg-white text-muted'}`}>
                {role}
              </button>
            ))}
          </div>
          <Button disabled={loading} className="w-full">{loading ? 'Creating...' : 'Create account'}</Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted">Already have an account? <Link to="/login" className="font-bold text-indigo-600">Sign in</Link></p>
      </Panel>
    </div>
  )
}
