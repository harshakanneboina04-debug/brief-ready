import { useState } from 'react'
import { Menu } from 'lucide-react'
import { useProjects } from '../context/ProjectContext'
import { supabase } from '../components/AuthGate'

export default function Topbar({ onMenu }) {
  const { active } = useProjects()
  const [open, setOpen] = useState(false)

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
      <div className="relative">
        <button aria-label="Account menu" className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-100 text-sm font-semibold text-purple-700" onClick={() => setOpen(!open)}>
          U
        </button>
        {open && (
          <div className="absolute right-0 mt-2 w-32 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            <button className="w-full rounded px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100" onClick={() => supabase.auth.signOut()}>Sign out</button>
          </div>
        )}
      </div>
    </header>
  )
}
