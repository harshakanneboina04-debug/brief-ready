import { useEffect, useState } from 'react'
import { useProjects } from '../context/ProjectContext'

const send = async (path, body) => {
  const res = await fetch('/api/team' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
  const data = await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}

export default function Team() {
  const { active, setActiveId, refresh } = useProjects()
  const [open, setOpen] = useState(false)
  const [team, setTeam] = useState(null)
  const [role, setRole] = useState('Developer')
  const [link, setLink] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('invite')
    if (!token) return
    send('/join', { token })
      .then(async ({ projectId }) => {
        setActiveId(projectId)
        await refresh()
        window.history.replaceState(null, '', window.location.pathname)
        setNote('You joined the project.')
        setOpen(true)
      })
      .catch((e) => { setNote(e.message); setOpen(true) })
  }, [])

  useEffect(() => {
    setTeam(null)
    setLink('')
    if (open && active) send('/' + active.id).then(setTeam).catch((e) => setNote(e.message))
  }, [open, active?.id])

  const invite = async () => {
    setBusy(true)
    setNote('')
    try {
      const { token } = await send('/' + active.id + '/invite', { role })
      setLink(window.location.origin + '/?invite=' + token)
    } catch (e) { setNote(e.message) }
    setBusy(false)
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setNote('Link copied.') }
    catch { setNote('Select the link and copy it.') }
  }

  const btn = 'rounded-lg bg-teal-600 px-3 py-1 text-sm text-white'
  return (
    <div className="fixed bottom-14 right-3 z-20 flex flex-col items-end gap-2">
      {open && (
        <div className="w-72 space-y-2 rounded-2xl border border-slate-300 bg-white p-4 text-sm text-slate-900 shadow-lg">
          <p className="font-semibold">{active ? 'Team: ' + active.name : 'Select a project first.'}</p>
          {team && <p>Your role: {team.role}</p>}
          {team?.members.map((m) => <p key={m.email}>{m.email} ({m.role})</p>)}
          {team?.role === 'Owner' && (
            <>
              <div className="flex gap-2">
                <select className="rounded-lg border border-slate-300 bg-white px-2" value={role} onChange={(e) => { setRole(e.target.value); setLink('') }}>
                  <option>Developer</option><option>Client</option><option>Viewer</option>
                </select>
                <button className={btn} disabled={busy} onClick={invite}>{busy ? 'Please wait...' : 'Create invite link'}</button>
              </div>
              {link && <input className="w-full rounded-lg border border-slate-300 px-2 py-1" readOnly value={link} onFocus={(e) => e.target.select()} />}
              {link && <button className={btn} onClick={copy}>Copy link</button>}
            </>
          )}
          <p className="text-teal-700">{note}</p>
        </div>
      )}
      <button className={btn} onClick={() => setOpen(!open)}>Team</button>
    </div>
  )
}
