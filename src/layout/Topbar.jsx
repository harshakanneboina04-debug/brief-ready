import { Menu, Bell } from 'lucide-react'
import { useProjects } from '../context/ProjectContext'

export default function Topbar({ onMenu }) {
  const { active } = useProjects()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button className="lg:hidden text-slate-600" onClick={onMenu}>
          <Menu size={22} />
        </button>
        <span className="text-sm text-slate-500">
          Active project: <span className="font-semibold text-slate-900">{active?.name ?? 'No project selected'}</span>
        </span>
      </div>
      <div className="flex items-center gap-4">
        <button className="text-slate-500 hover:text-slate-900">
          <Bell size={20} />
        </button>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-100 text-sm font-semibold text-purple-700">
          U
        </div>
      </div>
    </header>
  )
}

