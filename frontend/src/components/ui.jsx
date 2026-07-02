export function PageHeader({ eyebrow, title, subtitle, children }) {
  return (
    <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>}
        <h1 className="mt-2 font-display text-4xl font-bold text-ink sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 text-lg text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

export function Panel({ children, className = '' }) {
  return <div className={`panel ${className}`}>{children}</div>
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
  }
  return (
    <button className={`${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  )
}

export function Input({ className = '', ...props }) {
  return <input className={`field ${className}`} {...props} />
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={`field min-h-28 ${className}`} {...props} />
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="panel flex flex-col items-center px-8 py-16 text-center">
      {Icon && (
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 text-accent">
          <Icon size={28} />
        </div>
      )}
      <h3 className="font-display text-2xl font-bold text-ink">{title}</h3>
      <p className="mt-3 max-w-md text-muted">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function StatPill({ label, value, tone = 'default' }) {
  const tones = {
    default: 'bg-white text-ink border-line',
    accent: 'bg-accent/10 text-accent border-accent/20',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  }
  return (
    <div className={`rounded-2xl border px-4 py-3 ${tones[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  )
}
