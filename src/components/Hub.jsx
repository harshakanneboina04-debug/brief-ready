import useLive from '../useLive'
import { useEffect, useRef, useState } from 'react'

export const card = 'space-y-2 rounded-2xl border border-slate-200 bg-white p-4'
export const input = 'min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-1'
export const btn = 'rounded-lg bg-teal-600 px-3 py-1 text-sm text-white'
export const link = 'text-sm text-teal-600'
export const del = 'text-sm text-red-600'
export const uid = () => Date.now() + Math.random()
export const sure = () => window.confirm('Delete this?')
export const ask = (label, old = '') => window.prompt(label, old)?.trim()

export function useHub(project) {
  const key = 'shared-' + project.id
  const [data, setData] = useState({ members: [], comments: [], files: [], feed: [], notes: [], bugs: [], refs: [], steps: {}, tech: null, seen: 0 })
  const latest = useRef(data)
  const loaded = useRef(false)
  const queue = useRef(Promise.resolve())
  const writes = useRef(0)
  const pending = useRef(0)
  const url = '/api/shared/' + project.id + '/state/hub'
  const [tasks, setTasks] = useState([])
  const [items, setItems] = useState([])
  const [reqs, setReqs] = useState([])
  const [note, setNote] = useState('')
  useEffect(() => {
    fetch(url, { cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then(({ value }) => {
        if (value) { latest.current = { ...latest.current, ...JSON.parse(value) }; setData(latest.current) }
        loaded.current = true
      })
      .catch(() => setNote('Could not load the workspace. Refresh the page.'))
  }, [])
  const save = (change, action) => {
    if (!loaded.current) return setNote('Workspace not loaded yet. Try again.')
    const old = latest.current
    const feed = action ? [{ id: uid(), at: Date.now(), text: action, time: new Date().toLocaleString() }, ...old.feed].slice(0, 30) : old.feed
    const next = { ...old, ...change, feed }
    latest.current = next
    setData(next)
    setNote('')
    writes.current += 1
    pending.current += 1
    queue.current = queue.current
      .then(() => fetch(url, { method: 'PUT', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(next) }))
      .then((r) => { if (!r.ok) setNote('Could not save. If you added a large file, delete it.') })
      .catch(() => setNote('Could not save.'))
      .finally(() => { pending.current -= 1 })
  }
  const change = async (path = '', method = 'GET', body, action) => {
    try {
      const res = await fetch(`/api/tasks/${project.id}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
      if (!res.ok) throw new Error()
      setTasks(await res.json())
      if (action) save({}, action)
    } catch { setNote('Task request failed.') }
  }
  useEffect(() => {
    change()
    const get = (name, set) => fetch(`/api/${name}/${project.id}`).then((r) => r.json()).then((list) => Array.isArray(list) && set(list)).catch(() => {})
    get('deliverables', setItems)
    get('requirements', setReqs)
  }, [])
  useLive(async () => {
    const read = async (path) => {
      const res = await fetch(path, { cache: 'no-store' })
      if (!res.ok) throw new Error()
      return res.json()
    }
    for (const [name, set] of [['tasks', setTasks], ['deliverables', setItems], ['requirements', setReqs]]) {
      const list = await read('/api/' + name + '/' + project.id)
      if (Array.isArray(list)) set(list)
    }
    if (!loaded.current || pending.current) return
    const seen = writes.current
    const { value } = await read(url)
    if (!value || seen !== writes.current) return
    const next = { ...latest.current, ...JSON.parse(value) }
    if (JSON.stringify(next) !== JSON.stringify(latest.current)) {
      latest.current = next
      setData(next)
    }
  })
  const all = [...tasks.map((t) => t.status === 'Done'), ...items.map((i) => !!i.done)]
  const done = all.filter(Boolean).length
  const percent = all.length ? Math.round((done / all.length) * 100) : 0
  return { data, save, tasks, change, reqs, note, setNote, done, total: all.length, percent }
}

export function Tabs({ tabs, tab, setTab }) {
  return <div className="flex flex-wrap gap-2">{tabs.map((t) => <button key={t} className={tab === t ? btn : input} onClick={() => setTab(t)}>{t}</button>)}</div>
}

export function AddBox({ placeholder, onAdd }) {
  const [text, setText] = useState('')
  const add = () => { if (text.trim()) { onAdd(text.trim()); setText('') } }
  return (
    <div className="flex gap-2">
      <input className={'flex-1 ' + input} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
      <button className={btn} onClick={add}>Add</button>
    </div>
  )
}

export function Select({ value, options, onChange }) {
  return <select className={input} value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o} value={o}>{o || 'Unassigned'}</option>)}</select>
}

export const people = (hub, current) => [...new Set(['', current || '', ...hub.data.members.map((m) => m.name)])]

export function Overview({ project, hub }) {
  return (
    <div className={card}>
      <h2 className="font-semibold">{project.name}</h2>
      <p className="whitespace-pre-line text-sm">{project.description}</p>
      <p>Progress: {hub.percent}% | Completed: {hub.done} | Pending: {hub.total - hub.done}</p>
      <div className="h-3 rounded-full bg-slate-200"><div className="h-3 rounded-full bg-teal-600" style={{ width: hub.percent + '%' }} /></div>
      {hub.tasks.filter((t) => t.status !== 'Done').map((t) => <p key={t.id} className="text-sm">Pending: {t.title}</p>)}
    </div>
  )
}

export function Tasks({ hub }) {
  const set = (t, field, value) => hub.change('/' + t.id, 'PUT', { [field]: value }, `Task ${t.title}: ${field} set to ${value || 'none'}`)
  return (
    <div className={card}>
      <h2 className="font-semibold">Tasks</h2>
      <AddBox placeholder="New task" onAdd={(title) => hub.change('', 'POST', { title }, 'Added task ' + title)} />
      {!hub.data.members.length && <p className="text-sm">Add members in Shared Workspace to assign work.</p>}
      {hub.tasks.map((t) => (
        <div key={t.id} className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          <span className="w-full">{t.title}</span>
          <Select value={t.assignee || ''} options={people(hub, t.assignee)} onChange={(v) => set(t, 'assignee', v)} />
          <Select value={t.priority || 'Medium'} options={['Low', 'Medium', 'High']} onChange={(v) => set(t, 'priority', v)} />
          <Select value={t.status || 'To do'} options={['To do', 'In progress', 'Done']} onChange={(v) => set(t, 'status', v)} />
          <button className={link} onClick={() => { const v = ask('Task title', t.title); if (v) set(t, 'title', v) }}>Edit</button>
          <button className={del} onClick={() => sure() && hub.change('/' + t.id, 'DELETE', undefined, 'Deleted task ' + t.title)}>Delete</button>
        </div>
      ))}
    </div>
  )
}
