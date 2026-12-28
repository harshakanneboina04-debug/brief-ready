import useLive from '../useLive'
import { useEffect, useState } from 'react'
import { useProjects } from '../context/ProjectContext'

const stageOptions = ['Planning', 'UI Design', 'Development', 'Testing', 'Completed']
const input = 'rounded-xl border border-slate-300 bg-white px-3 py-2'

function Bar({ label, done, total }) {
  const percent = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-2 flex justify-between">
        <h2 className="font-semibold">{label}</h2>
        <span className="text-sm text-slate-500">{done} of {total} ({percent}%)</span>
      </div>
      <div className="h-3 rounded-full bg-slate-200">
        <div className="h-3 rounded-full bg-teal-600" style={{ width: percent + '%' }} />
      </div>
    </div>
  )
}

function Tracker({ project }) {
  const [data, setData] = useState(null)
  const [log, setLog] = useState([])
  const [stage, setStage] = useState(stageOptions[0])
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const get = async (path) => {
    const res = await fetch(path)
    if (!res.ok) throw new Error()
    return res.json()
  }
  useEffect(() => {
    Promise.all(['requirements', 'deliverables', 'tasks'].map((n) => get(`/api/${n}/${project.id}`)))
      .then(setData)
      .catch(() => setError('Request failed. Is the backend running?'))
    get(`/api/tasks/${project.id}/stage`).then(setLog).catch(() => {})
  }, [])
  useLive(async () => {
    setData(await Promise.all(['requirements', 'deliverables', 'tasks'].map((n) => get(`/api/${n}/${project.id}`))))
    setLog(await get(`/api/tasks/${project.id}/stage`))
  })

  const update = async () => {
    try {
      const res = await fetch(`/api/tasks/${project.id}/stage`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage, note }),
      })
      if (!res.ok) throw new Error()
      setLog(await res.json())
      setNote('')
      setError('')
    } catch { setError('Could not save the stage update.') }
  }

  if (error && !data) return <p className="text-red-600">{error}</p>
  if (!data) return <p>Loading...</p>

  const [requirements, deliverables, tasks] = data
  const stages = [
    ['Requirements confirmed', requirements.filter((r) => r.status === 'Confirmed').length, requirements.length],
    ['Deliverables completed', deliverables.filter((d) => d.done).length, deliverables.length],
    ['Tasks completed', tasks.filter((t) => t.status === 'Done').length, tasks.length],
  ]
  const overall = Math.round(stages.reduce((sum, [, done, total]) => sum + (total ? done / total : 0), 0) / 3 * 100)
  const pending = tasks.filter((t) => t.status !== 'Done')
  const current = log[0]?.stage ?? pending[0]?.phase ?? 'Not started'

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Project Tracking: {project.name}</h1>
      <p className="text-4xl font-bold text-teal-600">{overall}% overall</p>
      {error && <p className="text-red-600">{error}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Current stage', current], ['Total tasks', tasks.length], ['Completed', tasks.length - pending.length], ['Pending', pending.length]].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      {stages.map(([label, done, total]) => <Bar key={label} label={label} done={done} total={total} />)}
      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="font-semibold">Update project stage</h2>
        <div className="flex flex-wrap gap-2">
          <select className={input} value={stage} onChange={(e) => setStage(e.target.value)}>
            {stageOptions.map((s) => <option key={s}>{s}</option>)}
          </select>
          <input className={'min-w-48 flex-1 ' + input} placeholder="Note (optional)" value={note}
            onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && update()} />
          <button className="rounded-xl bg-teal-600 px-4 text-white" onClick={update}>Update stage</button>
        </div>
        {log.map((u) => (
          <p key={u.id} className="text-sm text-slate-600">
            <span className="text-slate-400">{u.created} </span>
            <span className="font-medium">{u.stage}</span>{u.note && ': ' + u.note}
          </p>
        ))}
        {!log.length && <p className="text-sm text-slate-400">No stage updates yet.</p>}
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="font-semibold">Pending tasks</h2>
        {pending.map((t) => <p key={t.id} className="mt-2 text-sm">{t.title} ({t.status})</p>)}
        {!pending.length && <p className="mt-2 text-sm text-slate-400">No pending tasks.</p>}
      </div>
    </div>
  )
}

export default function Tracking() {
  const { active } = useProjects()
  if (!active) return <p>Select or create a project on the Projects page first.</p>
  return <Tracker key={active.id} project={active} />
}

