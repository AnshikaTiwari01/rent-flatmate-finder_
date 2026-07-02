import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, SearchX, UserCircle } from 'lucide-react'
import api from '../lib/api'
import ListingCard from '../components/ListingCard'
import { Button, EmptyState, Input, PageHeader, Panel } from '../components/ui'

export default function BrowsePage() {
  const [listings, setListings] = useState([])
  const [filters, setFilters] = useState({ location: '', budget_min: '', budget_max: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadListings = async () => {
    setLoading(true)
    setError('')
    try {
      const params = {}
      if (filters.location) params.location = filters.location
      if (filters.budget_min) params.budget_min = filters.budget_min
      if (filters.budget_max) params.budget_max = filters.budget_max
      const { data } = await api.get('/api/listings/browse', { params })
      setListings(data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Complete your tenant profile first, then browse listings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadListings() }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Tenant discovery"
        title="Discover your best matches"
        subtitle="Listings are ranked by AI compatibility score using your profile, budget, and preferred location."
      >
        <Panel className="grid w-full max-w-3xl gap-3 p-4 sm:grid-cols-4">
          <Input placeholder="Location e.g. Kanpur" value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })} />
          <Input type="number" placeholder="Min budget" value={filters.budget_min} onChange={(e) => setFilters({ ...filters, budget_min: e.target.value })} />
          <Input type="number" placeholder="Max budget" value={filters.budget_max} onChange={(e) => setFilters({ ...filters, budget_max: e.target.value })} />
          <Button onClick={loadListings}>Apply</Button>
        </Panel>
      </PageHeader>

      {error && (
        <EmptyState
          icon={UserCircle}
          title="Profile required"
          text={error}
          action={<Link to="/profile" className="btn-primary">Complete profile</Link>}
        />
      )}

      {!error && loading && (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-[420px] animate-pulse rounded-[1.75rem] bg-slate-200" />)}
        </div>
      )}

      {!error && !loading && listings.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
        </div>
      )}

      {!error && !loading && !listings.length && (
        <EmptyState
          icon={SearchX}
          title="No listings found"
          text="Either no owner has posted a room yet, or your filters are too strict. Ask an owner to post a listing, or clear the location filter."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="secondary" onClick={async () => {
                const cleared = { location: '', budget_min: '', budget_max: '' }
                setFilters(cleared)
                setLoading(true)
                const { data } = await api.get('/api/listings/browse')
                setListings(data)
                setLoading(false)
              }}>Clear filters</Button>
              <Link to="/register" className="btn-primary"><Building2 size={16} /> Register as owner</Link>
            </div>
          }
        />
      )}
    </div>
  )
}
