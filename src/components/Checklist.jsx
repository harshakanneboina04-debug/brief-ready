import useLive from '../useLive'
import { useEffect, useState } from 'react'

const box = 'rounded-xl border border-slate-300 bg-white px-3 py-1'
const btn = 'rounded-lg bg-teal-600 px-3 py-1 text-sm text-white'

export default function Checklist({ project }) {
  const [items, setItems] = useState([])
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')

  const call = async (path = '', method = 'GET', body) => {
    try {
      const res = await fetch(`/api/deliverables/${project.id}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
      if (!res.ok) throw new Error()
      setItems(await res.json())
      setNote('')
      if (method !== 'GET') window.dispatchEvent(new Event('brief-changed'))
      return true
    } catch { setNote('Request failed. Try again.'); return false }
  }
  useEffect(() => { call() }, [])
  useLive(() => (note === 'Generating...' ? null : call()))

  const add = async () => { if (title.trim() && await call('', 'POST', { title })) setTitle('') }
  const done = items.filter((i) => i.done).length
  const percent = items.length ? Math.round((done / items.length) * 100) : 0

  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex justify-between">
        <h2 className="font-semibold">Deliverables checklist</h2>
        <button className={btn} onClick={async () => { setNote('Generating...'); await call('/ai', 'POST') }}>Generate with AI</button>
      </div>
      <p className="text-sm">Total: {items.length} | Completed: {done} | Pending: {items.length - done} | {percent}%</p>
      <div className="h-2 rounded-full bg-slate-200"><div className="h-2 rounded-full bg-teal-600" style={{ width: percent + '%' }} /></div>
      {note && <p className="text-sm text-amber-600">{note}</p>}
      {items.map((i) => (
        <div key={i.id} className="flex items-center gap-2">
          <input type="checkbox" checked={!!i.done} onChange={(e) => call('/' + i.id, 'PUT', { done: e.target.checked ? 1 : 0 })} />
          <input key={i.title} className={'min-w-0 flex-1 ' + box} defaultValue={i.title} onBlur={(e) => e.target.value !== i.title && call('/' + i.id, 'PUT', { title: e.target.value })} />
          {i.suggested
            ? <button className="text-sm text-amber-600" onClick={() => call('/' + i.id, 'PUT', { suggested: 0 })}>Suggested: confirm</button>
            : <span className="text-sm text-green-600">Confirmed</span>}
          <button className="text-sm text-red-600" onClick={() => call('/' + i.id, 'DELETE')}>Delete</button>
        </div>
      ))}
      <div className="flex gap-2">
        <input className={'min-w-0 flex-1 ' + box} placeholder="New deliverable" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className={btn} onClick={add}>Add</button>
      </div>
    </div>
  )
}
