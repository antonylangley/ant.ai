# Ant.AI Prototype

Local prototype assembled from the Claude design export.

## Project Structure

```text
.
├── index.html              # Browser entrypoint
├── server.py               # Local Python backend and static server
├── start.ps1               # Windows starter script
├── src/
│   ├── app.jsx             # App state, GPT calls, mode/model wiring
│   ├── components.jsx      # Chat, dashboard, calendar, docs, memory UI
│   ├── styles.css          # Visual system and animations
│   └── tweaks-panel.jsx    # Local design tweak panel
└── docs/
    └── verification-screenshot.png
```

## Run

```powershell
.\start.ps1
```

Then open:

```text
http://127.0.0.1:5173/
```

## Current Shape

- `index.html` loads React, ReactDOM, Babel, and the local JSX files.
- `src/components.jsx` contains the dashboard, chat shell, calendar, tasks, docs, and memory UI.
- `src/app.jsx` owns the chat modes, model picker, GPT calls, calendar drafts, and app-level state.
- `src/styles.css` contains the full visual system, blue accent palette, grid background, and text animations.
- `src/tweaks-panel.jsx` contains the local design tweak panel.

This is wired for fast prototype iteration. For production, the next step would be a proper React/Vite build so JSX is precompiled instead of transformed in the browser.

## GPT Chat

The app now uses a local Python backend for GPT chat:

- Paste the OpenAI API key into the in-app "Connect GPT" dialog.
- By default, the key is saved locally in `.env.local`, which is ignored by git.
- Uncheck "Remember on this machine" to keep it only in the local server's memory for that run.
- You can also set `OPENAI_API_KEY` as an environment variable before starting the server.
- The browser never calls OpenAI directly; it calls `/api/chat`, and `server.py` sends the request.

## Deadline Research

Deadline-style requests call `/api/research-deadline`, which uses OpenAI's web search tool through the Responses API. The backend asks for official university or admissions sources, then returns a sourced calendar draft you can edit before adding.

## Docs / RAG Intake

The Docs tab includes the first UI pass for a RAG intake flow:

- local file picker and queued-doc UI
- editable index target field
- upload → parse → chunk → embed → retrieve pipeline labels
- a Developer-mode shortcut for planning the workflow

The UI is ready for a backend upload endpoint and RAG index integration, but document embedding/vector retrieval is not implemented yet.
