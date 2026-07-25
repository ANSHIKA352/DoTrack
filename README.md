# DoTrack

Turn advice you watch or read into a checklist you actually follow through on.

**Live app:** https://do-track-one.vercel.app
**Backend API:** https://dotrack-rzct.onrender.com

## The problem

It's easy to watch dozens of self-improvement videos and never act on any of them. DoTrack takes advice — pasted text or a YouTube transcript — and turns it into a structured, trackable daily checklist, so consuming content actually leads to doing something.

## Features

- **Two extraction modes** — a hand-written rule-based extractor (pattern-matches imperative sentences, filters filler/anecdotes, no cost, fully explainable) and an AI-powered mode (Google Gemini, understands meaning and rewrites vague advice into concrete actions)
- **Editable task preview** — nothing saves automatically; review, edit, or remove any generated task before committing it
- **Topic sections** — advice is organized into ongoing topics (e.g. "Overthinking," "Focus") rather than one-off plans; new advice can be merged into an existing topic or kept separate
- **Streaks with freezes** — a missed day burns a streak freeze instead of resetting your streak to zero, with fairness-safe logic so newly added tasks are never retroactively judged against days before they existed
- **Difficulty progression** — AI-generated tasks get more demanding the longer you've stuck with a topic
- **History + heatmap** — a dedicated page shows a GitHub-style contribution heatmap and a full day-by-day log of what was completed
- **Daily motivational quote** — seeded per user per day, with a local fallback if the external quote API (which has a known history of downtime) fails
- **Account-based onboarding** — a first-time walkthrough tied to the user's account, not the browser, so it works correctly across devices

## Tech stack

**Backend:** Node.js, Express, MongoDB (Mongoose), JWT authentication, bcrypt
**Frontend:** React (Vite), React Router, plain CSS with a shared design system
**AI:** Google Gemini API (free tier)
**Testing:** Vitest, unit tests for the rule-based extractor
**Deployment:** Render (backend), Vercel (frontend), MongoDB Atlas

## Architecture

This is a monorepo with two independent apps:

```
dotrack/
  backend/     Express API, MongoDB models, extraction logic
  frontend/    React app (Vite)
```

The frontend and backend are deployed and run separately, communicating over a REST API. The frontend never talks to MongoDB or Gemini directly — all of that stays server-side, with the API key and database credentials only ever living in backend environment variables.

## Local setup

**Backend:**
```bash
cd backend
npm install
cp .env.example .env   # fill in MONGODB_URI, JWT_SECRET, GEMINI_API_KEY
npx nodemon server.js
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

The frontend expects the backend at `http://localhost:3000` by default (configurable via `VITE_API_URL`).

## Known limitations

- **YouTube URL fetching is unreliable once deployed.** It works consistently on `localhost`, but YouTube appears to block unofficial transcript requests coming from cloud server IPs (confirmed by testing videos known to have captions, which fail identically in production but succeed locally). This is a limitation of unofficial transcript access, not an official public API — a documented, known constraint of the approach. **Pasting text manually is the reliable path** and works identically in both environments.
- **Rule-based extraction is noticeably less accurate than AI mode** on indirect or conversationally-phrased advice — it recognizes patterns (imperative sentences, specific cue phrases) rather than meaning. This was a deliberate tradeoff: full control and zero cost, in exchange for coverage.
- **Free-tier hosting** means the backend spins down after inactivity (Render) and the AI extraction depends on Gemini's free-tier availability, which can occasionally return a "high demand" error.

## What I'd do differently with more time

- Server-side speech-to-text fallback for videos without captions
- A proper migration strategy for schema changes (hit this firsthand when adding a required field broke saves on accounts created before the change)
- Smarter, similarity-based merge suggestions instead of a manual picker
