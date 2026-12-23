import { useEffect, useState } from 'react'
import { useProjects } from '../context/ProjectContext'

const btn = 'rounded-xl bg-teal-600 px-4 py-2 text-white'
const small = 'rounded-lg border border-slate-300 px-3 py-1 text-sm'

function Editor({ project }) {
  const [parts, setParts] = useState([])
  const [note, setNote] = useState('')

  const request = async (path = '', method = 'GET', body) => {
    try {
      const res = await fetch(`/api/samples/${project.id}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      const { content } = await res.json()
      setParts(content ? content.split(/\n\n+/) : [])
      return true
    } catch { setNote('Request failed. Is the backend running?'); return false }
  }
  useEffect(() => { request() }, [])

  const generate = async () => {
    if (parts.length && !window.confirm('Replace the current sample?')) return
    if (await request('/generate', 'POST')) setNote(parts.length ? 'Regenerated' : 'Generated')
  }
  const save = async () => { if (await request('', 'PUT', { content: parts.join('\n\n') })) setNote('Saved') }
  const copy = async (text, message) => { await navigator.clipboard.writeText(text); setNote(message) }
  const edit = (i, body) => setParts(parts.map((p, n) => (n === i ? p.split('\n')[0] + '\n' + body : p)))

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">AI Sample Output: {project.name}</h1>
      {note && <p className="text-teal-600">{note}</p>}
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={generate}>{parts.length ? 'Regenerate' : 'Generate'}</button>
        <button className={btn} onClick={save}>Save changes</button>
        <button className={btn} onClick={() => copy(parts.join('\n\n'), 'Copied everything')}>Copy all</button>
      </div>
      {!parts.length && <p className="text-slate-400">Click Generate to create a sample.</p>}
      {parts.map((p, i) => {
        const [title, ...rest] = p.split('\n')
        return (
          <details key={i} open className="rounded-2xl border border-slate-200 bg-white p-4">
            <summary className="font-semibold">{title}</summary>
            <textarea className="mt-2 w-full rounded-xl border border-slate-300 p-3" rows={Math.max(rest.length + 1, 3)}
              value={rest.join('\n')} onChange={(e) => edit(i, e.target.value)} />
            <button className={small + ' mt-2'} onClick={() => copy(p, 'Copied ' + title)}>Copy section</button>
          </details>
        )
      })}
    </div>
  )
}

export default function Samples() {
  const { active } = useProjects()
  if (!active) return <p>Select or create a project on the Projects page first.</p>
  return <Editor key={active.id} project={active} />
}

