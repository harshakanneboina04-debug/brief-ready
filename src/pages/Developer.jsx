import { useState } from 'react'
import { useProjects } from '../context/ProjectContext'
import { useHub, Tabs, AddBox, Select, Overview, Tasks, people, card, btn, link, del, uid, sure, ask } from '../components/Hub'

const steps = [['Planning', 'Confirm requirements'], ['Design', 'Sketch the pages'], ['Development', 'Build features'], ['Testing', 'Check and fix bugs'], ['Deployment', 'Publish the project']]
const layouts = ['Home page: headline, main action button, highlights', 'Dashboard: sidebar, summary cards, recent activity', 'Forms: one column, clear labels, visible errors', 'Mobile: stacked cards and a collapsible menu']

function Dev({ project }) {
  const hub = useHub(project)
  const { data, save } = hub
  const [tab, setTab] = useState('Overview')
  const [busy, setBusy] = useState(false)
  const suggest = async () => {
    setBusy(true)
    try {
      const text = [project.name, project.description, ...hub.reqs.map((r) => r.answer)].join('. ')
      const res = await fetch('/api/suggest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) })
      if (!res.ok) throw new Error()
      save({ tech: await res.json() }, 'Updated technology suggestions')
    } catch { hub.setNote('Suggestion failed. Try again.') }
    setBusy(false)
  }
  const update = (list, id, change, action) => save({ [list]: data[list].map((x) => (x.id === id ? { ...x, ...change } : x)) }, action)
  const remove = (list, id) => sure() && save({ [list]: data[list].filter((x) => x.id !== id) }, 'Deleted from ' + list)
  const add = (list, text, extra) => save({ [list]: [...data[list], { id: uid(), text, ...extra }] }, `Added to ${list}: ${text}`)
  const simple = (list) => data[list].map((x) => (
    <div key={x.id} className="flex gap-3">
      <span className="flex-1">{x.text}</span>
      <button className={link} onClick={() => { const v = ask('Edit', x.text); if (v) update(list, x.id, { text: v }, 'Edited ' + list) }}>Edit</button>
      <button className={del} onClick={() => remove(list, x.id)}>Delete</button>
    </div>
  ))

  return (
    <div className="max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold">Developer Workspace</h1>
      <Tabs tabs={['Overview', 'Requirements', 'Roadmap', 'Tasks', 'Tech and design', 'Notes and bugs']} tab={tab} setTab={setTab} />
      {hub.note && <p className="text-amber-600">{hub.note}</p>}
      {tab === 'Overview' && <Overview project={project} hub={hub} />}
      {tab === 'Tasks' && <Tasks hub={hub} />}
      {tab === 'Requirements' && <div className={card}>{hub.reqs.map((r) => <p key={r.key}><b>{r.label}:</b> {r.answer || '-'} <span className="text-sm">({r.status})</span></p>)}</div>}
      {tab === 'Roadmap' && <div className={card}>{steps.map(([name, info], i) => (
        <label key={name} className="flex gap-3">
          <input type="checkbox" checked={!!data.steps[name]} onChange={(e) => save({ steps: { ...data.steps, [name]: e.target.checked } }, `Roadmap: ${name} ${e.target.checked ? 'done' : 'reopened'}`)} />
          <span>{i + 1}. <b>{name}</b> - {info}</span>
        </label>
      ))}</div>}
      {tab === 'Tech and design' && <>
        <div className={card}>
          <h2 className="font-semibold">Technology suggestions</h2>
          <button className={btn} disabled={busy} onClick={suggest}>{busy ? 'Thinking...' : 'Suggest with AI'}</button>
          {data.tech && <p className="text-sm">{data.tech.ai ? 'Suggested by AI' : 'AI unavailable: standard suggestion'}</p>}
          {data.tech && Object.entries(data.tech.stack).map(([k, v]) => <p key={k}><b>{k}:</b> {v}</p>)}
        </div>
        <div className={card}>
          <h2 className="font-semibold">Design references</h2>
          {layouts.map((l) => <p key={l} className="text-sm">{l}</p>)}
          {simple('refs')}
          <AddBox placeholder="Add your own idea or link" onAdd={(t) => add('refs', t)} />
        </div>
      </>}
      {tab === 'Notes and bugs' && <>
        <div className={card}>
          <h2 className="font-semibold">Development notes and decisions</h2>
          {simple('notes')}
          <AddBox placeholder="Add a note" onAdd={(t) => add('notes', t)} />
        </div>
        <div className={card}>
          <h2 className="font-semibold">Bugs</h2>
          <AddBox placeholder="Report a bug" onAdd={(t) => add('bugs', t, { status: 'Open', assignee: '' })} />
          {data.bugs.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center gap-2">
              <span className="w-full">{b.text}</span>
              <Select value={b.assignee} options={people(hub, b.assignee)} onChange={(v) => update('bugs', b.id, { assignee: v }, 'Bug assigned: ' + b.text)} />
              <Select value={b.status} options={['Open', 'In progress', 'Fixed']} onChange={(v) => update('bugs', b.id, { status: v }, `Bug ${v}: ${b.text}`)} />
              <button className={del} onClick={() => remove('bugs', b.id)}>Delete</button>
            </div>
          ))}
        </div>
      </>}
    </div>
  )
}

export default function Developer() {
  const { active } = useProjects()
  return active ? <Dev key={active.id} project={active} /> : <p>Select or create a project first.</p>
}
