import useLive from '../useLive'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Checklist from '../components/Checklist'
import Workspace from '../components/Workspace'
import { useProjects } from '../context/ProjectContext'

const welcome = {
  Client: 'Hi! Tell me what you need built, in your own words, and I will help turn it into a clear brief.',
  Developer: 'Hello! Describe the project and I will help pin down the scope, features and technical needs.',
  'Startup Owner': 'Welcome! Share your idea and goals, and we will shape it into an MVP brief.',
}
const prompts = ['I want a modern college website with student and faculty details', 'I need an online shop for my bakery, quickly']
const time = (c) => c ? new Date(c.replace(' ', 'T') + 'Z').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
const small = 'rounded-lg border border-slate-300 px-3 py-1 text-sm'

function ChatBox({ project }) {
  const [messages, setMessages] = useState([])
  const [role, setRole] = useState(project.perspective || 'Client')
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [error, setError] = useState('')
  const [edit, setEdit] = useState(null)
  const { updateProject } = useProjects()

  const request = async (path = '', options) => {
    const res = await fetch('/api/chat/' + project.id + path, options)
    if (!res.ok) throw new Error()
    return res.json()
  }
  const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const changed = () => window.dispatchEvent(new Event('brief-changed'))
  useEffect(() => { request().then(setMessages).catch(() => setError('Could not reach the backend.')) }, [])
  useLive(() => (typing || edit ? null : request().then(setMessages)))

  const send = async (override) => {
    const message = typeof override === 'string' ? override : text
    if (!message.trim() || typing) return
    setTyping(true)
    setError('')
    try {
      setMessages(await request('', json('POST', { text: message, role })))
      setText('')
      changed()
    } catch { setError('No reply. Check the backend window.') }
    setTyping(false)
  }
  const saveEdit = async () => {
    try { setMessages(await request('/' + edit.id, json('PUT', { text: edit.text }))); setEdit(null); changed() }
    catch { setError('Could not edit the message.') }
  }
  const clear = async () => {
    if (!window.confirm('Clear this conversation?')) return
    try { setMessages(await request('', { method: 'DELETE' })); changed() }
    catch { setError('Could not clear the conversation.') }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">AI Chat: {project.name}</h1>
        <div className="flex gap-2">
          <button className={small} onClick={clear}>Clear conversation</button>
          <Link to="/projects" className={small}>New Project</Link>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {['Client', 'Developer', 'Startup Owner'].map((r) => (
          <button key={r} onClick={() => { setRole(r); updateProject(project.id, { perspective: r }) }}
            className={`rounded-full px-4 py-1.5 text-sm ${r === role ? 'bg-teal-600 text-white' : 'bg-white border border-slate-300'}`}>{r} Perspective</button>
        ))}
      </div>
      <div className="min-h-64 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <p className="w-fit max-w-[85%] rounded-2xl bg-slate-100 px-4 py-2">{welcome[role]}</p>
        {messages.map((m) => (
          <div key={m.id} className={m.sender === 'user' ? 'ml-auto w-fit max-w-[85%]' : 'w-fit max-w-[85%]'}>
            {edit?.id === m.id ? (
              <div className="flex gap-2">
                <input className="rounded-xl border border-slate-300 px-3 py-1" value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} />
                <button className={small} onClick={saveEdit}>Save</button>
                <button className={small} onClick={() => setEdit(null)}>Cancel</button>
              </div>
            ) : (
              <p className={`whitespace-pre-wrap rounded-2xl px-4 py-2 ${m.sender === 'user' ? 'bg-teal-600 text-white' : 'bg-slate-100'}`}>{m.text}</p>
            )}
            <p className={`mt-1 text-xs text-slate-400 ${m.sender === 'user' ? 'text-right' : ''}`}>
              {time(m.created)}
              {m.sender === 'user' && !edit && <button className="ml-2 underline" onClick={() => setEdit({ id: m.id, text: m.text })}>Edit</button>}
            </p>
          </div>
        ))}
        {typing && <p className="animate-pulse text-slate-400">AI is typing...</p>}
      </div>
      {!messages.length && (
        <div className="flex flex-wrap gap-2">
          {prompts.map((p) => <button key={p} className={small} onClick={() => send(p)}>{p}</button>)}
        </div>
      )}
      {error && <p className="text-red-600">{error}</p>}
      <div className="flex gap-2">
        <input className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2" placeholder="Type your message"
          value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button className="rounded-xl bg-teal-600 px-4 text-white" onClick={send}>Send</button>
      </div>
    </div>
  )
}

export default function Chat() {
  const { active } = useProjects()
  if (!active) return <p>Select or create a project on the Projects page first.</p>
  return <Workspace key={active.id} project={active}><ChatBox project={active} /><Checklist project={active} /></Workspace>
}




