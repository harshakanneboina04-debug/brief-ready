import express, { Router } from 'express'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, basename } from 'node:path'
import db from './db.js'

const dir = join(import.meta.dirname, 'uploads')
mkdirSync(dir, { recursive: true })
const router = Router()

router.post('/:pid', express.raw({ type: () => true, limit: '5mb' }), (req, res) => {
  if (!Buffer.isBuffer(req.body)) return res.status(400).json({ error: 'Empty file' })
  const name = Date.now() + '-' + String(req.query.name ?? 'file').replace(/[^\w.-]/g, '_').slice(-80)
  writeFileSync(join(dir, name), req.body)
  db.prepare("INSERT INTO posts (project_id, kind, text) VALUES (?, 'upload', ?)").run(req.params.pid, name)
  res.status(201).json({ name })
})

router.get('/:name', (req, res) => res.download(join(dir, basename(req.params.name))))

export default router
