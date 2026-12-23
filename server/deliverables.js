import { Router } from 'express'
import db from './db.js'
import askGemini from './gemini.js'

db.exec(`CREATE TABLE IF NOT EXISTS deliverables (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL, title TEXT NOT NULL,
  done INTEGER DEFAULT 0, suggested INTEGER DEFAULT 0
)`)
try { db.exec('ALTER TABLE deliverables ADD COLUMN suggested INTEGER DEFAULT 0') } catch {}

const router = Router()
const list = (pid) => db.prepare('SELECT * FROM deliverables WHERE project_id = ? ORDER BY id').all(pid)
const add = (pid, title, suggested) => db.prepare('INSERT INTO deliverables (project_id, title, suggested) VALUES (?, ?, ?)').run(pid, title, suggested)

router.get('/:pid', (req, res) => res.json(list(req.params.pid)))

router.post('/:pid/generate', (req, res) => {
  const { pid } = req.params
  if (!list(pid).length) ['Requirements document', 'Page designs', 'Working build', 'Testing report'].forEach((t) => add(pid, t, 1))
  res.json(list(pid))
})

router.post('/:pid/ai', async (req, res) => {
  const { pid } = req.params
  const p = db.prepare('SELECT * FROM projects WHERE id = ?').get(pid)
  if (!p) return res.status(404).json({ error: 'Not found' })
  let chat = []
  try { chat = db.prepare("SELECT text FROM messages WHERE project_id = ? AND sender = 'user' ORDER BY id").all(pid) } catch {}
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
    db.prepare('DELETE FROM deliverables WHERE project_id = ? AND suggested = 1 AND done = 0').run(pid)
    const have = list(pid).map((d) => d.title.toLowerCase())
    titles.filter((t) => !have.includes(t.toLowerCase())).forEach((t) => add(pid, t, 1))
    res.json(list(pid))
  } catch (error) {
    console.error('Gemini error:', error.message)
    res.status(502).json({ error: 'AI request failed' })
  }
})

router.post('/:pid', (req, res) => {
  const title = String(req.body?.title ?? '').trim()
  if (!title) return res.status(400).json({ error: 'Title is required' })
  add(req.params.pid, title, 0)
  res.status(201).json(list(req.params.pid))
})

router.put('/:pid/:id', (req, res) => {
  const { pid, id } = req.params
  const item = db.prepare('SELECT * FROM deliverables WHERE id = ? AND project_id = ?').get(id, pid)
  if (!item) return res.status(404).json({ error: 'Not found' })
  const next = { ...item, ...req.body }
  db.prepare('UPDATE deliverables SET title = ?, done = ?, suggested = ? WHERE id = ?')
    .run(String(next.title).trim() || item.title, Number(next.done), Number(next.suggested), id)
  res.json(list(pid))
})

router.delete('/:pid/:id', (req, res) => {
  db.prepare('DELETE FROM deliverables WHERE id = ? AND project_id = ?').run(req.params.id, req.params.pid)
  res.json(list(req.params.pid))
})

export default router
