import { Router } from 'express'
import { all, run } from './pg.js'
import { NOW } from './projects.js'
import askGemini from './gemini.js'

const router = Router()
const history = (id) => all('SELECT * FROM messages WHERE project_id = ? ORDER BY id', id)
const save = (id, sender, text) =>
  run(`INSERT INTO messages (project_id, sender, text, created) VALUES (?, ?, ?, ${NOW})`, id, sender, text)

const style = {
  Client: 'Use simple words, avoid jargon, and focus on goals and needs.',
  Developer: 'Be technical: focus on scope, features, data, APIs and tech stack.',
  'Startup Owner': 'Focus on business goals, target users, budget, timeline and MVP scope.',
}

router.get('/:id', async (req, res) => res.json(await history(req.params.id)))

router.delete('/:id', async (req, res) => {
  await run('DELETE FROM messages WHERE project_id = ?', req.params.id)
  res.json([])
})

router.put('/:id/:mid', async (req, res) => {
  const text = String(req.body?.text ?? '').trim()
  if (!text) return res.status(400).json({ error: 'Invalid message' })
  await run("UPDATE messages SET text = ? WHERE id = ? AND project_id = ? AND sender = 'user'", text, req.params.mid, req.params.id)
  res.json(await history(req.params.id))
})

router.post('/:id', async (req, res) => {
  const { id } = req.params
  const { text, role = 'Client' } = req.body ?? {}
  if (!text?.trim()) return res.status(400).json({ error: 'Invalid message' })

  const contents = [...(await history(id)), { sender: 'user', text: text.trim() }]
    .map((m) => ({ role: m.sender === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }))
  const system = `You help turn a project idea into a clear brief. The user is a ${role}. ${style[role] ?? ''} Reply in under 80 words, plain text, and ask one clarifying question.`

  let reply
  try {
    const response = await askGemini('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents }),
    })
    const data = await response.json()
    reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('')
    if (!reply) throw new Error(data.error?.message ?? 'Empty reply')
  } catch (error) {
    console.error('Gemini error:', error.message)
    reply = 'Backup reply: I saved your details. Please check the project brief.'
  }
  await save(id, 'user', text.trim())
  await save(id, 'ai', reply)
  res.status(201).json(await history(id))
})

export default router
