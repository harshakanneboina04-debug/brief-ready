import useLive from '../useLive'
import { createContext, useContext, useEffect, useState } from 'react'

const Ctx = createContext(null)
export const useProjects = () => useContext(Ctx)

export function ProjectProvider({ children }) {
  const [projects, setProjects] = useState([])
  const [activeId, setId] = useState(() => Number(localStorage.getItem('activeProject')) || null)
  const [error, setError] = useState('')

  const call = async (path = '', method = 'GET', body) => {
    try {
      const res = await fetch('/api/projects' + path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      setError('')
      return await res.json()
    } catch { setError('Could not reach the backend.'); return null }
  }
  const refresh = async () => {
    const data = await call()
    if (data) setProjects(data)
    return data
  }
  useEffect(() => { refresh() }, [])
  useLive(refresh, 5000)

  const setActiveId = (id) => { localStorage.setItem('activeProject', String(id)); setId(id) }
  const createProject = async (data) => {
    const p = await call('', 'POST', data)
    if (p) { setActiveId(p.id); await refresh() }
    return p
  }
  const updateProject = async (id, data) => {
    const p = await call('/' + id, 'PUT', data)
    if (p) await refresh()
    return p
  }
  const deleteProject = async (id) => {
    const r = await call('/' + id, 'DELETE')
    if (r) await refresh()
    return !!r
  }

  const active = projects.find((p) => p.id === activeId) ?? projects[0] ?? null
  return (
    <Ctx.Provider value={{ projects, active, setActiveId, createProject, updateProject, deleteProject, refresh, error }}>
      {children}
    </Ctx.Provider>
  )
}
