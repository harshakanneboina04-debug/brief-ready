import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useProjects } from '../context/ProjectContext'

const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2'
const small = 'rounded-lg border border-slate-300 px-3 py-1 text-sm'
const perspectives = ['Client', 'Developer', 'Startup Owner']
const statuses = ['Not started', 'In progress', 'Completed']
const statusColor = { 'Not started': 'text-slate-500', 'In progress': 'text-amber-600', Completed: 'text-green-600' }
const when = (s) => (s ? new Date(s.replace(' ', 'T') + 'Z').toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '-')

export default function Projects() {
  const { projects, active, setActiveId, createProject, updateProject, deleteProject, refresh, error } = useProjects()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [extra, setExtra] = useState({})
  const [perspective, setPerspective] = useState('Client')
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')
  const [stage, setStage] = useState('All')
  const [sort, setSort] = useState('modified-desc')
  const [edit, setEdit] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [params] = useSearchParams()
  const nameBox = useRef(null)
  const navigate = useNavigate()

  useEffect(() => { refresh() }, [])
  useEffect(() => {
    if (params.get('new')) {
      nameBox.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      nameBox.current?.focus()
    }
  }, [params])

  const submit = async () => {
    if (busy) return
    if (!name.trim() || !description.trim()) return window.alert('Enter a project name and description.')
    setBusy(true)
    const p = await createProject({ name, description: [description, ...Object.entries(extra).filter(([, v]) => v.trim()).map(([k, v]) => k + ': ' + v)].join('\n'), perspective })
    if (p) {
      await Promise.all(
        [`deliverables/${p.id}/generate`, `tasks/${p.id}/generate`, `tasks/${p.id}/tech/generate`]
          .map((path) => fetch('/api/' + path, { method: 'POST' }).catch(() => {}))
      )
      await refresh()
      setName('')
      setDescription('')
      navigate('/chat')
    }
    setBusy(false)
  }
  const saveEdit = async () => {
    if (!edit.name.trim()) return
    if (await updateProject(edit.id, { name: edit.name, description: edit.description })) setEdit(null)
  }
  const remove = async () => {
    await deleteProject(toDelete.id)
    setToDelete(null)
  }

  const stages = [...new Set(projects.map((p) => p.stage))]
  const [key, dir] = sort.split('-')
  const field = key === 'created' ? 'created_on' : 'modified_on'
  const shown = projects
    .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
    .filter((p) => status === 'All' || p.status === status)
    .filter((p) => stage === 'All' || p.stage === stage)
    .sort((a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : a.id - b.id) * (dir === 'asc' ? 1 : -1))

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">{params.get('new') ? 'Create Project' : 'My Projects'}</h1>
      {error && <p className="text-red-600">{error}</p>}

      {params.get('new') && (<div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
        <input ref={nameBox} className={input} placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} />
        <textarea className={input} placeholder="Describe your idea" value={description} onChange={(e) => setDescription(e.target.value)} />{['Problem statement', 'Project requirements', 'Technology stack'].map((k) => <textarea key={k} className={input} placeholder={k + ' (optional)'} value={extra[k] || ''} onChange={(e) => setExtra({ ...extra, [k]: e.target.value })} />)}
        <div className="flex flex-wrap gap-2">
          {perspectives.map((r) => (
            <button key={r} onClick={() => setPerspective(r)}
              className={`rounded-full px-4 py-1.5 text-sm ${r === perspective ? 'bg-teal-600 text-white' : 'border border-slate-300 bg-white'}`}>{r} Perspective</button>
          ))}
        </div>
        <button className="rounded-xl bg-teal-600 px-4 py-2 text-white" onClick={submit}>{busy ? 'Creating...' : 'Create project'}</button>
      </div>)}

      {!params.get('new') && (<><div className="flex flex-wrap gap-2">
        <input className="min-w-40 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="rounded-xl border border-slate-300 bg-white px-3 py-2" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All statuses</option>
          {statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="rounded-xl border border-slate-300 bg-white px-3 py-2" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="All">All stages</option>
          {stages.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="rounded-xl border border-slate-300 bg-white px-3 py-2" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="modified-desc">Recently modified</option>
          <option value="modified-asc">Least recently modified</option>
          <option value="created-desc">Newest created</option>
          <option value="created-asc">Oldest created</option>
        </select>
      </div>

      {!shown.length && <p className="text-slate-400">{projects.length ? 'No projects match your search or filters.' : 'No projects yet. Use Create Project in the sidebar.'}</p>}

      {shown.map((p) => (
        <div key={p.id} className={`space-y-2 rounded-2xl border bg-white p-4 ${p.id === active?.id ? 'border-teal-500' : 'border-slate-200'}`}>
          {edit?.id === p.id ? (
            <>
              <input className={input} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
              <textarea className={input} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
              <div className="flex gap-2">
                <button className={small} onClick={saveEdit}>Save</button>
                <button className={small} onClick={() => setEdit(null)}>Cancel</button>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-semibold">{p.name}</h2>
                <span className={'text-sm font-medium ' + statusColor[p.status]}>{p.status}</span>
              </div>
              <p className="text-sm text-slate-500">{p.description}</p>
              <p className="text-xs text-slate-500">Stage: {p.stage} | Perspective: {p.perspective}</p>
              <p className="text-xs text-slate-400">Created {when(p.created_on)} | Modified {when(p.modified_on)}</p>
              <div className="h-2 rounded-full bg-slate-200">
                <div className="h-2 rounded-full bg-teal-600" style={{ width: p.progress + '%' }} />
              </div>
              <p className="text-xs text-slate-500">{p.progress}% complete</p>
              <div className="flex flex-wrap gap-2">
                <button className="rounded-lg bg-teal-600 px-3 py-1 text-sm text-white" onClick={() => { setActiveId(p.id); navigate('/chat') }}>Continue</button>
                <button className={small} onClick={() => setActiveId(p.id)}>{p.id === active?.id ? 'Active' : 'Switch to'}</button>
                <button className={small} onClick={() => setEdit({ id: p.id, name: p.name, description: p.description ?? '' })}>Edit</button>
                <button className="rounded-lg border border-red-300 px-3 py-1 text-sm text-red-600" onClick={() => setToDelete(p)}>Delete</button>
              </div>
            </>
          )}
        </div>
      ))}

      </>)}{toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5">
            <h2 className="font-semibold">Delete project?</h2>
            <p className="text-sm text-slate-600">{toDelete.name} and all its chat, brief answers, deliverables, tasks, comments and uploaded files will be removed. This cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <button className={small} onClick={() => setToDelete(null)}>Cancel</button>
              <button className="rounded-lg bg-red-600 px-3 py-1 text-sm text-white" onClick={remove}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}



