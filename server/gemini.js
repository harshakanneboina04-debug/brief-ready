const attempts = [
  ['gemini-3.1-flash-lite', 0],
  ['gemini-3.1-flash-lite', 3000],
  ['gemini-3.5-flash', 0],
  ['gemini-3.6-flash', 0],
]

export default async function askGemini(url, options) {
  for (const [model, pause] of attempts) {
    await new Promise((done) => setTimeout(done, pause))
    const start = Date.now()
    const seconds = () => ((Date.now() - start) / 1000).toFixed(1) + 's'
    try {
      const response = await fetch(url.replace(/models\/[^:]+/, 'models/' + model), { ...options, signal: AbortSignal.timeout(25000) })
      console.log(model, response.status, seconds())
      if (![404, 429, 500, 503].includes(response.status)) return response
    } catch (error) {
      console.log(model, error.name, seconds())
    }
  }
  const questions = ['Who will use this product?', 'What are the three most important features?', 'Should it be a website, a mobile app, or both?', 'What is your budget and deadline?']
  const asked = JSON.parse(options.body).contents.filter((m) => m.role === 'user').length
  const text = '(Backup reply: AI is busy) ' + questions[(asked - 1) % questions.length]
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }))
}

