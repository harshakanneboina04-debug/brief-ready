import { useLocation } from 'react-router-dom'
import { LayoutDashboard, FolderPlus, FolderKanban, MessageSquare, FileText, Code2, Users, Activity } from 'lucide-react'
import './PageIntro.css'

const pages = {
  '/': [LayoutDashboard, 'tiles', 'Loading your dashboard'],
  '/projects?new=1': [FolderPlus, 'spin', 'Starting a new project'],
  '/projects': [FolderKanban, 'flip', 'Opening your projects'],
  '/chat': [MessageSquare, 'talk', 'Your AI assistant is joining'],
  '/brief': [FileText, 'paper', 'Preparing your brief'],
  '/developer': [Code2, 'type', 'Setting up the workspace'],
  '/shared': [Users, 'join', 'Bringing the team together'],
  '/tracking': [Activity, 'grow', 'Measuring progress'],
}

export default function PageIntro() {
  const { pathname, search } = useLocation()
  const path = pathname === '/projects' ? pathname + search : pathname
  if (!pages[path]) return null
  const [Icon, style, text] = pages[path]
  return (
    <div key={path} className="intro" aria-hidden="true">
      <div className={'intro-' + style}><Icon size={88} /></div>
      <p>{text}</p>
      <div className={'intro-extra extra-' + style}><i /><i /><i /></div>
    </div>
  )
}
