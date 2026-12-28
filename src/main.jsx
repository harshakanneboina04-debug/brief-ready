import Team from './components/Team'
import AuthGate from './components/AuthGate'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { ProjectProvider } from './context/ProjectContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthGate><ProjectProvider><App /><Team /></ProjectProvider></AuthGate>
    </BrowserRouter>
  </StrictMode>,
)
