import { useEffect, useRef, useState } from 'react'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { Button, EmptyState, Input, PageHeader, Panel } from '../components/ui'

export default function ChatPage() {
  const { user } = useAuth()
  const [threads, setThreads] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const socketRef = useRef(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    api.get('/api/chat/threads').then(({ data }) => { setThreads(data); if (data.length) setActiveId(data[0].interest_id) })
  }, [])

  useEffect(() => {
    if (!activeId) return
    api.get(`/api/chat/${activeId}/messages`).then(({ data }) => setMessages(data))
    const token = localStorage.getItem('token')
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const host = import.meta.env.VITE_WS_HOST || '127.0.0.1:8080'
    const ws = new WebSocket(`${protocol}://${host}/api/chat/ws/${activeId}?token=${token}`)
    socketRef.current = ws
    ws.onmessage = (event) => { const payload = JSON.parse(event.data); if (payload.type === 'message') setMessages((prev) => [...prev, payload.data]) }
    return () => ws.close()
  }, [activeId])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!input.trim() || !activeId) return
    const content = input.trim()
    setInput('')
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ content }))
    } else {
      const { data } = await api.post(`/api/chat/${activeId}/messages`, { content })
      setMessages((prev) => [...prev, data])
    }
  }

  const activeThread = threads.find((t) => t.interest_id === activeId)

  if (!threads.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <PageHeader eyebrow="Messaging" title="Real-time chat" subtitle="Accepted interest requests unlock WebSocket chat with full message history." />
        <EmptyState title="No chats yet" text="Once an owner accepts your interest (or you accept a tenant), the conversation will appear here." />
      </div>
    )
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 lg:grid-cols-[280px_1fr]">
      <Panel className="p-4">
        <h2 className="mb-4 text-lg font-bold text-ink">Threads</h2>
        <div className="space-y-2">
          {threads.map((thread) => (
            <button key={thread.interest_id} onClick={() => setActiveId(thread.interest_id)}
              className={`w-full rounded-2xl px-4 py-3 text-left text-sm transition ${activeId === thread.interest_id ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-muted hover:bg-slate-100'}`}>
              <p className="font-semibold">{thread.listing_title}</p>
              <p className="text-xs opacity-80">{user.role === 'tenant' ? thread.owner_name : thread.tenant_name}</p>
            </button>
          ))}
        </div>
      </Panel>

      <Panel className="flex h-[70vh] flex-col !p-0">
        <div className="border-b border-line px-6 py-4">
          <h3 className="font-display text-2xl text-ink">{activeThread?.listing_title}</h3>
          <p className="text-sm text-muted">WebSocket chat with database persistence</p>
        </div>
        <div className="chat-scroll flex-1 space-y-3 overflow-y-auto px-6 py-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm ${msg.sender_id === user.user_id ? 'ml-auto bg-indigo-600 text-white' : 'bg-slate-100 text-ink'}`}>
              <p className="mb-1 text-xs font-semibold opacity-80">{msg.sender_name}</p>
              <p>{msg.content}</p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={sendMessage} className="flex gap-3 border-t border-line p-4">
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type a message..." className="flex-1" />
          <Button>Send</Button>
        </form>
      </Panel>
    </div>
  )
}
