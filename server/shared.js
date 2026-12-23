import { Router } from 'express'
import db from './db.js'

db.exec(`CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  parent_id INTEGER,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
)`)

const router = Router()
const list = (pid) => db.prepare('SELECT * FROM posts WHERE project_id = ? ORDER BY id').all(pid)

router.get('/:pid', (req, res) => res.json(list(req.params.pid)))

router.post('/:pid', (req, res) => {
  const { text, kind = 'comment', parentId = null } = req.body ?? {}
  if (!text?.trim()) return res.status(400).json({ error: 'Text is required' })
  db.prepare('INSERT INTO posts (project_id, parent_id, kind, text) VALUES (?, ?, ?, ?)')
    .run(req.params.pid, parentId, kind, text.trim())
  res.status(201).json(list(req.params.pid))
})

export default router
