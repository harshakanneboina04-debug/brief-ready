import { useEffect, useState } from 'react'

export default function BriefExport({ project }) {
  const key = 'brief-edit-' + project.id
  const [live, setLive] = useState('')
  const [edit, setEdit] = useState(() => { try { return localStorage.getItem(key) } catch { return null } })
  const [note, setNote] = useState('')
  const text = edit ?? live

  useEffect(() => {
    let active = true
    const get = async (name) => {
      const res = await fetch(`/api/${name}/${project.id}`, { cache: 'no-store' })
      if (!res.ok) throw new Error()
      return res.json()
    }
    const load = async () => {
      try {
        const [reqs, items, tasks] = await Promise.all([get('requirements'), get('deliverables'), get('tasks')])
        const statusOf = (r) => String(r.status || 'Missing').toLowerCase()
        const statuses = [...new Set(['confirmed', 'unclear', 'missing', ...reqs.map(statusOf)])]
        const nameOf = (x) => x.title || x.name || x.text || x.label
        const lines = ['PROJECT BRIEF: ' + project.name, '', 'DESCRIPTION', project.description]
        for (const status of statuses) {
          const group = reqs.filter((r) => statusOf(r) === status)
          lines.push('', status.toUpperCase() + ' REQUIREMENTS')
          lines.push(...(group.length ? group.map((r) => `- ${r.label}: ${r.answer || 'Not provided'}`) : ['- None']))
        }
        lines.push('', 'DELIVERABLES', ...(items.length ? items.map((i) => `- [${i.done ? 'x' : ' '}] ${nameOf(i)}`) : ['- None']))
        lines.push('', 'TASKS', ...(tasks.length ? tasks.map((t) => `- ${t.title} (${t.status || 'To do'})`) : ['- None']))
        if (active) setLive(lines.join('\n'))
      } catch {
        if (active) setNote('Could not load the latest brief.')
      }
    }
    load()
    const timer = setInterval(load, 3000)
    return () => { active = false; clearInterval(timer) }
  }, [project.id, project.name, project.description])

  const change = (value) => {
    setEdit(value)
    setNote('Edit saved')
    try { localStorage.setItem(key, value) } catch { setNote('Could not save the edit.') }
  }

  const reset = () => {
    if (!window.confirm('Discard your edits and show the latest brief?')) return
    setEdit(null)
    setNote('')
    try { localStorage.removeItem(key) } catch {}
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setNote('Copied!')
    } catch { setNote('Copy failed. Use Download.') }
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = project.name.replace(/[^a-z0-9]+/gi, '-') + '-brief.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setNote('Downloaded!')
  }

  const btn = 'rounded-lg bg-teal-600 px-3 py-1 text-sm text-white disabled:opacity-50'
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} disabled={!text} onClick={copy}>Copy brief</button>
        <button className={btn} disabled={!text} onClick={download}>Download brief</button>
        {edit !== null && <button className={btn} onClick={reset}>Reset to latest</button>}
        <span className="text-sm">{note}</span>
      </div>
      {edit !== null && <p className="text-sm text-amber-600">Showing your edited version. New answers appear after Reset.</p>}
      <textarea className="w-full rounded-xl border border-slate-300 p-3 text-sm" rows={18} value={text} placeholder="Loading brief..." onChange={(e) => change(e.target.value)} />
    </div>
  )
}
