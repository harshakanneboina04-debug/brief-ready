import useLive from '../useLive'
import { useEffect, useState } from 'react'

const box = 'rounded-2xl border border-slate-200 bg-white p-4'
const btn = 'rounded-lg border border-slate-300 px-3 py-1 text-sm'

function Card({ item, onConfirm, onSkip }) {
  const [value, setValue] = useState(item.answer)
  return (
    <div className={box + ' space-y-2'}>
      <h2 className="font-semibold">{item.label}</h2>
      {item.statement && <p className="text-sm">You said: {item.statement}</p>}
      <p className="text-sm text-slate-500">{item.reason}</p>
      <p>{item.question}</p>
      <div className="flex flex-wrap gap-2">
        {item.suggestions.map((s) => <button key={s} className={btn} onClick={() => setValue(s)}>{s}</button>)}
      </div>
      <input className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Custom answer" value={value} onChange={(e) => setValue(e.target.value)} />
      <div className="flex gap-2">
        <button className={btn} onClick={() => value.trim() && onConfirm(item.key, value)}>Confirm Answer</button>
        <button className={btn} onClick={() => onSkip(item.key)}>Skip for Now</button>
      </div>
    </div>
  )
}

function Section({ title, color, rows, onSave }) {
  const [draft, setDraft] = useState(null)
  const save = async () => {
    for (const r of rows) if (r.id in draft && draft[r.id] !== r.value) await onSave(r.id, draft[r.id])
    setDraft(null)
  }
  return (
    <details open className={box}>
      <summary className={'font-semibold ' + color}>{title} ({rows.length})</summary>
      {rows.map((r) => (
        <div key={r.id} className="mt-2 text-sm">
          <p>{r.label}{!draft && r.value && ': ' + r.value}</p>
          {draft && onSave && <input className="w-full rounded border border-slate-300 px-2" value={draft[r.id] ?? r.value} onChange={(e) => setDraft({ ...draft, [r.id]: e.target.value })} />}
        </div>
      ))}
      <div className="mt-3 flex gap-2">
        {onSave && <button className={btn} onClick={() => setDraft({})}>Edit</button>}
        <button className={btn} onClick={() => navigator.clipboard.writeText(title + '\n' + rows.map((r) => r.label + (r.value ? ': ' + r.value : '')).join('\n'))}>Copy</button>
        {draft && <button className={btn} onClick={save}>Save changes</button>}
      </div>
    </details>
  )
}

export default function Workspace({ project, children }) {
  const [items, setItems] = useState([])
  const [tasks, setTasks] = useState([])
  const [skipped, setSkipped] = useState([])
  const [last, setLast] = useState(null)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')

  const api = async (path, body) => {
    try {
      const res = await fetch('/api/' + path, body && { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error()
      setError('')
      return await res.json()
    } catch { setError('Could not save or load the brief.') }
  }
  const load = () => {
    api('requirements/' + project.id).then((d) => d && setItems(d))
    api('deliverables/' + project.id).then((d) => d && setTasks(d))
  }
  useEffect(() => {
    load()
    window.addEventListener('brief-changed', load)
    return () => window.removeEventListener('brief-changed', load)
  }, [])
  useLive(load)

  const answer = async (key, value) => {
    const data = await api(`requirements/${project.id}/${key}`, { answer: value })
    if (data) { setItems(data); setLast(key); setEditing(null) }
  }
  const rename = async (id, title) => {
    const data = await api(`deliverables/${project.id}/${id}`, { title })
    if (data) setTasks(data)
  }
  const by = (status) => items.filter((i) => i.status === status)
  const open = [...by('Unclear'), ...by('Missing')]
  const current = items.find((i) => i.key === editing) ?? open.find((i) => !skipped.includes(i.key))
  const copyAll = () => navigator.clipboard.writeText([
    'PROJECT BRIEF: ' + project.name,
    'Original Client Request\n' + (project.description || 'No description'),
    ...['Confirmed', 'Unclear', 'Missing'].map((s) => s + '\n' + by(s).map((i) => '- ' + i.label + (i.answer ? ': ' + i.answer : '')).join('\n')),
    'Deliverables\n' + tasks.map((t) => '- ' + t.title + (t.done ? ' (done)' : ' (pending)') + (t.suggested ? ' (suggested)' : '')).join('\n'),
    'Clarification Questions\n' + open.map((i) => '- ' + i.question).join('\n'),
  ].join('\n\n'))
  const rows = (list) => list.map((i) => ({ id: i.key, label: i.label, value: i.answer }))

  return (
    <div className={children ? 'grid items-start gap-4 lg:grid-cols-[1fr_20rem]' : 'max-w-3xl space-y-4'}>
      <div className="space-y-4">
        {children}
        {error && <p className="text-red-600">{error}</p>}
        {current && <Card key={current.key} item={current} onConfirm={answer} onSkip={(k) => { setSkipped([...skipped, k]); setEditing(null) }} />}
        {last && <button className={btn} onClick={() => setEditing(last)}>Edit Answer</button>}
        {skipped.length > 0 && <button className={btn} onClick={() => setSkipped([])}>Show skipped</button>}
      </div>
      <aside className="space-y-3"><button className={btn} onClick={copyAll}>Copy complete brief</button>
        <Section title="Original Client Request" color="" rows={[{ id: 'o', label: project.description || 'No description', value: '' }]} />
        <Section title="Confirmed Requirements" color="text-green-600" rows={rows(by('Confirmed'))} onSave={answer} />
        <Section title="Unclear Requirements" color="text-orange-600" rows={rows(by('Unclear'))} onSave={answer} />
        <Section title="Missing Information" color="text-red-600" rows={rows(by('Missing'))} onSave={answer} />
        <Section title="Deliverables Checklist" color="" rows={tasks.map((t) => ({ id: t.id, label: (t.done ? 'Done' : 'Pending') + (t.suggested ? ', suggested' : ', confirmed'), value: t.title }))} onSave={rename} />
        <Section title="Client Clarification Questions" color="text-blue-600" rows={open.map((i) => ({ id: i.key, label: i.question, value: '' }))} onSave={answer} />
      </aside>
    </div>
  )
}


