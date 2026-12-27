import express, { Router } from 'express'
import { basename } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { run } from './pg.js'

const bucket = () => createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY).storage.from('project-files')
const router = Router()

router.post('/:pid', express.raw({ type: () => true, limit: '5mb' }), async (req, res) => {
  if (!Buffer.isBuffer(req.body)) return res.status(400).json({ error: 'Empty file' })
  const name = Date.now() + '-' + String(req.query.name ?? 'file').replace(/[^\w.-]/g, '_').slice(-80)
  const { error } = await bucket().upload(name, req.body, { contentType: req.get('content-type') || 'application/octet-stream' })
  if (error) return res.status(502).json({ error: 'Upload failed' })
  await run("INSERT INTO posts (project_id, kind, text) VALUES (?, 'upload', ?)", req.params.pid, name)
  res.status(201).json({ name })
})

router.get('/:name', async (req, res) => {
  const name = basename(req.params.name)
  const { data, error } = await bucket().download(name)
  if (error) return res.status(404).json({ error: 'Not found' })
  res.attachment(name).send(Buffer.from(await data.arrayBuffer()))
})

export default router
