import { useState } from 'react'

function diff(a, b) {
  const L = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out = []
  let i = 0, j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { i++; j++ }
    else if (j === b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) out.push(['-', a[i++]])
    else out.push(['+', b[j++]])
  }
  return out.filter(([, line]) => line.trim())
}

export default function CompareVersions({ versions }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  if (versions.length < 2) return null
  const pick = (n, fallback) => versions.find((v) => String(v.number) === n) ?? fallback
  const older = pick(from, versions[1])
  const newer = pick(to, versions[0])
  const changes = diff(older.body.split(/\r?\n/), newer.body.split(/\r?\n/))
  const select = (value, set) => (
    <select className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-slate-900" value={value} onChange={(e) => set(e.target.value)}>
      {versions.map((v) => <option key={v.id} value={v.number}>Version {v.number}</option>)}
    </select>
  )
  return (
    <div className="space-y-1 rounded-lg border border-slate-200 p-2">
      <p className="font-semibold">Compare versions</p>
      <div className="flex items-center gap-2">{select(older.number, setFrom)} to {select(newer.number, setTo)}</div>
      {!changes.length && <p>No differences.</p>}
      {changes.map(([mark, line], k) => <p key={k} className={mark === '+' ? 'text-teal-600' : 'text-red-600'}>{mark === '+' ? 'Added: ' : 'Removed: '}{line}</p>)}
    </div>
  )
}
