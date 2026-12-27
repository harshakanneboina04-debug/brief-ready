import { Router } from 'express'
import { get, run } from './pg.js'

const styles = [
  [/restaurant|food/i, ['Menu', 'Cart', 'Order Tracking'], 'Warm orange and cream, large food photos', ['Menu highlights', 'Online ordering', 'Reviews', 'Opening hours']],
  [/shop|store|sell/i, ['Products', 'Cart', 'Checkout'], 'Clean white with one bold accent color', ['Featured products', 'Categories', 'Offers', 'Customer reviews']],
  [/school|college|course|learn/i, ['Courses', 'Lessons', 'My Progress'], 'Calm blue, clear readable text', ['Courses', 'Admissions', 'Faculty', 'Events and news']],
]

const router = Router()
const read = async (pid) => (await get('SELECT content FROM samples WHERE project_id = ?', pid))?.content ?? ''
const write = (pid, content) => run('INSERT INTO samples (project_id, content) VALUES (?, ?) ON CONFLICT (project_id) DO UPDATE SET content = excluded.content', pid, content)

router.get('/:pid', async (req, res) => res.json({ content: await read(req.params.pid) }))

router.post('/:pid/generate', async (req, res) => {
  const p = await get('SELECT * FROM projects WHERE id = ?', req.params.pid)
  if (!p) return res.status(404).json({ error: 'Project not found' })
  const match = styles.find(([pattern]) => pattern.test(`${p.name} ${p.description}`))
  const pages = ['Home', ...(match?.[1] ?? ['Features', 'Dashboard']), 'Profile', 'Contact']
  const sections = match?.[3] ?? ['Key features', 'How it works', 'Testimonials', 'Pricing']
  const content = [
    ['PAGE STRUCTURE', ...pages.map((page, i) => `${i + 1}. ${page}`)],
    ['HOME PAGE CONTENT', `Headline: Welcome to ${p.name}`, `Subtext: ${p.description || 'Add your short pitch here.'}`, 'Button: Get started'],
    ['WEBSITE SECTIONS', ...sections.map((s) => '- ' + s)],
    ['EXAMPLE LAYOUTS', 'Hero: large headline on the left, image on the right', 'Cards: three feature cards in one row', 'Footer: links, contact details and social icons'],
    ['DESIGN RECOMMENDATIONS', match?.[2] ?? 'Indigo and slate, rounded cards, plenty of space', 'Font: one clean sans-serif, large headings', 'Mobile: single column with a menu button'],
  ].map((s) => s.join('\n')).join('\n\n')
  await write(p.id, content)
  res.json({ content })
})

router.put('/:pid', async (req, res) => {
  const content = String(req.body?.content ?? '')
  await write(req.params.pid, content)
  res.json({ content })
})

export default router
