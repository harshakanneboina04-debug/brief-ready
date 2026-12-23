import PageIntro from '../components/PageIntro'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, MessageSquare, FileText, Code2, Users, Activity, FolderKanban, FolderPlus, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'

const links = [
  ['/', 'Home', LayoutDashboard], ['/projects?new=1', 'Create Project', FolderPlus], ['/projects', 'My Projects', FolderKanban],
  ['/chat', 'AI Chat', MessageSquare], ['/brief', 'Project Brief', FileText], ['/developer', 'Developer Workspace', Code2],
  ['/shared', 'Shared Workspace', Users], ['/tracking', 'Project Progress', Activity],
]

export default function Sidebar({ open, onClose }) {
  const { pathname, search } = useLocation()
  const [min, setMin] = useState(() => localStorage.getItem('navMin') === '1')
  useEffect(() => { document.body.classList.toggle('nav-min', min); localStorage.setItem('navMin', min ? '1' : '0') }, [min])
  const current = pathname === '/projects' ? pathname + search : pathname
  return (
    <>
      <PageIntro />
      {open && <div className="fixed inset-0 z-30 bg-slate-900/60 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto border-r border-slate-200 transition-all duration-200 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between px-5">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="BRIEF-READY logo" className="h-9 w-9 shrink-0" />
            <span className="nav-label text-lg font-bold">BRIEF-READY</span>
          </div>
          <button className="lg:hidden" aria-label="Close menu" onClick={onClose}><X size={20} /></button>
        </div>
        <nav className="space-y-1 px-3">
          {links.map(([to, label, Icon]) => (
            <Link key={to} to={to} title={label} onClick={onClose} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${current === to ? 'bg-purple-50' : ''}`}>
              <Icon size={18} className="shrink-0" /><span className="nav-label">{label}</span>
            </Link>
          ))}
          <button className="hidden w-full gap-3 px-3 py-2.5 text-sm lg:flex" aria-label="Collapse sidebar" onClick={() => setMin(!min)}>
            {min ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}<span className="nav-label">Collapse</span>
          </button>
        </nav>
      </aside>
    </>
  )
}


