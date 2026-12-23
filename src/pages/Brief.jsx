import Workspace from '../components/Workspace'
import Deliverables from './Deliverables'
import Samples from './Samples'
import { useProjects } from '../context/ProjectContext'

export default function Brief() {
  const { active } = useProjects()
  if (!active) return <p>Select or create a project on the Projects page first.</p>
  const refresh = () => setTimeout(() => window.dispatchEvent(new Event('brief-changed')), 600)
  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Project brief</h1>
        <Workspace key={active.id} project={active} />
      </div>
      <div className="space-y-4" onClick={refresh} onBlur={refresh}>
        <Deliverables />
        <Samples />
      </div>
    </div>
  )
}
