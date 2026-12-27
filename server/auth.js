import { createClient } from '@supabase/supabase-js'

let client
export default async function auth(req, res, next) {
  if (req.method === 'GET' && (req.path === '/health' || req.path.startsWith('/files/'))) return next()
  const token = (req.get('authorization') || '').replace(/^Bearer /, '')
  client ??= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY)
  const { data } = token ? await client.auth.getUser(token) : { data: {} }
  if (!data?.user) return res.status(401).json({ error: 'Please sign in' })
  req.user = data.user
  next()
}
