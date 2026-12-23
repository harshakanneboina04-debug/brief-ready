import { useState } from 'react'

export default function BriefExport({ project }) {
  const [text, setText] = useState('')
  const [note, setNote] = useState('')

  const build = async () => {
    const get = async (name) => {
      const res = await fetch(`/api/${name}/${project.id}`)
      if (!res.ok) throw new Error()
      return res.json()
    }
    const [reqs, items] = await Promise.all([get('requirements'), get('deliverables')])
    const lines = [
      'PROJECT BRIEF: ' + project.name,
      '',
      'Description:',
      project.description,
      '',
      'Requirements:',
      ...reqs.map((r) => `- ${r.label}: ${r.answer || 'Not provided'} [${r.status}]`),
      '',
      'Deliverables:',
      ...items.map((i) => `- [${i.done ? 'x' : ' '}] ${i.title || i.name || i.text || i.label}`),
    ]
    const result = lines.join('\n')
    setText(result)
    return result
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(await build())
      setNote('Copied!')
    } catch { setNote('Copy failed. Select the text below, or use Download.') }
  }

  const download = async () => {
    try {
      const url = URL.createObjectURL(new Blob([await build()], { type: 'text/plain' }))
      const a = document.createElement('a')
      a.href = url
      a.download = project.name.replace(/[^a-z0-9]+/gi, '-') + '-brief.txt'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNote('Downloaded!')
    } catch { setNote('Download failed. Try again.') }
  }

  const btn = 'rounded-lg bg-teal-600 px-3 py-1 text-sm text-white'
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} onClick={copy}>Copy brief</button>
        <button className={btn} onClick={download}>Download brief</button>
        <span className="text-sm">{note}</span>
      </div>
      {text && <pre className="whitespace-pre-wrap text-sm">{text}</pre>}
    </div>
  )
}
