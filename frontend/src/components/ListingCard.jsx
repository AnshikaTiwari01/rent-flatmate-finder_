import { Link } from 'react-router-dom'
import { ArrowUpRight, MapPin, Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import ScoreBadge from './ScoreBadge'
import { photoUrl } from '../lib/api'

export default function ListingCard({ listing, showScore = true, action }) {
  return (
    <motion.article layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="listing-card group">
      <div className="relative h-56 overflow-hidden">
        <img src={photoUrl(listing.photos?.[0])} alt={listing.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        {showScore && listing.compatibility_score != null && (
          <div className="absolute right-4 top-4 rounded-2xl bg-white/95 p-2 shadow-lg">
            <ScoreBadge score={listing.compatibility_score} size="sm" />
          </div>
        )}
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-200">Monthly rent</p>
            <p className="font-display text-3xl text-white">₹{listing.rent.toLocaleString()}</p>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{listing.room_type}</span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div>
          <h3 className="font-display text-2xl text-ink">{listing.title}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <MapPin size={14} /> {listing.location}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{listing.furnishing}</span>
          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700 capitalize">{listing.status}</span>
        </div>

        {listing.compatibility_explanation && (
          <div className="rounded-2xl bg-[#f8fafc] p-4 text-sm leading-relaxed text-slate-700">
            <p className="mb-2 flex items-center gap-2 font-semibold text-indigo-700">
              <Sparkles size={15} /> AI match insight
            </p>
            {listing.compatibility_explanation}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <Link to={`/listings/${listing.id}`} className="inline-flex items-center gap-1 text-sm font-bold text-indigo-600 hover:text-indigo-800">
            View details <ArrowUpRight size={16} />
          </Link>
          {action}
        </div>
      </div>
    </motion.article>
  )
}
