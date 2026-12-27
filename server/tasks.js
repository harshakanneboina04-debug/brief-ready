import { Router } from 'express'
import { all, get, run } from './pg.js'
import { NOW } from './projects.js'

const roadmap = [
  ['1. Planning', 'Confirm requirements'], ['1. Planning', 'Write project scope'],
  ['2. UI Design', 'Design wireframes'], ['2. UI Design', 'Create colour palette and components'],
  ['3. Development', 'Build frontend screens'], ['3. Development', 'Build API and database'],
  ['4. Testing', 'Test on mobile and desktop'], ['4. Testing', 'Fix bugs and deploy'],
]
const suggestions = [
  ['Frontend', 'React'], ['Frontend', 'Tailwind CSS'], ['Backend', 'Node.js with Express'],
  ['Database', 'PostgreSQL (Supabase)'], ['API', 'REST API'], ['Tools', 'Git and GitHub'], ['Tools', 'VS Code'],
]

const router = Router()
const list = (pid) => all('SELECT * FROM tasks WHERE project_id = ? ORDER BY phase, id', pid)
const add = (pid, phase, title) => run('INSERT INTO tasks (project_id, phase, title) VALUES (?, ?, ?)', pid, phase, title)
const techList = (pid) => all('SELECT * FROM tech WHERE project_id = ? ORDER BY id', pid)
const updates = (pid) => all('SELECT * FROM stage_updates WHERE project_id = ? ORDER BY id DESC', pid)

router.get('/:pid', async (req, res) => res.json(await list(req.params.pid)))

router.get('/:pid/tech', async (req, res) => res.json(await techList(req.params.pid)))

router.post('/:pid/tech/generate', async (req, res) => {
  const { pid } = req.params
  if (!(await techList(pid)).length) {
    for (const [c, n] of suggestions) await run('INSERT INTO tech (project_id, category, name) VALUES (?, ?, ?)', pid, c, n)
  }
  res.json(await techList(pid))
})

router.put('/:pid/tech/:id', async (req, res) => {
  const { pid, id } = req.params
  await run('UPDATE tech SET approved = ? WHERE id = ? AND project_id = ?', req.body?.approved ? 1 : 0, id, pid)
  res.json(await techList(pid))
})

router.get('/:pid/stage', async (req, res) => res.json(await updates(req.params.pid)))

router.put('/:pid/stage', async (req, res) => {
  const stage = String(req.body?.stage ?? '').trim()
  if (!stage) return res.status(400).json({ error: 'Stage is required' })
  const note = String(req.body?.note ?? '').trim()
  await run(`INSERT INTO stage_updates (project_id, stage, note, created) VALUES (?, ?, ?, ${NOW})`, req.params.pid, stage, note)
  res.json(await updates(req.params.pid))
})

router.post('/:pid', async (req, res) => {
  const title = String(req.body?.title ?? '').trim()
  if (!title) return res.status(400).json({ error: 'Title is required' })
  await add(req.params.pid, String(req.body?.phase || '3. Development'), title)
  res.status(201).json(await list(req.params.pid))
})

router.post('/:pid/generate', async (req, res) => {
  const { pid } = req.params
  if (!(await list(pid)).length) {
    for (const [phase, title] of roadmap) await add(pid, phase, title)
  }
  res.json(await list(pid))
})

router.put('/:pid/:id', async (req, res) => {
  const { pid, id } = req.params
  const task = await get('SELECT * FROM tasks WHERE id = ? AND project_id = ?', id, pid)
  if (!task) return res.status(404).json({ error: 'Not found' })
  const { title, assignee, status, priority } = { ...task, ...req.body }
  await run('UPDATE tasks SET title = ?, assignee = ?, status = ?, priority = ? WHERE id = ?', title, assignee, status, priority, id)
  res.json(await list(pid))
})

router.delete('/:pid/:id', async (req, res) => {
  const { pid, id } = req.params
  await run('DELETE FROM tasks WHERE id = ? AND project_id = ?', id, pid)
  res.json(await list(pid))
})

export default router
