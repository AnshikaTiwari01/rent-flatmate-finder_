import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { photoUrl } from '../lib/api'
import ScoreBadge from '../components/ScoreBadge'
import { Button, PageHeader, Panel } from '../components/ui'

export default function ListingDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [listing, setListing] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/api/listings/${id}`).then(({ data }) => setListing(data)).finally(() => setLoading(false))
  }, [id])

  const expressInterest = async () => {
    try {
      await api.post('/api/interests', { listing_id: Number(id) })
      setMessage('Interest sent! The owner will review your request.')
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Could not send interest')
    }
  }

  if (loading) return <div className="p-10 text-center text-muted">Loading listing...</div>
  if (!listing) return <div className="p-10 text-center text-muted">Listing not found</div>

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <button onClick={() => navigate(-1)} className="mb-6 text-sm font-bold text-indigo-600">← Back to browse</button>
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <Panel className="overflow-hidden !p-0">
          <img src={photoUrl(listing.photos?.[0])} alt={listing.title} className="h-80 w-full object-cover" />
          <div className="p-6">
            <PageHeader title={listing.title} subtitle={listing.location} />
            <p className="text-muted">{listing.description || 'No description provided.'}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">{listing.room_type}</span>
              <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700">{listing.furnishing}</span>
            </div>
          </div>
        </Panel>
        <Panel className="p-6">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-muted">Monthly rent</p>
          <p className="mt-2 font-display text-5xl text-ink">₹{listing.rent.toLocaleString()}</p>
          {listing.compatibility_score != null && (
            <div className="mt-8 flex items-center gap-5">
              <ScoreBadge score={listing.compatibility_score} size="lg" />
              <div>
                <p className="font-bold text-ink">AI compatibility</p>
                <p className="mt-1 text-sm text-muted">{listing.compatibility_explanation}</p>
              </div>
            </div>
          )}
          <Button onClick={expressInterest} className="mt-8 w-full">Express interest</Button>
          {message && <p className="mt-4 rounded-2xl bg-slate-50 p-3 text-sm text-muted">{message}</p>}
        </Panel>
      </div>
    </div>
  )
}
