import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../lib/api'
import ScoreBadge from '../components/ScoreBadge'
import { EmptyState, PageHeader, Panel } from '../components/ui'

export default function InterestsPage() {
  const [interests, setInterests] = useState([])

  useEffect(() => { api.get('/api/interests/mine').then(({ data }) => setInterests(data)) }, [])

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <PageHeader eyebrow="Tenant activity" title="My interest requests" subtitle="Track pending, accepted, and declined requests." />
      <div className="space-y-4">
        {interests.map((item) => (
          <Panel key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-xl font-bold text-ink">{item.listing_title}</h3>
              <p className="mt-1 capitalize text-muted">Status: {item.status}</p>
            </div>
            <div className="flex items-center gap-4">
              {item.compatibility_score != null && <ScoreBadge score={item.compatibility_score} size="sm" />}
              {item.status === 'accepted' && <Link to="/chat" className="btn-primary !py-2 !text-sm">Open chat</Link>}
            </div>
          </Panel>
        ))}
        {!interests.length && <EmptyState title="No requests yet" text="Browse listings and express interest to start connecting with owners." action={<Link to="/browse" className="btn-primary">Browse listings</Link>} />}
      </div>
    </div>
  )
}
