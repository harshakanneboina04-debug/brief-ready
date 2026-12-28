import { get } from './pg.js'

export const roleFor = async (pid, uid) => {
  const p = await get('SELECT owner_id::text AS owner FROM projects WHERE id = ?', pid)
  if (!p) return null
  if (p.owner === uid) return 'Owner'
  return (await get('SELECT role FROM project_members WHERE project_id = ? AND user_id = ?', pid, uid))?.role ?? null
}

export default async function access(req, res, next) {
  if (!req.user) return next()
  const [area = '', id] = req.path.split('/').filter(Boolean).map((s) => decodeURIComponent(s).toLowerCase())
  if (!['projects', 'chat', 'requirements', 'deliverables', 'samples', 'tasks', 'shared', 'files', 'team', 'versions'].includes(area) || !id || (area === 'team' && id === 'join')) return next()
  if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid project' })
  const role = await roleFor(id, req.user.id)
  if (!role) return res.status(404).json({ error: 'Not found' })
  req.role = role
  const read = req.method === 'GET'
  const ownerOnly = !read && (area === 'team' || (area === 'projects' && req.method === 'DELETE'))
  const allowed = read || role === 'Owner' || (!ownerOnly && (role === 'Developer' || (role === 'Client' && ['chat', 'requirements', 'shared', 'versions'].includes(area))))
  if (!allowed) return res.status(403).json({ error: 'Your role cannot do this' })
  next()
}
