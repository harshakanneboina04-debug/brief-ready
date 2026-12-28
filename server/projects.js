import { Router } from 'express'
import { createClient } from '@supabase/supabase-js'
import { all, get, run } from './pg.js'
import { analyse } from './requirements.js'

export const NOW = "to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI:SS')"
const perspectives = ['Client', 'Developer', 'Startup Owner']
const REQUIREMENTS = 8
const count = async (sql, id) => Number((await get(sql, id)).n)

const summary = async (p) => {
  const [items, deliverables, deliverablesDone, tasks, tasksDone, update, next] = await Promise.all([
    analyse(p.id),
    count('SELECT COUNT(*) n FROM deliverables WHERE project_id = ?', p.id),
    count('SELECT COUNT(*) n FROM deliverables WHERE project_id = ? AND done = 1', p.id),
    count('SELECT COUNT(*) n FROM tasks WHERE project_id = ?', p.id),
    count("SELECT COUNT(*) n FROM tasks WHERE project_id = ? AND status = 'Done'", p.id),
    get('SELECT stage FROM stage_updates WHERE project_id = ? ORDER BY id DESC LIMIT 1', p.id),
    get("SELECT phase FROM tasks WHERE project_id = ? AND status != 'Done' ORDER BY phase, id LIMIT 1", p.id),
  ])
  const confirmed = items.filter((i) => i.status === 'Confirmed').length
  const parts = [confirmed / REQUIREMENTS, deliverables ? deliverablesDone / deliverables : 0, tasks ? tasksDone / tasks : 0]
  const progress = Math.round((parts[0] + parts[1] + parts[2]) / 3 * 100)
  const stage = (update?.stage ?? next?.phase ?? 'Not started').replace(/^\d+\.\s*/, '')
  const status = progress >= 100 ? 'Completed' : progress === 0 ? 'Not started' : 'In progress'
  return { progress, stage, status }
}
const one = async (id) => {
  const p = await get('SELECT * FROM projects WHERE id = ?', id)
  return p && { ...p, ...(await summary(p)) }
}

export const touch = (req, res, next) => {
  const m = req.method !== 'GET' && req.path.match(/^\/(chat|requirements|deliverables|samples|tasks|shared|files)\/(\d+)/)
  if (m) {
    res.on('finish', () => {
      if (res.statusCode < 400) run(`UPDATE projects SET modified_on = ${NOW} WHERE id = ?`, m[2]).catch(() => {})
    })
  }
  next()
}

const router = Router()

router.get('/', async (req, res) => {
  const rows = await all('SELECT * FROM projects WHERE owner_id::text = ? OR id IN (SELECT project_id FROM project_members WHERE user_id = ?) ORDER BY id DESC', req.user.id, req.user.id)
  res.json(await Promise.all(rows.map(async (p) => ({ ...p, ...(await summary(p)) }))))
})

router.post('/', async (req, res) => {
  const name = String(req.body?.name ?? '').trim()
  if (!name) return res.status(400).json({ error: 'Name is required' })
  const description = String(req.body?.description ?? '').trim()
  const perspective = perspectives.includes(req.body?.perspective) ? req.body.perspective : 'Client'
  const { id } = await get(
    `INSERT INTO projects (name, description, perspective, owner_id, created_on, modified_on) VALUES (?, ?, ?, ?, ${NOW}, ${NOW}) RETURNING id`,
    name, description, perspective, req.user.id)
  res.status(201).json(await one(id))
})

router.put('/:id', async (req, res) => {
  const p = await get('SELECT * FROM projects WHERE id = ?', req.params.id)
  if (!p) return res.status(404).json({ error: 'Not found' })
  const name = String(req.body?.name ?? p.name).trim() || p.name
  const description = String(req.body?.description ?? p.description ?? '').trim()
  const perspective = perspectives.includes(req.body?.perspective) ? req.body.perspective : (p.perspective ?? 'Client')
  await run(`UPDATE projects SET name = ?, description = ?, perspective = ?, modified_on = ${NOW} WHERE id = ?`,
    name, description, perspective, req.params.id)
  res.json(await one(req.params.id))
})

router.delete('/:id', async (req, res) => {
  const uploads = await all("SELECT text FROM posts WHERE project_id = ? AND kind = 'upload'", req.params.id)
  if (uploads.length) {
    const storage = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY).storage.from('project-files')
    await storage.remove(uploads.map((f) => f.text))
  }
  await run('DELETE FROM projects WHERE id = ?', req.params.id)
  res.json({ ok: true })
})

export default router
