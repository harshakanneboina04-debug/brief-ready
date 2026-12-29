# 

\# Brief-Ready (Team AI67)



Brief-Ready turns vague client requests into clear project briefs.



\## Features

\- AI chat that asks the client follow-up questions

\- Requirements marked Confirmed, Unclear or Missing

\- Project brief you can edit, copy and download

\- Deliverables and task tracking

\- Team invites with Owner, Developer, Client and Viewer roles

\- Updates refresh automatically every few seconds

\- Brief versions, version comparison and client approval

\- AI check for contradictions



\## Built with

React, Vite, Node.js, Express, PostgreSQL (Supabase), Gemini API, Render

## Run it locally
You need Node.js, Git, a Supabase project and a Gemini API key.

```
git clone -b round-3 https://github.com/harshakanneboina04-debug/brief-ready.git
cd brief-ready
npm install
npm install --prefix server
```

Create a Supabase project. The table setup script is not in this repository yet.

Create `.env` in the main folder with your values:
```
VITE_SUPABASE_KEY=
VITE_SUPABASE_URL=
```
Create `server/.env` with your values:
```
DATABASE_URL=
GEMINI_API_KEY=
PORT=
SUPABASE_SECRET_KEY=
SUPABASE_URL=
```
Start the server in one terminal:
```
cd server
npm run dev
```
Start the website in a second terminal, from the main folder:
```
npm run dev
```
Open http://localhost:5173
