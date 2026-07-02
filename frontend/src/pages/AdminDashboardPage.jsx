import { useEffect, useState } from 'react'
import api, { getApiError } from '../lib/api'
import { Button, EmptyState, PageHeader, Panel, StatPill } from '../components/ui'

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [statsRes, usersRes, listingsRes] = await Promise.all([
        api.get('/api/admin/stats'),
        api.get('/api/admin/users'),
        api.get('/api/admin/listings'),
      ])
      setStats(statsRes.data)
      setUsers(usersRes.data)
      setListings(listingsRes.data)
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (loading) {
    return <div className="p-10 text-center text-muted">Loading admin dashboard...</div>
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <EmptyState
          title="Admin dashboard could not load"
          text={error}
          action={
            <div className="space-y-3 text-left text-sm text-muted">
              <p>1. Open a terminal and run:</p>
              <pre className="rounded-2xl bg-slate-900 p-4 text-xs text-white">cd backend{'\n'}venv\Scripts\activate{'\n'}python run.py</pre>
              <p>2. Check `http://127.0.0.1:8080/health` in browser</p>
              <Button onClick={load}>Retry</Button>
            </div>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Platform admin" title="Control center" subtitle="Manage users, listings, and monitor platform activity." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatPill label="Users" value={stats.total_users} />
        <StatPill label="Tenants" value={stats.total_tenants} tone="accent" />
        <StatPill label="Owners" value={stats.total_owners} />
        <StatPill label="Active listings" value={stats.active_listings} tone="success" />
        <StatPill label="Interests" value={stats.total_interests} />
        <StatPill label="Messages" value={stats.total_messages} />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <Panel className="p-6">
          <h2 className="mb-4 text-xl font-bold text-ink">Users</h2>
          <div className="space-y-3">
            {users.map((user) => (
              <div key={user.id} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <div><p className="font-semibold text-ink">{user.full_name}</p><p className="text-sm text-muted">{user.email} · {user.role}</p></div>
                {user.role !== 'admin' && (
                  <Button variant="secondary" className="!py-2 !text-xs" onClick={() => api.patch(`/api/admin/users/${user.id}`, { is_active: !user.is_active }).then(load)}>
                    {user.is_active ? 'Deactivate' : 'Activate'}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Panel>
        <Panel className="p-6">
          <h2 className="mb-4 text-xl font-bold text-ink">Listings</h2>
          <div className="space-y-3">
            {listings.map((listing) => (
              <div key={listing.id} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <div><p className="font-semibold text-ink">{listing.title}</p><p className="text-sm text-muted">{listing.location} · ₹{listing.rent}</p></div>
                <Button variant="secondary" className="!py-2 !text-xs capitalize" onClick={() => api.patch(`/api/admin/listings/${listing.id}`, { status: listing.status === 'active' ? 'filled' : 'active' }).then(load)}>
                  Mark {listing.status === 'active' ? 'filled' : 'active'}
                </Button>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  )
}
