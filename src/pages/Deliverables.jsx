import useLive from '../useLive'
import { useEffect, useState } from 'react'
import { useProjects } from '../context/ProjectContext'

function Checklist({ project }) {
  const [items, setItems] = useState([])
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')

  const request = async (path = '', method = 'GET', body) => {
    try {
      const res = await fetch(`/api/deliverables/${project.id}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      setItems(await res.json())
      setError('')
      return true
    } catch { setError('Request failed. Is the backend running?'); return false }
  }
  useEffect(() => { request() }, [])
  useLive(() => request())

  const add = async () => {
    if (title.trim() && await request('', 'POST', { title })) setTitle('')
  }
  const percent = items.length ? Math.round((items.filter((i) => i.done).length / items.length) * 100) : 0

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Deliverables: {project.name}</h1>
      {error && <p className="text-red-600">{error}</p>}
      <div className="h-3 rounded-full bg-slate-200">
        <div className="h-3 rounded-full bg-teal-600" style={{ width: percent + '%' }} />
      </div>
      <p className="text-sm text-slate-500">Total: {items.length} | Completed: {items.filter((i) => i.done).length} | Pending: {items.filter((i) => !i.done).length} | {percent}% complete</p>
      <button className="rounded-xl border border-teal-600 px-4 py-2 text-teal-600" onClick={() => request('/generate', 'POST')}>Generate suggestions</button>
      <div className="flex gap-2">
        <input className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2" placeholder="New deliverable"
          value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="rounded-xl bg-teal-600 px-4 text-white" onClick={add}>Add</button>
      </div>
      {items.map((i) => (
        <div key={i.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
          <input type="checkbox" checked={!!i.done} onChange={(e) => request('/' + i.id, 'PUT', { done: e.target.checked })} />
          <input className={`flex-1 ${i.done ? 'text-slate-400 line-through' : ''}`} key={i.title} defaultValue={i.title}
            onBlur={(e) => e.target.value !== i.title && request('/' + i.id, 'PUT', { title: e.target.value })} />
          {i.suggested ? <button className="text-sm text-amber-600" onClick={() => request('/' + i.id, 'PUT', { suggested: 0 })}>Suggested: confirm</button> : <span className="text-sm text-green-600">Confirmed</span>} <button className="text-sm text-red-600" onClick={() => request('/' + i.id, 'DELETE')}>Delete</button>
        </div>
      ))}
    </div>
  )
}

export default function Deliverables() {
  const { active } = useProjects()
  if (!active) return <p>Select or create a project on the Projects page first.</p>
  return <Checklist key={active.id} project={active} />
}



