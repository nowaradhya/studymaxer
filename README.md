# Study Maxer — Smart Study Planner

**Study Maxer** is a responsive, zero-backend, offline-first Progressive Web App (PWA) built to help students track daily study sessions, monitor rolling 7-day weekly study goals, spot low-confidence subjects, and stay consistent with dynamic smart alerts — all persisted locally in browser `localStorage` with zero passwords, zero external databases, and zero API keys.

## Live Routes: Landing Page (`/`), Main App (`/app`), & Sample Demo (`/sample`)

- **Landing Page (`/`)**: Minimalist dark-first entry with **Launch App** (`/app`), **Try Demo** (`/demo`), 1-click **Install**, Dark/Light theme switcher, and build version + last-deployed metadata. Developed by [Aradhya](https://nowaradhya.vercel.app).
- **Main App (`/app`)**: Opens with a lightweight **Name & Class** setup (no email, no password, no server account) and launches a multi-view App Shell (`Overview`, `Log Session`, `Syllabus`, `History`) stored in `localStorage`.
- **Sample & Demo Walkthrough (`/sample` or `/demo`)**: Starts from the exact same **Name & Class** screen so you can walk through the entire onboarding flow from scratch, then automatically opens the App Shell pre-loaded with clearly labeled fictional sample study sessions, syllabus topics, and a milestone target. Use **Reset** in the sidebar/header anytime to replay from start to finish.
- **One-Click Install & 100% Offline**: Click **Install App** (or use your browser's Add to Home Screen prompt) to install Study Maxer onto mobile or desktop and use it completely offline via Service Worker precaching.

---

## Mandatory Features (F1–F6)

- **F1 — Add an Entry**: Log `date` (`YYYY-MM-DD`), `subject` (quick presets or custom subject), `minutes` (> 0), and `confidence` (1–5). Strict inline validation rejects blank fields, malformed/impossible calendar dates (such as `2026-02-30`), zero/negative/NaN minutes, and out-of-range confidence values.
- **F2 — Saved History (Newest First)**: Displays all study records sorted newest-first by session date and creation time, saved automatically in `localStorage` across refreshes and restarts.
- **F3 — Edit & Delete**: Edit any saved session inline (with full validation) or delete any session with an instant 6-second **Undo** toast. All dashboard totals, charts, goal progress, and smart alerts recalculate immediately.
- **F4 — Filter & Search**: Filter saved history by **subject**, **From / To date range**, and **search query** (matching subject, date, duration, or confidence level/label), with a quick **Clear filters** button.
- **F5 — Goal & Dashboard**:
  - Editable **Weekly Study Hours Goal** (validated > 0 and <= 168 hours).
  - **Rolling Last 7 Days** total (`[today - 6 days, today]` using local calendar math).
  - **Study Time per Subject** bar chart with an `All Time` / `Last 7 Days` toggle.
  - **Weakest Subject** card highlighting the subject with the lowest recorded confidence (plus average/min confidence, session count, and quick sprint shortcut).
  - Visual **Weekly Progress Bar** displaying percentage and hours remaining/completed.
- **F6 — Smart Alerts**:
  - **Date-based inactivity detection** per subject (e.g., `"You haven’t studied Science for 3 days. Time to revise it!"`), clearing automatically as soon as a recent session is logged.
  - **Weekly target pace** calculation from the rolling 7-day total (e.g., `"You’re 5 hours short of this week’s target."` or a goal-achieved celebration).
  - **Low-confidence spotlight** when a subject's average confidence is `<= 2.5/5`.
  - **Target-date burn rate & priority syllabus alerts** that recalculate live on every session or topic change.

---

## Advanced Features

- **Confidence-Weighted Syllabus & Revision Readiness Tracker**: Dedicated `Syllabus` view to manage topics (`Not Started`, `In Progress`, `Needs Revision`, `Mastered`, optional target date), view per-subject and overall readiness %, and automatically surface **High-Priority Revision** topics linked to low logged confidence or subject inactivity.
- **Target-Date Burn Rate, Streaks & 3D 7-Day Pulse**: Set a milestone target date and total study hours to see exact daily hours/minutes needed (`on_track`, `due_today`, `past_due`, `completed`), paired with **Current Streak**, **Best Streak**, and a minimalist **3D 7-Day Volume** visualizer.

---

## How to Run Locally & Deploy

### Local Development

```bash
npm install
npm run dev
```

### Test & Production Build

```bash
npm test
npm run build
```

### Deploy on Vercel (Hobby Plan)

1. Push the repository to a public GitHub repository.
2. Import the repository into Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. `vercel.json` is preconfigured with SPA rewrites so both `/` and `/sample` load cleanly without authentication or environment variables.

---

## Tools, Libraries & AI Disclosure

| Category | Tool / Library | Purpose |
| --- | --- | --- |
| UI Framework | React 19 + TypeScript | Component architecture and strict type safety |
| Build Tooling | Vite 6 | Fast development server and static production bundling |
| Offline & Installability | `vite-plugin-pwa` (Workbox) | Web App Manifest and offline Service Worker precaching |
| Icons | `lucide-react` | Crisp UI iconography and custom SVG/PNG Study Maxer emblem |
| Testing | Vitest + Testing Library | Unit tests for date/analytics math and UI integration tests |
| AI Coding Assistant | Antigravity AI Assistant | Assisted in architecture, UI styling, unit tests, and documentation |

---

## Disclaimer

This application is provided for **educational and demonstration purposes only**. Any data shown in `/sample` mode is purely fictional sample data. Study Maxer stores data locally in your browser and does not provide medical, psychological, health, academic grading, or financial advice.

---

## Screenshots Placeholder

> Replace these placeholders with verified screenshots after deployment:
>
> - **Desktop View (`1280×800`)**: `![Study Maxer Desktop Dashboard](./docs/screenshot-desktop.png)`
> - **Mobile View (`390×844`)**: `![Study Maxer Mobile View](./docs/screenshot-mobile.png)`
