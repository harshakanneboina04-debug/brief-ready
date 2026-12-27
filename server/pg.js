import pg from 'pg'

try { process.loadEnvFile(new URL('./.env', import.meta.url)) } catch {}
pg.types.setTypeParser(20, Number)

// Encrypted connection; certificate checking is off for now
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 })
const query = (sql, args) => {
  let i = 0
  return pool.query(sql.replace(/\?/g, () => '$' + ++i), args)
}

export const all = async (sql, ...args) => (await query(sql, args)).rows
export const get = async (sql, ...args) => (await query(sql, args)).rows[0]
export const run = async (sql, ...args) => (await query(sql, args)).rowCount
