import CompareVersions from './CompareVersions'
import { useEffect, useState } from 'react'
import useLive from '../useLive'

export default function BriefVersions({ project, text }) {
  const url = '/api/versions/' + project.id
  const [data, setData] = useState({ role: '', versions: [] })
  const [comment, setComment] = useState('')
  const [found, setFound] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const call = async (path, body) => {
    const res = await fetch(url + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error)
    return json
  }
  const load = () => call('').then(setData)
  useEffect(() => { load().catch((e) => setNote(e.message)) }, [project.id])
  useLive(load)

  const act = async (job) => {
    setBusy(true)
    setNote('')
    try { await job() } catch (e) { setNote(e.message) }
    setBusy(false)
  }
  const save = () => act(async () => setData(await call('', { body: text })))
  const review = (id, status) => act(async () => { setData(await call('/review', { id, status, comment })); setComment('') })
  const check = () => act(async () => { setFound(null); setFound((await call('/check', { body: text })).found) })

  const latest = data.versions[0]
  const btn = 'rounded-lg bg-teal-600 px-3 py-1 text-sm text-white disabled:opacity-50'
  return (
    <div className="space-y-2 border-t border-slate-200 pt-3 text-sm">
      <p className="font-semibold">Versions and client approval</p>
      <div className="flex flex-wrap gap-2">
        {['Owner', 'Developer'].includes(data.role) && <button className={btn} disabled={busy || !text} onClick={save}>Save as new version</button>}
        {data.role && data.role !== 'Viewer' && <button className={btn} disabled={busy || !text} onClick={check}>Check for contradictions</button>}
      </div>
      {busy && <p>Please wait...</p>}
      {note && <p className="text-amber-600">{note}</p>}
      {found && !found.length && <p className="text-teal-700">The AI found no contradictions. Please still read the brief.</p>}
      {found?.map((f, i) => <div key={i} className="rounded-lg border border-amber-300 p-2"><p>"{f.first}" conflicts with "{f.second}"</p><p className="font-semibold">{f.question}</p></div>)}
      {!latest && <p>No versions saved yet.</p>}
      {latest && text && latest.body !== text.trim() && <p className="text-amber-600">The brief has changed since version {latest.number}.</p>}
      <CompareVersions versions={data.versions} />
      {data.versions.map((v) => (
        <details key={v.id} className="rounded-lg border border-slate-200 p-2">
          <summary>Version {v.number}: {v.status} ({new Date(v.created_at).toLocaleString()})</summary>
          {v.reviewed_by && <p>Reviewed by {v.reviewed_by}{v.comment && ': ' + v.comment}</p>}
          <pre className="whitespace-pre-wrap">{v.body}</pre>
        </details>
      ))}
      {data.role === 'Client' && latest?.status === 'Pending' && (
        <div className="space-y-2">
          <p>Open version {latest.number} above, read it, then respond.</p>
          <input className="w-full rounded-lg border border-slate-300 px-2 py-1" placeholder="Comment (needed to request changes)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="flex gap-2">
            <button className={btn} disabled={busy} onClick={() => review(latest.id, 'Approved')}>Approve</button>
            <button className={btn} disabled={busy} onClick={() => review(latest.id, 'Changes requested')}>Request changes</button>
          </div>
        </div>
      )}
    </div>
  )
}
