import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { current, forDevice } from './db.js'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const find = (req) => /(?:^|; )device=([0-9a-f-]{36})/.exec(req.headers.cookie ?? '')?.[1]

export default function online(app) {
  app.use((req, res, next) => {
    req.device = find(req)
    if (!req.device) {
      req.device = randomUUID()
      res.append('Set-Cookie', `device=${req.device}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`)
    }
    next()
  })
  app.use('/api', express.json({ limit: '1mb' }), (req, res, next) => current.run(forDevice(req.device), next))
  app.use(express.static(dist))
  app.use((req, res, next) => (req.method === 'GET' && !req.path.startsWith('/api') && existsSync(dist + '/index.html') ? res.sendFile(dist + '/index.html') : next()))
}
