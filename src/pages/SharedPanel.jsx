import useLive from '../useLive'
import { useEffect, useState } from 'react'
import { useProjects } from '../context/ProjectContext'

const input = 'flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2'

function Composer({ placeholder, onSend }) {
  const [text, setText] = useState('')
  const send = async () => { if (text.trim() && await onSend(text)) setText('') }
  return (
    <div className="flex gap-2">
      <input className={input} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="rounded-xl bg-teal-600 px-4 text-white" onClick={send}>Post</button>
    </div>
  )
}

function Board({ project }) {
  const [posts, setPosts] = useState([])
  const [error, setError] = useState('')

  const request = async (body) => {
    try {
      const res = await fetch('/api/shared/' + project.id, body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      setPosts(await res.json())
      setError('')
      return true
    } catch { setError('Request failed. Is the backend running?'); return false }
  }
  useEffect(() => { request() }, [])
  useLive(() => request())

  const upload = (e) => {
    const file = e.target.files[0]
    if (file) fetch(`/api/files/${project.id}?name=` + encodeURIComponent(file.name), { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file }).then(() => request())
    e.target.value = ''
  }
  const comments = posts.filter((p) => p.kind === 'comment' && !p.parent_id)

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Shared Workspace: {project.name}</h1>
      <p className="text-slate-500">{project.description}</p>
      {error && <p className="text-red-600">{error}</p>}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-semibold">Files</h2>
        <input type="file" onChange={upload} />
        {posts.filter((p) => p.kind === 'upload').map((p) => <a key={p.id} className="mt-2 block text-sm text-teal-600" href={'/api/files/' + p.text}>{p.text.slice(14)}</a>)}
      </div>
      <Composer placeholder="Write a comment or update" onSend={(text) => request({ text })} />
      {comments.map((c) => (
        <div key={c.id} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
          <p>{c.text}</p>
          {posts.filter((r) => r.parent_id === c.id).map((r) => (
            <p key={r.id} className="ml-6 rounded-xl bg-slate-100 px-3 py-2 text-sm">{r.text}</p>
          ))}
          <Composer placeholder="Reply" onSend={(text) => request({ text, parentId: c.id })} />
        </div>
      ))}
    </div>
  )
}

export default function Shared() {
  const { active } = useProjects()
  if (!active) return <p>Select or create a project on the Projects page first.</p>
  return <Board key={active.id} project={active} />
}



