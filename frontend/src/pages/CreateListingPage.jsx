import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { getApiError } from '../lib/api'
import { Button, Input, PageHeader, Panel, Textarea } from '../components/ui'

export default function CreateListingPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    location: '',
    rent: '',
    available_from: '',
    room_type: '1BHK',
    furnishing: 'Semi-furnished',
    description: '',
    photos: [],
  })
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = {
        title: form.title.trim(),
        location: form.location.trim(),
        room_type: form.room_type.trim(),
        furnishing: form.furnishing.trim(),
        description: form.description.trim(),
        rent: Number(form.rent),
        available_from: form.available_from || null,
        photos: ['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80'],
      }

      const { data } = await api.post('/api/listings', payload)

      if (file) {
        try {
          const fd = new FormData()
          fd.append('file', file)
          await api.post(`/api/listings/${data.id}/photos`, fd)
        } catch {
          // Listing is created even if optional photo upload fails.
        }
      }

      navigate('/owner')
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <PageHeader eyebrow="Owner listing" title="Post a new room" subtitle="Fill title and location at the top — both are required." />
      <Panel className="p-8">
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <Input name="title" required placeholder="Listing title e.g. Cozy 1BHK in Kanpur" value={form.title} onChange={handleChange} className="sm:col-span-2" />
          <Input name="location" required placeholder="Location e.g. Kanpur, Uttar Pradesh" value={form.location} onChange={handleChange} className="sm:col-span-2" />
          <Input name="rent" type="number" required min="1" placeholder="Monthly rent" value={form.rent} onChange={handleChange} />
          <Input name="available_from" type="date" value={form.available_from} onChange={handleChange} />
          <Input name="room_type" required placeholder="Room type" value={form.room_type} onChange={handleChange} />
          <Input name="furnishing" required placeholder="Furnishing" value={form.furnishing} onChange={handleChange} />
          <Textarea name="description" placeholder="Description" value={form.description} onChange={handleChange} className="sm:col-span-2" />
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="sm:col-span-2 text-sm text-muted" />
          {error && <p className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-700 sm:col-span-2">{error}</p>}
          <Button disabled={loading} className="sm:col-span-2">
            {loading ? 'Publishing listing...' : 'Publish listing'}
          </Button>
        </form>
      </Panel>
    </div>
  )
}
