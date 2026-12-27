import { Router } from 'express'
import { all, get, run } from './pg.js'

// key, label, question, clear words, vague words, suggestions
const items = [
  ['type', 'Project type', 'What are you building?', /\b((college|school|restaurant|bakery|portfolio|e-?commerce|hospital|gym|hotel|business) (website|app|shop|store|system)|online (shop|store))\b/gi, /website|app|system|project/i, ['College website', 'Online shop', 'Mobile app']],
  ['users', 'Target users', 'Who will use it?', /\b(students?|faculty|teachers?|customers?|patients?|staff|admins?|visitors?|parents)\b/gi, /users?|people|clients?|everyone/i, ['General public', 'Business staff', 'Students']],
  ['features', 'Required features', 'What must it do?', /\b(log ?in|sign ?up|payments?|booking|online ordering|search|admin (panel|dashboard)|cart|gallery|contact form|(student|faculty|course) (details|profiles))\b/gi, /features?|functions?/i, ['Login', 'Online ordering', 'Admin dashboard']],
  ['design', 'Design style', 'What should it look like?', /\b(minimal|clean|colou?rful|bold|formal|professional|simple|dark theme|light theme)\b/gi, /modern|design|stylish|beautiful|attractive|nice/i, ['Minimal and clean', 'Bold and colorful', 'Formal']],
  ['timeline', 'Delivery time', 'When do you need it?', /\b(\d+|one|two|three|four|six) ?(days?|weeks?|months?)\b/gi, /quick|soon|fast|urgent|asap|deadline/i, ['Two weeks', '1 month', '3 months']],
  ['pages', 'Number of pages', 'How many pages do you need?', /\b\d+( to \d+)? pages?\b/gi, /pages?/i, ['1 to 5', '6 to 10', 'More than 10']],
  ['platform', 'Platform', 'Where should it run?', /\b(website|web app|mobile app|android|ios)\b/gi, /\bapp\b|online|platform/i, ['Website', 'Mobile app', 'Both']],
  ['budget', 'Budget', 'What is your budget?', /(\u20B9|\$|\brs\.? ?|\binr ?)\d[\d,]*|\b\d[\d,]* ?(rupees|inr|dollars|lakhs?)\b/gi, /budget|cost|price|cheap|affordable/i, ['Under 10,000 rupees', '10,000 to 50,000 rupees', 'Flexible']],
]

export const analyse = async (id) => {
  const [project, chat, answers] = await Promise.all([
    get('SELECT description FROM projects WHERE id = ?', id),
    all("SELECT text FROM messages WHERE project_id = ? AND sender = 'user' ORDER BY id", id),
    all('SELECT key, answer FROM answers WHERE project_id = ?', id),
  ])
  const text = [project?.description ?? '', ...chat.map((m) => m.text)].join('\n')
  const sentences = text.split(/[.!?\n]+/)
  return items.map(([key, label, question, clear, vague, suggestions]) => {
    const saved = answers.find((a) => a.key === key)?.answer ?? ''
    const found = [...new Set([...text.matchAll(clear)].map((m) => m[0].toLowerCase()))]
    const detected = ['users', 'features', 'design'].includes(key) ? found.join(', ') : (found.at(-1) ?? '')
    const answer = saved || detected
    const statement = sentences.find((s) => vague.test(s))?.trim() ?? ''
    const status = answer ? 'Confirmed' : statement ? 'Unclear' : 'Missing'
    const reason = statement ? `${label} is not specific yet.` : `Nothing has been said about ${label.toLowerCase()}.`
    return { key, label, question, suggestions, answer, status, statement, reason }
  })
}

const router = Router()
router.get('/:id', async (req, res) => res.json(await analyse(req.params.id)))
router.put('/:id/:key', async (req, res) => {
  const { id, key } = req.params
  await run('INSERT INTO answers (project_id, key, answer) VALUES (?, ?, ?) ON CONFLICT (project_id, key) DO UPDATE SET answer = excluded.answer', id, key, String(req.body?.answer ?? '').trim())
  res.json(await analyse(id))
})

export default router
