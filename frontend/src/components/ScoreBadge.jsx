export default function ScoreBadge({ score, size = 'md' }) {
  const value = Math.round(score || 0)
  const tone = value >= 80 ? 'text-emerald-700' : value >= 60 ? 'text-amber-700' : 'text-rose-700'

  const sizes = { sm: 'h-12 w-12 text-sm', md: 'h-16 w-16 text-base', lg: 'h-20 w-20 text-lg' }

  return (
    <div className="relative">
      <div
        className={`flex ${sizes[size]} items-center justify-center rounded-full ring-4 ring-white/80`}
        style={{ background: `conic-gradient(#4f46e5 ${value}%, #e2e8f0 0)` }}
      >
        <div className={`flex h-[78%] w-[78%] items-center justify-center rounded-full bg-white font-extrabold ${tone}`}>
          {value}
        </div>
      </div>
      <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-bold uppercase tracking-wide text-muted">
        Match
      </span>
    </div>
  )
}
