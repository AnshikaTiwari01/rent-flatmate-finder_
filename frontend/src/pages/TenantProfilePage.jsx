import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { Button, Input, PageHeader, Panel } from '../components/ui'

export default function TenantProfilePage() {
  const [form, setForm] = useState({ preferred_location: '', budget_min: '', budget_max: '', move_in_date: '' })
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/api/profile/me').then(({ data }) => {
      setForm({ preferred_location: data.preferred_location, budget_min: data.budget_min, budget_max: data.budget_max, move_in_date: data.move_in_date || '' })
    }).catch(() => {})
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/api/profile/me', { ...form, budget_min: Number(form.budget_min), budget_max: Number(form.budget_max), move_in_date: form.move_in_date || null })
      setMessage('Profile saved! Redirecting to browse...')
      setTimeout(() => navigate('/browse'), 800)
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Failed to save profile')
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <PageHeader eyebrow="Tenant setup" title="Your matching profile" subtitle="This powers AI compatibility scoring for every listing you browse." />
      <Panel className="p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input name="preferred_location" required placeholder="Preferred location" value={form.preferred_location} onChange={(e) => setForm({ ...form, preferred_location: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input name="budget_min" type="number" required placeholder="Min budget" value={form.budget_min} onChange={(e) => setForm({ ...form, budget_min: e.target.value })} />
            <Input name="budget_max" type="number" required placeholder="Max budget" value={form.budget_max} onChange={(e) => setForm({ ...form, budget_max: e.target.value })} />
          </div>
          <Input name="move_in_date" type="date" value={form.move_in_date} onChange={(e) => setForm({ ...form, move_in_date: e.target.value })} />
          <Button className="w-full">Save profile</Button>
          {message && <p className="rounded-2xl bg-slate-50 p-3 text-sm text-muted">{message}</p>}
        </form>
      </Panel>
    </div>
  )
}
