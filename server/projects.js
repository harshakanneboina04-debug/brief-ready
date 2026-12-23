import { Router } from 'express'
import { unlinkSync } from 'node:fs'
import { join, basename } from 'node:path'
import db from './db.js'
import { analyse } from './requirements.js'

db.exec(`CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT ''
)`)
for (const col of ['created_on TEXT', 'modified_on TEXT', "perspective TEXT DEFAULT 'Client'"]) {
  try { db.exec('ALTER TABLE projects ADD COLUMN ' + col) } catch {}
}
db.exec("UPDATE projects SET created_on = datetime('now') WHERE created_on IS NULL")
db.exec('UPDATE projects SET modified_on = created_on WHERE modified_on IS NULL')

const perspectives = ['Client', 'Developer', 'Startup Owner']
const REQUIREMENTS = 8
const n = (sql, id) => { try { return Number(db.prepare(sql).get(id).n) } catch { return 0 } }
const first = (sql, id) => { try { return db.prepare(sql).get(id) } catch { return undefined } }

const summary = (p) => {
  const confirmed = analyse(p.id).filter((i) => i.status === 'Confirmed').length
  const deliverables = n('SELECT COUNT(*) n FROM deliverables WHERE project_id = ?', p.id)
  const deliverablesDone = n('SELECT COUNT(*) n FROM deliverables WHERE project_id = ? AND done = 1', p.id)
  const tasks = n('SELECT COUNT(*) n FROM tasks WHERE project_id = ?', p.id)
  const tasksDone = n("SELECT COUNT(*) n FROM tasks WHERE project_id = ? AND status = 'Done'", p.id)
  const parts = [confirmed / REQUIREMENTS, deliverables ? deliverablesDone / deliverables : 0, tasks ? tasksDone / tasks : 0]
  const progress = Math.round((parts[0] + parts[1] + parts[2]) / 3 * 100)
  const stage = (
    first('SELECT stage FROM stage_updates WHERE project_id = ? ORDER BY id DESC', p.id)?.stage ??
    first("SELECT phase FROM tasks WHERE project_id = ? AND status != 'Done' ORDER BY phase, id", p.id)?.phase ??
    'Not started'
  ).replace(/^\d+\.\s*/, '')
  const status = progress >= 100 ? 'Completed' : progress === 0 ? 'Not started' : 'In progress'
  return { progress, stage, status }
}
const one = (id) => {
  const p = db.prepare('SELECT * FROM projects WHERE id = ?').get(id)
  return p && { ...p, ...summary(p) }
}

export const touch = (req, res, next) => {
  const m = req.method !== 'GET' && req.path.match(/^\/(chat|requirements|deliverables|samples|tasks|shared|files)\/(\d+)/)
  if (m) {
    res.on('finish', () => {
      if (res.statusCode < 400) {
        try { db.prepare("UPDATE projects SET modified_on = datetime('now') WHERE id = ?").run(m[2]) } catch {}
      }
    })
  }
  next()
}

const router = Router()

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM projects ORDER BY id DESC').all()
  res.json(rows.map((p) => ({ ...p, ...summary(p) })))
})

router.post('/', (req, res) => {
  const name = String(req.body?.name ?? '').trim()
  if (!name) return res.status(400).json({ error: 'Name is required' })
  const description = String(req.body?.description ?? '').trim()
  const perspective = perspectives.includes(req.body?.perspective) ? req.body.perspective : 'Client'
  const { lastInsertRowid } = db.prepare(
    "INSERT INTO projects (name, description, perspective, created_on, modified_on) VALUES (?, ?, ?, datetime('now'), datetime('now'))"
  ).run(name, description, perspective)
  res.status(201).json(one(Number(lastInsertRowid)))
})

router.put('/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id)
  if (!p) return res.status(404).json({ error: 'Not found' })
  const name = String(req.body?.name ?? p.name).trim() || p.name
  const description = String(req.body?.description ?? p.description ?? '').trim()
  const perspective = perspectives.includes(req.body?.perspective) ? req.body.perspective : (p.perspective ?? 'Client')
  db.prepare("UPDATE projects SET name = ?, description = ?, perspective = ?, modified_on = datetime('now') WHERE id = ?")
    .run(name, description, perspective, req.params.id)
  res.json(one(req.params.id))
})

router.delete('/:id', (req, res) => {
  const { id } = req.params
  try {
    const files = db.prepare("SELECT text FROM posts WHERE project_id = ? AND kind = 'upload'").all(id)
    for (const f of files) {
      try { unlinkSync(join(import.meta.dirname, 'uploads', basename(f.text))) } catch {}
    }
  } catch {}
  for (const table of ['messages', 'answers', 'deliverables', 'samples', 'tasks', 'tech', 'stage_updates', 'posts']) {
    try { db.prepare(`DELETE FROM ${table} WHERE project_id = ?`).run(id) } catch {}
  }
  db.prepare('DELETE FROM projects WHERE id = ?').run(id)
  res.json({ ok: true })
})

export default router

