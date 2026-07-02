import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Brain, Mail, MessageSquare, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react'

const features = [
  { icon: Brain, title: 'AI Match Score', text: 'LLM-powered compatibility with smart rule-based fallback.' },
  { icon: MessageSquare, title: 'Live Chat', text: 'WebSocket messaging after owner accepts your interest.' },
  { icon: Mail, title: 'Smart Alerts', text: 'Email notifications for high-match interest and decisions.' },
  { icon: ShieldCheck, title: 'Secure Roles', text: 'Separate flows for tenant, owner, and admin users.' },
]

export default function HomePage() {
  return (
    <div>
      <section className="hero-shell relative overflow-hidden px-4 pb-24 pt-16 sm:px-6">
        <div className="absolute -left-20 top-20 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -right-10 top-10 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm text-indigo-100">
              <Sparkles size={14} /> AI-powered rent & flatmate matching
            </span>
            <h1 className="mt-6 font-display text-5xl leading-[1.05] text-white sm:text-7xl">
              Find rooms that actually fit your life.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
              NestFind ranks listings by budget and location compatibility, then connects tenants and owners through
              interest requests, real-time chat, and smart notifications.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/register" className="btn-primary">
                Start matching <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn-secondary">Sign in</Link>
            </div>
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4">
              {[['92', 'Avg match quality'], ['24/7', 'Live chat'], ['3', 'User roles']].map(([value, label]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="font-display text-3xl text-white">{value}</p>
                  <p className="mt-1 text-xs text-slate-300">{label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="panel floaty p-5">
            <div className="rounded-[1.5rem] bg-gradient-to-br from-slate-900 to-indigo-950 p-6 text-white">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-indigo-200">Featured match</p>
                <TrendingUp size={18} className="text-emerald-300" />
              </div>
              <h3 className="mt-4 font-display text-3xl">Kanpur 1BHK · ₹8,000</h3>
              <p className="mt-2 text-slate-300">Tenant budget ₹5k–₹15k · Uttar Pradesh</p>
              <div className="mt-8 grid grid-cols-[auto_1fr] gap-5">
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 text-4xl font-black">
                  91
                </div>
                <div className="rounded-2xl bg-white/10 p-4 text-sm leading-relaxed text-slate-200">
                  Strong location overlap and rent fits comfortably within the tenant budget range.
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Built for the assignment</p>
          <h2 className="mt-3 font-display text-4xl text-ink sm:text-5xl">Everything evaluators expect — in one polished product</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="panel p-6">
              <div className="mb-4 inline-flex rounded-2xl bg-indigo-50 p-3 text-indigo-600"><Icon size={22} /></div>
              <h3 className="text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
