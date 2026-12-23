import { Router } from 'express'
import db from './db.js'

db.exec(`CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  phase TEXT, title TEXT NOT NULL,
  assignee TEXT DEFAULT '', status TEXT DEFAULT 'To do'
)`)
try { db.exec("ALTER TABLE tasks ADD COLUMN priority TEXT DEFAULT 'Medium'") } catch {}
db.exec(`CREATE TABLE IF NOT EXISTS tech (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  category TEXT, name TEXT, approved INTEGER DEFAULT 0
)`)

const roadmap = [
  ['1. Planning', 'Confirm requirements'], ['1. Planning', 'Write project scope'],
  ['2. UI Design', 'Design wireframes'], ['2. UI Design', 'Create colour palette and components'],
  ['3. Development', 'Build frontend screens'], ['3. Development', 'Build API and database'],
  ['4. Testing', 'Test on mobile and desktop'], ['4. Testing', 'Fix bugs and deploy'],
]
const suggestions = [
  ['Frontend', 'React'], ['Frontend', 'Tailwind CSS'], ['Backend', 'Node.js with Express'],
  ['Database', 'SQLite'], ['API', 'REST API'], ['Tools', 'Git and GitHub'], ['Tools', 'VS Code'],
]

const router = Router()
const list = (pid) => db.prepare('SELECT * FROM tasks WHERE project_id = ? ORDER BY phase, id').all(pid)
const add = (pid, phase, title) => db.prepare('INSERT INTO tasks (project_id, phase, title) VALUES (?, ?, ?)').run(pid, phase, title)
const techList = (pid) => db.prepare('SELECT * FROM tech WHERE project_id = ? ORDER BY id').all(pid)

router.get('/:pid', (req, res) => res.json(list(req.params.pid)))

router.get('/:pid/tech', (req, res) => res.json(techList(req.params.pid)))

router.post('/:pid/tech/generate', (req, res) => {
  const { pid } = req.params
  if (!techList(pid).length) suggestions.forEach(([c, n]) => db.prepare('INSERT INTO tech (project_id, category, name) VALUES (?, ?, ?)').run(pid, c, n))
  res.json(techList(pid))
})

router.put('/:pid/tech/:id', (req, res) => {
  const { pid, id } = req.params
  db.prepare('UPDATE tech SET approved = ? WHERE id = ? AND project_id = ?').run(req.body?.approved ? 1 : 0, id, pid)
  res.json(techList(pid))
})

db.exec(`CREATE TABLE IF NOT EXISTS stage_updates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  stage TEXT, note TEXT, created TEXT
)`)
const updates = (pid) => db.prepare('SELECT * FROM stage_updates WHERE project_id = ? ORDER BY id DESC').all(pid)

router.get('/:pid/stage', (req, res) => res.json(updates(req.params.pid)))

router.put('/:pid/stage', (req, res) => {
  const stage = String(req.body?.stage ?? '').trim()
  if (!stage) return res.status(400).json({ error: 'Stage is required' })
  const note = String(req.body?.note ?? '').trim()
  db.prepare("INSERT INTO stage_updates (project_id, stage, note, created) VALUES (?, ?, ?, datetime('now'))").run(req.params.pid, stage, note)
  res.json(updates(req.params.pid))
})

router.post('/:pid', (req, res) => {
  const title = String(req.body?.title ?? '').trim()
  if (!title) return res.status(400).json({ error: 'Title is required' })
  add(req.params.pid, String(req.body?.phase || '3. Development'), title)
  res.status(201).json(list(req.params.pid))
})

router.post('/:pid/generate', (req, res) => {
  const { pid } = req.params
  if (!list(pid).length) roadmap.forEach(([phase, title]) => add(pid, phase, title))
  res.json(list(pid))
})

router.put('/:pid/:id', (req, res) => {
  const { pid, id } = req.params
  const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND project_id = ?').get(id, pid)
  if (!task) return res.status(404).json({ error: 'Not found' })
  const { title, assignee, status, priority } = { ...task, ...req.body }
  db.prepare('UPDATE tasks SET title = ?, assignee = ?, status = ?, priority = ? WHERE id = ?').run(title, assignee, status, priority, id)
  res.json(list(pid))
})

router.delete('/:pid/:id', (req, res) => {
  const { pid, id } = req.params
  db.prepare('DELETE FROM tasks WHERE id = ? AND project_id = ?').run(id, pid)
  res.json(list(pid))
})

export default router

