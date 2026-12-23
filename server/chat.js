import { Router } from 'express'
import db from './db.js'
import askGemini from './gemini.js'

db.exec(`CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  sender TEXT NOT NULL,
  text TEXT NOT NULL
)`)
try { db.exec('ALTER TABLE messages ADD COLUMN created TEXT') } catch {}

const router = Router()
const history = (id) => db.prepare('SELECT * FROM messages WHERE project_id = ? ORDER BY id').all(id)
const save = (id, sender, text) =>
  db.prepare("INSERT INTO messages (project_id, sender, text, created) VALUES (?, ?, ?, datetime('now'))").run(id, sender, text)

const style = {
  Client: 'Use simple words, avoid jargon, and focus on goals and needs.',
  Developer: 'Be technical: focus on scope, features, data, APIs and tech stack.',
  'Startup Owner': 'Focus on business goals, target users, budget, timeline and MVP scope.',
}

router.get('/:id', (req, res) => res.json(history(req.params.id)))

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM messages WHERE project_id = ?').run(req.params.id)
  res.json([])
})

router.put('/:id/:mid', (req, res) => {
  const text = String(req.body?.text ?? '').trim()
  if (!text) return res.status(400).json({ error: 'Invalid message' })
  db.prepare("UPDATE messages SET text = ? WHERE id = ? AND project_id = ? AND sender = 'user'").run(text, req.params.mid, req.params.id)
  res.json(history(req.params.id))
})

router.post('/:id', async (req, res) => {
  const { id } = req.params
  const { text, role = 'Client' } = req.body ?? {}
  if (!text?.trim()) return res.status(400).json({ error: 'Invalid message' })

  const contents = [...history(id), { sender: 'user', text: text.trim() }]
    .map((m) => ({ role: m.sender === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }))
  const system = `You help turn a project idea into a clear brief. The user is a ${role}. ${style[role] ?? ''} Reply in under 80 words, plain text, and ask one clarifying question.`

  try {
    const response = await askGemini('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents }),
    })
    const data = await response.json()
    const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('')
    if (!reply) throw new Error(data.error?.message ?? 'Empty reply')
    save(id, 'user', text.trim())
    save(id, 'ai', reply)
    res.status(201).json(history(id))
  } catch (error) {
    console.error('Gemini error:', error.message)
    save(id, 'user', text.trim())
    save(id, 'ai', 'Backup reply: I saved your details. Please check the project brief.')
    res.status(201).json(history(id))
  }
})

export default router

