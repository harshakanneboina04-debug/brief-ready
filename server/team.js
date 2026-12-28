import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { all, get, run } from './pg.js'

const router = Router()

router.post('/join', async (req, res) => {
  const invite = await get('SELECT * FROM project_invites WHERE token = ?', String(req.body?.token ?? ''))
  if (!invite) return res.status(404).json({ error: 'Invite not found' })
  await run('INSERT INTO project_members (project_id, user_id, email, role) VALUES (?, ?, ?, ?) ON CONFLICT (project_id, user_id) DO UPDATE SET role = excluded.role', invite.project_id, req.user.id, req.user.email, invite.role)
  res.json({ projectId: Number(invite.project_id) })
})

router.get('/:pid', async (req, res) => res.json({ role: req.role, members: await all('SELECT email, role FROM project_members WHERE project_id = ? ORDER BY email', req.params.pid) }))

router.post('/:pid/invite', async (req, res) => {
  const role = ['Developer', 'Client', 'Viewer'].includes(req.body?.role) ? req.body.role : 'Viewer'
  const token = randomUUID()
  await run('INSERT INTO project_invites (token, project_id, role) VALUES (?, ?, ?)', token, req.params.pid, role)
  res.status(201).json({ token, role })
})

export default router
