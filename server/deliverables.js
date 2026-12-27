import { Router } from 'express'
import { all, get, run } from './pg.js'
import askGemini from './gemini.js'

const router = Router()
const list = (pid) => all('SELECT * FROM deliverables WHERE project_id = ? ORDER BY id', pid)
const add = (pid, title, suggested) => run('INSERT INTO deliverables (project_id, title, suggested) VALUES (?, ?, ?)', pid, title, suggested)

router.get('/:pid', async (req, res) => res.json(await list(req.params.pid)))

router.post('/:pid/generate', async (req, res) => {
  const { pid } = req.params
  if (!(await list(pid)).length) {
    for (const t of ['Requirements document', 'Page designs', 'Working build', 'Testing report']) await add(pid, t, 1)
  }
  res.json(await list(pid))
})

router.post('/:pid/ai', async (req, res) => {
  const { pid } = req.params
  const p = await get('SELECT * FROM projects WHERE id = ?', pid)
  if (!p) return res.status(404).json({ error: 'Not found' })
  const chat = await all("SELECT text FROM messages WHERE project_id = ? AND sender = 'user' ORDER BY id", pid)
  const prompt = `List 6 to 8 short project deliverables as a JSON array of strings.\nProject: ${p.name}\n${p.description}\n${chat.map((m) => m.text).join('\n')}`
  try {
    const response = await askGemini('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
    })
    const data = await response.json()
    const titles = JSON.parse(data.candidates[0].content.parts[0].text).filter((t) => typeof t === 'string')
    if (!titles.length) throw new Error('Empty list')
    await run('DELETE FROM deliverables WHERE project_id = ? AND suggested = 1 AND done = 0', pid)
    const have = (await list(pid)).map((d) => d.title.toLowerCase())
    for (const t of titles.filter((t) => !have.includes(t.toLowerCase()))) await add(pid, t, 1)
    res.json(await list(pid))
  } catch (error) {
    console.error('Gemini error:', error.message)
    res.status(502).json({ error: 'AI request failed' })
  }
})

router.post('/:pid', async (req, res) => {
  const title = String(req.body?.title ?? '').trim()
  if (!title) return res.status(400).json({ error: 'Title is required' })
  await add(req.params.pid, title, 0)
  res.status(201).json(await list(req.params.pid))
})

router.put('/:pid/:id', async (req, res) => {
  const { pid, id } = req.params
  const item = await get('SELECT * FROM deliverables WHERE id = ? AND project_id = ?', id, pid)
  if (!item) return res.status(404).json({ error: 'Not found' })
  const next = { ...item, ...req.body }
  await run('UPDATE deliverables SET title = ?, done = ?, suggested = ? WHERE id = ?',
    String(next.title).trim() || item.title, Number(next.done), Number(next.suggested), id)
  res.json(await list(pid))
})

router.delete('/:pid/:id', async (req, res) => {
  await run('DELETE FROM deliverables WHERE id = ? AND project_id = ?', req.params.id, req.params.pid)
  res.json(await list(req.params.pid))
})

export default router
