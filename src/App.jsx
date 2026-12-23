import { Routes, Route } from 'react-router-dom'
import AppLayout from './layout/AppLayout'
import PageStub from './components/PageStub'

const pages = import.meta.glob('./pages/*.jsx', { eager: true })
const routes = [
  ['/', 'Dashboard'], ['/projects', 'Projects'], ['/chat', 'Chat'],
  ['/brief', 'Brief'], ['/deliverables', 'Deliverables'], ['/samples', 'Samples'],
  ['/developer', 'Developer'], ['/shared', 'Shared'], ['/tracking', 'Tracking'],
]

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {routes.map(([path, name]) => {
          const Page = pages[`./pages/${name}.jsx`]?.default
          return <Route key={path} path={path} element={Page ? <Page /> : <PageStub title={name} description="This page file is missing." />} />
        })}
      </Route>
    </Routes>
  )
}

