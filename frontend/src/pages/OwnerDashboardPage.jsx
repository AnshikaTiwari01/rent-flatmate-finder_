import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../lib/api'
import ListingCard from '../components/ListingCard'
import ScoreBadge from '../components/ScoreBadge'
import { Button, PageHeader, Panel } from '../components/ui'

export default function OwnerDashboardPage() {
  const [listings, setListings] = useState([])
  const [interests, setInterests] = useState([])

  const load = async () => {
    const [listingsRes, interestsRes] = await Promise.all([api.get('/api/listings/mine'), api.get('/api/interests/incoming')])
    setListings(listingsRes.data)
    setInterests(interestsRes.data)
  }

  useEffect(() => { load() }, [])

  const markFilled = async (id) => { await api.patch(`/api/listings/${id}`, { status: 'filled' }); load() }
  const decide = async (id, decision) => { await api.patch(`/api/interests/${id}/decision`, { decision }); load() }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Owner workspace" title="Manage listings & requests" subtitle="Post rooms, review tenant interest, and accept matches for chat.">
        <Link to="/owner/listings/new" className="btn-primary">+ New listing</Link>
      </PageHeader>

      <section className="mb-12">
        <h2 className="mb-4 font-display text-3xl text-ink">Your listings</h2>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} showScore={false}
              action={listing.status === 'active'
                ? <Button variant="secondary" className="!rounded-full !py-2 !text-xs" onClick={() => markFilled(listing.id)}>Mark filled</Button>
                : <span className="text-xs font-bold uppercase text-muted">Filled</span>} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-display text-3xl text-ink">Incoming interest</h2>
        <div className="space-y-4">
          {interests.map((item) => (
            <Panel key={item.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="text-lg font-bold text-ink">{item.tenant_name}</h3>
                <p className="text-muted">Interested in: {item.listing_title}</p>
                <p className="mt-1 capitalize text-sm text-muted">Status: {item.status}</p>
              </div>
              <div className="flex items-center gap-3">
                {item.compatibility_score != null && <ScoreBadge score={item.compatibility_score} size="sm" />}
                {item.status === 'pending' && (
                  <>
                    <Button className="!bg-emerald-600 !shadow-none" onClick={() => decide(item.id, 'accepted')}>Accept</Button>
                    <Button variant="danger" onClick={() => decide(item.id, 'declined')}>Decline</Button>
                  </>
                )}
              </div>
            </Panel>
          ))}
        </div>
      </section>
    </div>
  )
}
