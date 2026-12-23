import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useProjects } from '../context/ProjectContext'

const card = 'rounded-2xl border border-slate-200 bg-white p-4'
const get = (path) => fetch('/api/' + path).then((r) => (r.ok ? r.json() : [])).catch(() => [])

export default function Dashboard() {
  const { projects, active, setActiveId, refresh, error } = useProjects()
  const navigate = useNavigate()
  const [pending, setPending] = useState([])
  const [bars, setBars] = useState([])
  const [bell, setBell] = useState(false)
  const [user, setUser] = useState(() => localStorage.getItem('userName') || 'Guest')

  useEffect(() => { refresh() }, [])
  useEffect(() => {
    Promise.all(projects.map((p) => get('tasks/' + p.id).then((t) => t.filter((x) => x.status !== 'Done').map((x) => ({ ...x, project: p.name })))))
      .then((list) => setPending(list.flat()))
  }, [projects])
  useEffect(() => {
    if (!active) return setBars([])
    Promise.all(['requirements', 'deliverables', 'tasks'].map((n) => get(n + '/' + active.id))).then(([r, d, t]) => setBars([
      ['Requirements', r.filter((x) => x.status === 'Confirmed').length, r.length],
      ['Deliverables', d.filter((x) => x.done).length, d.length],
      ['Tasks', t.filter((x) => x.status === 'Done').length, t.length],
    ]))
  }, [active?.id, projects])

  const rename = () => {
    const name = window.prompt('Your name', user)?.trim()
    if (name) { localStorage.setItem('userName', name); setUser(name) }
  }
  const go = (p, path) => { setActiveId(p.id); navigate(path) }
  const stats = [
    ['Total projects', projects.length], ['Completed', projects.filter((p) => p.status === 'Completed').length],
    ['Ongoing', projects.filter((p) => p.status !== 'Completed').length], ['Pending tasks', pending.length],
  ]

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Welcome, {user}</h1>
          <p className="text-slate-500">{active ? 'Active project: ' + active.name : 'Create your first project to begin.'}</p>
        </div>
        <div className="flex gap-2">
          <button className={card} aria-label="Notifications" onClick={() => setBell(!bell)}><span className="flex gap-1"><Bell size={18} />{pending.length}</span></button>
          <button className={card} onClick={rename}>{user[0].toUpperCase()} - Profile</button>
        </div>
      </div>
      {error && <p className="text-red-600">{error}</p>}
      {bell && <div className={card}>{pending.slice(0, 8).map((t) => <p key={t.id} className="text-sm">{t.project}: {t.title}</p>)}{!pending.length && <p>No pending tasks.</p>}</div>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value]) => <div key={label} className={card}><p className="text-sm text-slate-500">{label}</p><p className="text-3xl font-bold">{value}</p></div>)}
      </div>
      <div className={card + ' space-y-3'}>
        <h2>Project progress</h2>
        {bars.map(([label, done, total]) => {
          const percent = total ? Math.round((done / total) * 100) : 0
          return (
            <div key={label}>
              <p className="text-sm">{label}: {done} of {total} ({percent}%)</p>
              <div className="h-2 rounded-full bg-slate-200"><div className="h-2 rounded-full bg-teal-600" style={{ width: percent + '%' }} /></div>
            </div>
          )
        })}
      </div>
      <div className={card + ' space-y-3'}>
        <h2>Recent projects</h2>
        {[...projects].sort((a, b) => String(b.modified_on).localeCompare(String(a.modified_on))).slice(0, 5).map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3">
            <div className="flex-1"><p>{p.name}</p><p className="text-xs text-slate-500">{p.status} | Updated {p.modified_on?.slice(0, 10)}</p></div>
            <button className="rounded-lg bg-teal-600 px-3 py-1 text-sm" onClick={() => go(p, '/chat')}>Chat</button>
            <button className="rounded-lg border border-slate-300 px-3 py-1 text-sm" onClick={() => go(p, '/brief')}>Brief</button>
          </div>
        ))}
      </div>
    </div>
  )
}
