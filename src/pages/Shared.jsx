import { useEffect, useState } from 'react'
import Workspace from '../components/Workspace'
import { useProjects } from '../context/ProjectContext'

const box = 'space-y-2 rounded-2xl border border-slate-200 bg-white p-4'
const input = 'min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-1'
const btn = 'rounded-lg bg-teal-600 px-3 py-1 text-sm text-white'
const link = 'text-sm text-teal-600'
const del = 'text-sm text-red-600'
const uid = () => Date.now() + Math.random()
const sure = () => window.confirm('Delete this?')

function Hub({ project }) {
  const key = 'shared-' + project.id
  const [data, setData] = useState(() => {
    const empty = { members: [], comments: [], files: [], feed: [] }
    try { return { ...empty, ...JSON.parse(localStorage.getItem(key)) } } catch { return empty }
  })
  const [tasks, setTasks] = useState([])
  const [items, setItems] = useState([])
  const [name, setName] = useState('')
  const [role, setRole] = useState('Client')
  const [comment, setComment] = useState('')
  const [task, setTask] = useState('')
  const [preview, setPreview] = useState(null)
  const [note, setNote] = useState('')

  const save = (change, action) => {
    const next = { ...data, ...change, feed: [{ id: uid(), text: action, time: new Date().toLocaleString() }, ...data.feed].slice(0, 20) }
    try { localStorage.setItem(key, JSON.stringify(next)); setData(next); setNote('') }
    catch { setNote('Storage is full. Delete a file and try again.') }
  }
  const api = async (path = '', method = 'GET', body) => {
    try {
      const res = await fetch(`/api/tasks/${project.id}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
      if (!res.ok) throw new Error()
      setTasks(await res.json())
      return true
    } catch { setNote('Task request failed.'); return false }
  }
  const change = async (path, method, body, action) => { if (await api(path, method, body)) save({}, action) }
  useEffect(() => {
    api()
    fetch('/api/deliverables/' + project.id).then((r) => r.json()).then(setItems).catch(() => {})
  }, [])

  const edit = (list, id, field, label) => {
    const old = data[list].find((x) => x.id === id)
    const value = window.prompt(label, old[field])?.trim()
    if (value) save({ [list]: data[list].map((x) => (x.id === id ? { ...x, [field]: value } : x)) }, 'Edited ' + label.toLowerCase())
  }
  const remove = (list, id, label) => sure() && save({ [list]: data[list].filter((x) => x.id !== id) }, 'Deleted ' + label)
  const replies = (id, fn, action) => save({ comments: data.comments.map((c) => (c.id === id ? { ...c, replies: fn(c.replies) } : c)) }, action)
  const upload = (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 1000000) return setNote('Choose a file under 1 MB.')
    const reader = new FileReader()
    reader.onload = () => save({ files: [...data.files, { id: uid(), name: f.name, type: f.type, url: reader.result }] }, 'Uploaded ' + f.name)
    reader.readAsDataURL(f)
  }
  const show = async (f) => setPreview({ ...f, src: URL.createObjectURL(await (await fetch(f.url)).blob()) })

  const all = [...tasks.map((t) => t.status === 'Done'), ...items.map((i) => !!i.done)]
  const done = all.filter(Boolean).length
  const percent = all.length ? Math.round((done / all.length) * 100) : 0

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Shared Workspace: {project.name}</h1>
      {note && <p className="text-amber-600">{note}</p>}
      <div className={box}>
        <h2 className="font-semibold">Project progress: {percent}% ({done} of {all.length} done)</h2>
        <div className="h-3 rounded-full bg-slate-200"><div className="h-3 rounded-full bg-teal-600" style={{ width: percent + '%' }} /></div>
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <div className="space-y-4">
          <div className={box}>
            <h2 className="font-semibold">Members and roles</h2>
            {data.members.map((m) => (
              <div key={m.id} className="flex flex-wrap gap-2">
                <span className="flex-1">{m.name} ({m.role})</span>
                <button className={link} onClick={() => edit('members', m.id, 'name', 'Member name')}>Rename</button>
                <button className={link} onClick={() => edit('members', m.id, 'role', 'Member role')}>Change role</button>
                <button className={del} onClick={() => remove('members', m.id, m.name)}>Delete</button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <input className={'flex-1 ' + input} placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
              <select className={input} value={role} onChange={(e) => setRole(e.target.value)}>
                {['Client', 'Developer', 'Designer', 'Project Owner', 'Tester'].map((r) => <option key={r}>{r}</option>)}
              </select>
              <button className={btn} onClick={() => { if (name.trim()) { save({ members: [...data.members, { id: uid(), name: name.trim(), role }] }, 'Added ' + name); setName('') } }}>Add</button>
            </div>
          </div>
          <div className={box}>
            <h2 className="font-semibold">Shared tasks</h2>
            {tasks.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-full">{t.title}</span>
                <select className={input} value={t.assignee} onChange={(e) => change('/' + t.id, 'PUT', { assignee: e.target.value }, 'Assigned ' + t.title)}>
                  <option value="">Unassigned</option>
                  {[...new Set([t.assignee, ...data.members.map((m) => m.name)])].filter(Boolean).map((n) => <option key={n}>{n}</option>)}
                </select>
                <select className={input} value={t.priority ?? 'Medium'} onChange={(e) => change('/' + t.id, 'PUT', { priority: e.target.value }, 'Priority changed: ' + t.title)}>
                  <option>Low</option><option>Medium</option><option>High</option>
                </select>
                <select className={input} value={t.status} onChange={(e) => change('/' + t.id, 'PUT', { status: e.target.value }, t.title + ': ' + e.target.value)}>
                  <option>To do</option><option>In progress</option><option>Done</option>
                </select>
                <button className={link} onClick={() => { const v = window.prompt('Task title', t.title)?.trim(); if (v) change('/' + t.id, 'PUT', { title: v }, 'Edited task ' + v) }}>Edit</button>
                <button className={del} onClick={() => sure() && change('/' + t.id, 'DELETE', undefined, 'Deleted task ' + t.title)}>Delete</button>
              </div>
            ))}
            <div className="flex gap-2">
              <input className={'flex-1 ' + input} placeholder="New task" value={task} onChange={(e) => setTask(e.target.value)} />
              <button className={btn} onClick={() => { if (task.trim()) { change('', 'POST', { title: task }, 'Added task ' + task); setTask('') } }}>Add</button>
            </div>
          </div>
          <div className={box}>
            <h2 className="font-semibold">Comments and discussion</h2>
            {data.comments.map((c) => (
              <div key={c.id} className="border-b border-slate-200 pb-2">
                <p>{c.text}</p>
                <div className="flex gap-3">
                  <button className={link} onClick={() => { const v = window.prompt('Reply')?.trim(); if (v) replies(c.id, (r) => [...r, { id: uid(), text: v }], 'Replied to a comment') }}>Reply</button>
                  <button className={link} onClick={() => edit('comments', c.id, 'text', 'Comment')}>Edit</button>
                  <button className={del} onClick={() => remove('comments', c.id, 'a comment')}>Delete</button>
                </div>
                {c.replies.map((r) => (
                  <div key={r.id} className="ml-6 flex gap-3">
                    <span className="flex-1 text-sm">{r.text}</span>
                    <button className={link} onClick={() => { const v = window.prompt('Reply', r.text)?.trim(); if (v) replies(c.id, (all) => all.map((x) => (x.id === r.id ? { ...x, text: v } : x)), 'Edited a reply') }}>Edit</button>
                    <button className={del} onClick={() => sure() && replies(c.id, (all) => all.filter((x) => x.id !== r.id), 'Deleted a reply')}>Delete</button>
                  </div>
                ))}
              </div>
            ))}
            <div className="flex gap-2">
              <input className={'flex-1 ' + input} placeholder="Write a comment" value={comment} onChange={(e) => setComment(e.target.value)} />
              <button className={btn} onClick={() => { if (comment.trim()) { save({ comments: [...data.comments, { id: uid(), text: comment.trim(), replies: [] }] }, 'Added a comment'); setComment('') } }}>Post</button>
            </div>
          </div>
          <div className={box}>
            <h2 className="font-semibold">Files</h2>
            <input type="file" onChange={upload} />
            {data.files.map((f) => (
              <div key={f.id} className="flex flex-wrap gap-3">
                <a className="flex-1" href={f.url} download={f.name}>{f.name}</a>
                <button className={link} onClick={() => show(f)}>Preview</button>
                <button className={link} onClick={() => edit('files', f.id, 'name', 'File name')}>Rename</button>
                <button className={del} onClick={() => { remove('files', f.id, f.name); setPreview(null) }}>Delete</button>
              </div>
            ))}
            {preview && (/^image\//.test(preview.type)
              ? <img className="max-w-full" src={preview.src} alt={preview.name} />
              : /pdf|^text\//.test(preview.type)
                ? <iframe className="h-80 w-full bg-white" src={preview.src} title={preview.name} />
                : <p className="text-sm">No preview for this type. Click the name to download it.</p>)}
          </div>
          <div className={box}>
            <h2 className="font-semibold">Activity feed</h2>
            {data.feed.map((a) => <p key={a.id} className="text-sm">{a.text} <span className="text-slate-400">{a.time}</span></p>)}
          </div>
        </div>
        <Workspace key={project.id} project={project} />
      </div>
    </div>
  )
}

export default function Shared() {
  const { active } = useProjects()
  if (!active) return <p>Select or create a project on the Projects page first.</p>
  return <Hub key={active.id} project={active} />
}
