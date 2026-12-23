import { useEffect, useState } from 'react'

export default function Toast() {
  const [message, setMessage] = useState('')

  useEffect(() => {
    const original = window.fetch
    let timer
    const show = (text) => {
      clearTimeout(timer)
      setMessage(text)
      timer = setTimeout(() => setMessage(''), 2000)
    }
    window.fetch = async (url, options) => {
      try {
        const res = await original(url, options)
        if (!res.ok) show('Something went wrong')
        else if (options?.method && options.method !== 'GET') show('Saved successfully')
        return res
      } catch (error) {
        show('Cannot reach the server')
        throw error
      }
    }
    return () => { window.fetch = original; clearTimeout(timer) }
  }, [])

  if (!message) return null
  return <div className="fixed bottom-4 right-4 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">{message}</div>
}

