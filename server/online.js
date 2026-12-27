import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'

const dist = fileURLToPath(new URL('../dist', import.meta.url))

export default function online(app) {
  app.use('/api', express.json({ limit: '1mb' }))
  app.use(express.static(dist))
  app.use((req, res, next) => (req.method === 'GET' && !req.path.startsWith('/api') && existsSync(dist + '/index.html') ? res.sendFile(dist + '/index.html') : next()))
}
