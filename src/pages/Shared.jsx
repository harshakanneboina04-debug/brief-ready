import BriefExport from '../components/BriefExport'
import { useState } from 'react'
import Workspace from '../components/Workspace'
import { useProjects } from '../context/ProjectContext'
import { useHub, Tabs, AddBox, Select, Overview, Tasks, card, link, del, uid, sure, ask } from '../components/Hub'

const roles = ['Client', 'Developer', 'Designer', 'Project Owner', 'Tester']

function Team({ project }) {
  const hub = useHub(project)
  const { data, save } = hub
  const [tab, setTab] = useState('Overview')
  const [role, setRole] = useState('Client')
  const [preview, setPreview] = useState(null)
  const unread = data.feed.filter((a) => (a.at || 0) > data.seen).length
  const open = (t) => { const name = t.split(' (')[0]; setTab(name); if (name === 'Activity') save({ seen: Date.now() }) }
  const activity = `Activity (${unread} new)`
  const replies = (id, fn, action) => save({ comments: data.comments.map((c) => (c.id === id ? { ...c, replies: fn(c.replies) } : c)) }, action)
  const upload = (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 1000000) return hub.setNote('Choose a file under 1 MB.')
    const reader = new FileReader()
    reader.onload = () => save({ files: [...data.files, { id: uid(), name: f.name, type: f.type, url: reader.result }] }, 'Uploaded ' + f.name)
    reader.readAsDataURL(f)
  }
  const view = async (f) => setPreview({ ...f, src: URL.createObjectURL(await (await fetch(f.url)).blob()) })

  return (
    <div className="max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold">Shared Workspace</h1>
      <Tabs tabs={['Overview', 'Team', 'Brief', 'Discussion', 'Files', 'Tasks', activity]} tab={tab === 'Activity' ? activity : tab} setTab={open} />
      {hub.note && <p className="text-amber-600">{hub.note}</p>}
      {tab === 'Overview' && <Overview project={project} hub={hub} />}
      {tab === 'Tasks' && <Tasks hub={hub} />}
      {tab === 'Brief' && <><BriefExport project={project} /><Workspace key={project.id} project={project} /></>}
      {tab === 'Team' && <div className={card}>
        <Select value={role} options={roles} onChange={setRole} />
        <AddBox placeholder="Member name" onAdd={(name) => save({ members: [...data.members, { id: uid(), name, role }] }, 'Added member ' + name)} />
        {data.members.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-2">
            <span className="flex-1">{m.name}</span>
            <Select value={m.role} options={roles} onChange={(v) => save({ members: data.members.map((x) => (x.id === m.id ? { ...x, role: v } : x)) }, `${m.name} is now ${v}`)} />
            <button className={del} onClick={() => sure() && save({ members: data.members.filter((x) => x.id !== m.id) }, 'Removed ' + m.name)}>Delete</button>
          </div>
        ))}
      </div>}
      {tab === 'Discussion' && <div className={card}>
        <AddBox placeholder="Write a message" onAdd={(text) => save({ comments: [...data.comments, { id: uid(), text, replies: [] }] }, 'New comment: ' + text)} />
        {data.comments.map((c) => (
          <div key={c.id} className="border-b border-slate-200 pb-2">
            <p>{c.text}</p>
            {c.replies.map((r) => <p key={r.id} className="ml-6 text-sm">{r.text}</p>)}
            <div className="flex gap-3">
              <button className={link} onClick={() => { const v = ask('Reply'); if (v) replies(c.id, (all) => [...all, { id: uid(), text: v }], 'New reply: ' + v) }}>Reply</button>
              <button className={link} onClick={() => { const v = ask('Edit', c.text); if (v) save({ comments: data.comments.map((x) => (x.id === c.id ? { ...x, text: v } : x)) }, 'Edited a comment') }}>Edit</button>
              <button className={del} onClick={() => sure() && save({ comments: data.comments.filter((x) => x.id !== c.id) }, 'Deleted a comment')}>Delete</button>
            </div>
          </div>
        ))}
      </div>}
      {tab === 'Files' && <div className={card}>
        <input type="file" onChange={upload} />
        {data.files.map((f) => (
          <div key={f.id} className="flex flex-wrap gap-3">
            <span className="flex-1">{f.name}</span>
            <button className={link} onClick={() => view(f)}>View</button>
            <a className={link} href={f.url} download={f.name}>Download</a>
            <button className={del} onClick={() => { if (sure()) { save({ files: data.files.filter((x) => x.id !== f.id) }, 'Deleted file ' + f.name); setPreview(null) } }}>Delete</button>
          </div>
        ))}
        {preview && (/^image\//.test(preview.type) ? <img className="max-w-full" src={preview.src} alt={preview.name} />
          : /pdf|^text\//.test(preview.type) ? <iframe className="h-80 w-full bg-white" src={preview.src} title={preview.name} />
          : <p>No preview for this type. Use Download.</p>)}
      </div>}
      {tab === 'Activity' && <div className={card}>{data.feed.map((a) => <p key={a.id} className="text-sm">{a.text} <span className="text-slate-400">{a.time}</span></p>)}</div>}
    </div>
  )
}

export default function Shared() {
  const { active } = useProjects()
  return active ? <Team key={active.id} project={active} /> : <p>Select or create a project first.</p>
}

