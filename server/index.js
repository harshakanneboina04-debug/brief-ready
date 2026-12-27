import auth from './auth.js'
import suggest from './suggest.js'
import online from './online.js'
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import projects, { touch } from './projects.js'
import chat from './chat.js'
import requirements from './requirements.js'
import deliverables from './deliverables.js'
import samples from './samples.js'
import tasks from './tasks.js'
import shared from './shared.js'
import files from './files.js'

const app = express()
online(app)
app.use('/api', auth)
suggest(app)
app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'BRIEF-READY API' }))
app.use('/api', touch)
app.use('/api/projects', projects)
app.use('/api/chat', chat)
app.use('/api/requirements', requirements)
app.use('/api/deliverables', deliverables)
app.use('/api/samples', samples)
app.use('/api/tasks', tasks)
app.use('/api/shared', shared)
app.use('/api/files', files)

const PORT = process.env.PORT || 4000
app.listen(process.env.PORT || PORT, () => console.log(`BRIEF-READY API running on http://localhost:${PORT}`))




