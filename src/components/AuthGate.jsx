import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY)

const plainFetch = window.fetch.bind(window)
window.fetch = async (url, options = {}) => {
  if (typeof url !== 'string' || !url.startsWith('/api/')) return plainFetch(url, options)
  const { data } = await supabase.auth.getSession()
  const headers = new Headers(options.headers)
  if (data.session) headers.set('Authorization', 'Bearer ' + data.session.access_token)
  return plainFetch(url, { ...options, headers })
}

const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2'

export default function AuthGate({ children }) {
  const [session, setSession] = useState(undefined)
  const [isNew, setIsNew] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setNote('')
    const login = { email, password }
    const { data, error } = isNew ? await supabase.auth.signUp(login) : await supabase.auth.signInWithPassword(login)
    if (error) setNote(error.message)
    else if (!data.session) setNote('Check your email to confirm your account.')
    setBusy(false)
  }

  if (session === undefined) return <p className="p-6">Loading...</p>
  if (session) return (
    <>
      {children}
      <button className="fixed bottom-3 right-3 rounded-lg bg-slate-800 px-3 py-1 text-sm text-white" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </>
  )
  return (
    <form onSubmit={submit} className="mx-auto mt-24 max-w-sm space-y-3 p-4">
      <h1 className="text-2xl font-bold">BRIEF-READY</h1>
      <p>{isNew ? 'Create your account' : 'Sign in to continue'}</p>
      <input className={input} type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className={input} type="password" required minLength={6} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="w-full rounded-xl bg-teal-600 py-2 text-white" disabled={busy}>{busy ? 'Please wait...' : isNew ? 'Sign up' : 'Sign in'}</button>
      <button type="button" className="text-sm text-teal-600" onClick={() => { setIsNew(!isNew); setNote('') }}>{isNew ? 'I already have an account' : 'Create an account'}</button>
      <div className="space-y-2 rounded-xl border border-slate-300 p-3 text-sm">
        <p>Demo account: demo@briefready.app / DemoPass2026</p>
        <button type="button" disabled={busy} className="w-full rounded-xl bg-slate-800 py-2 text-white" onClick={async () => { setBusy(true); setNote(''); const { error } = await supabase.auth.signInWithPassword({ email: 'demo@briefready.app', password: 'DemoPass2026' }); if (error) setNote(error.message); setBusy(false) }}>Sign in as demo</button>
      </div>
      <p className="text-sm text-red-600">{note}</p>
    </form>
  )
}
