import express, { Router } from 'express'
import { all, get, run } from './pg.js'

const router = Router()
const list = (pid) => all('SELECT * FROM posts WHERE project_id = ? ORDER BY id', pid)

router.get('/:pid/state/:key', async (req, res) => {
  const row = await get('SELECT value FROM project_state WHERE project_id = ? AND key = ?', req.params.pid, req.params.key)
  res.json({ value: row?.value ?? null })
})

router.put('/:pid/state/:key', express.text({ limit: '6mb' }), async (req, res) => {
  const value = typeof req.body === 'string' ? req.body : ''
  await run('INSERT INTO project_state (project_id, key, value) VALUES (?, ?, ?) ON CONFLICT (project_id, key) DO UPDATE SET value = excluded.value', req.params.pid, req.params.key, value)
  res.json({ ok: true })
})

router.delete('/:pid/state/:key', async (req, res) => {
  await run('DELETE FROM project_state WHERE project_id = ? AND key = ?', req.params.pid, req.params.key)
  res.json({ ok: true })
})

router.get('/:pid', async (req, res) => res.json(await list(req.params.pid)))

router.post('/:pid', async (req, res) => {
  const { text, kind = 'comment', parentId = null } = req.body ?? {}
  if (!text?.trim()) return res.status(400).json({ error: 'Text is required' })
  await run('INSERT INTO posts (project_id, parent_id, kind, text) VALUES (?, ?, ?, ?)', req.params.pid, parentId, kind, text.trim())
  res.status(201).json(await list(req.params.pid))
})

export default router
