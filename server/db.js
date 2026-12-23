import { AsyncLocalStorage } from 'node:async_hooks'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import main from './db-main.js'

export const current = new AsyncLocalStorage()
const folder = fileURLToPath(new URL('./devices/', import.meta.url))
mkdirSync(folder, { recursive: true })
const open = new Map()

export function forDevice(id) {
  if (!open.has(id)) {
    const db = new main.constructor(folder + id + '.db')
    const schema = main.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type = 'table' DESC").all()
    for (const { sql } of schema) db.exec(sql.replace(/^CREATE (UNIQUE )?(TABLE|INDEX|TRIGGER|VIEW) /i, '$&IF NOT EXISTS '))
    open.set(id, db)
  }
  return open.get(id)
}

export default new Proxy({}, {
  get(_, prop) {
    const db = current.getStore() ?? main
    const value = db[prop]
    return typeof value === 'function' ? value.bind(db) : value
  },
})
