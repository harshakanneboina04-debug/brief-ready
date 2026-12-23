import { useEffect, useState } from 'react'
import { useProjects } from '../context/ProjectContext'

const input = 'rounded-xl border border-slate-300 bg-white px-3 py-2'
const stages = ['1. Planning', '2. UI Design', '3. Development', '4. Testing']

function Workspace({ project }) {
  const [tasks, setTasks] = useState([])
  const [tech, setTech] = useState([])
  const [title, setTitle] = useState('')
  const [phase, setPhase] = useState(stages[2])
  const [error, setError] = useState('')

  const call = async (path = '', method = 'GET', body) => {
    try {
      const res = await fetch(`/api/tasks/${project.id}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      setError('')
      return await res.json()
    } catch { setError('Request failed. Is the backend running?'); return null }
  }
  const task = async (path, method, body) => {
    const data = await call(path, method, body)
    if (data) setTasks(data)
    return !!data
  }
  const tools = async (path, method, body) => {
    const data = await call('/tech' + path, method, body)
    if (data) setTech(data)
  }
  useEffect(() => { task(); tools('') }, [])

  const add = async () => {
    if (title.trim() && await task('', 'POST', { title, phase })) setTitle('')
  }
  const groups = [...new Set([...stages, ...tasks.map((t) => t.phase)])].filter((p) => stages.includes(p) || tasks.some((t) => t.phase === p))
  const categories = [...new Set(tech.map((t) => t.category))]

  return (
    <div className="dev-grid max-w-5xl space-y-4">
      <h1 className="text-2xl font-bold">Developer Workspace: {project.name}</h1>
      {error && <p className="text-red-600">{error}</p>}
      <button className="rounded-xl border border-teal-600 px-4 py-2 text-teal-600" onClick={() => task('/generate', 'POST')}>Generate roadmap</button>
      <div className="flex flex-wrap gap-2">
        <input className={`min-w-48 flex-1 ${input}`} placeholder="New task" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <select className={input} value={phase} onChange={(e) => setPhase(e.target.value)}>
          {stages.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="rounded-xl bg-teal-600 px-4 text-white" onClick={add}>Add</button>
      </div>
      {groups.map((g) => (
        <details key={g} open className="rounded-2xl border border-slate-200 bg-white p-4">
          <summary className="font-semibold">{g} ({tasks.filter((t) => t.phase === g).length})</summary>
          {tasks.filter((t) => t.phase === g).map((t) => (
            <div key={t.id} className="mt-3 flex flex-wrap items-center gap-2">
              <input className={`min-w-48 flex-1 ${input}`} defaultValue={t.title} onBlur={(e) => e.target.value.trim() && task('/' + t.id, 'PUT', { title: e.target.value })} />
              <input className={`w-32 ${input}`} placeholder="Assignee" defaultValue={t.assignee} onBlur={(e) => task('/' + t.id, 'PUT', { assignee: e.target.value })} />
              <select className={input} value={t.priority ?? 'Medium'} onChange={(e) => task('/' + t.id, 'PUT', { priority: e.target.value })}>
                <option>Low</option><option>Medium</option><option>High</option>
              </select>
              <select className={input} value={t.status} onChange={(e) => task('/' + t.id, 'PUT', { status: e.target.value })}>
                <option>To do</option><option>In progress</option><option>Done</option>
              </select>
              <button className="text-sm text-red-600" onClick={() => task('/' + t.id, 'DELETE')}>Delete</button>
            </div>
          ))}
        </details>
      ))}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Technical suggestions</h2>
          <button className="rounded-lg border border-teal-600 px-3 py-1 text-sm text-teal-600" onClick={() => tools('/generate', 'POST')}>Generate suggestions</button>
        </div>
        {!tech.length && <p className="mt-2 text-sm text-slate-400">Click Generate suggestions for stack recommendations.</p>}
        {categories.map((c) => (
          <div key={c} className="mt-3">
            <p className="text-sm font-medium text-slate-500">{c}</p>
            {tech.filter((t) => t.category === c).map((t) => (
              <label key={t.id} className="mt-1 flex items-center gap-2">
                <input type="checkbox" checked={!!t.approved} onChange={(e) => tools('/' + t.id, 'PUT', { approved: e.target.checked })} />
                <span>{t.name}</span>
                <span className={t.approved ? 'text-sm text-green-600' : 'text-sm text-amber-600'}>{t.approved ? 'Approved' : 'Suggested'}</span>
              </label>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Developer() {
  const { active } = useProjects()
  if (!active) return <p>Select or create a project on the Projects page first.</p>
  return <Workspace key={active.id} project={active} />
}


