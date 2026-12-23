import askGemini from './gemini.js'

const basic = { Frontend: 'React with Tailwind CSS', Backend: 'Node.js with Express', Database: 'SQLite', Tools: 'Git, GitHub, Render' }

export default function suggest(app) {
  app.post('/api/suggest', async (req, res) => {
    try {
      const prompt = 'Suggest a tech stack. Return a JSON object with short string values for Frontend, Backend, Database and Tools. Project: ' + String(req.body?.text ?? '').slice(0, 2000)
      const response = await askGemini('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
      })
      const found = JSON.parse((await response.json()).candidates[0].content.parts[0].text)
      const stack = Object.fromEntries(Object.keys(basic).map((k) => [k, String(found[k] ?? basic[k])]))
      res.json({ ai: true, stack })
    } catch {
      res.json({ ai: false, stack: basic })
    }
  })
}
