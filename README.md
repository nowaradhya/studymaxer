<p align="center">
  <img src="./public/logo.svg" alt="Study Maxer Logo" width="76" />
</p>

# Study Maxer — Smart Study Planner (`v3.2.5`)

**Study Maxer** is a dark-first, minimalist, offline-ready Progressive Web App (PWA) built to help students track daily study sessions, manage exam targets and daily pace, monitor rolling 7-day study goals, identify low-confidence subjects, and master their full syllabus across **Theory** and **Practice** percentages—persisted 100% locally in browser `localStorage` with zero backend servers, zero passwords, zero API keys, and zero personal tracking.

- **Live App (Vercel)**: **[https://studymaxerpro.vercel.app](https://studymaxerpro.vercel.app)**
- **Public Repository**: **[https://github.com/nowaradhya/studymaxer](https://github.com/nowaradhya/studymaxer)**
- **Developed by**: **[Aradhya](https://nowaradhya.vercel.app)**

---

## Demo Video (`2:25` · 100% Dark Mode Walkthrough)

Click the preview card below or open [`docs/StudyMaxer-Buildathon-Demo.mp4`](./docs/StudyMaxer-Buildathon-Demo.mp4) to watch the full AI-voiced `1440×900` product walkthrough covering zero-login onboarding, all **F1–F6** mandatory workflows (strict validation, browser reload persistence proof, inline edit/delete + Undo, filters/search, live dashboard & weekly goal, dynamic smart alerts), **Syllabus Mastery %**, **Fullscreen Study Room + Compact Floating Capsule**, **Engineering Challenge Solved**, and smooth **`390×844` Mobile PWA** responsiveness:

[![Watch Study Maxer Demo Video](./docs/demo-poster.png)](./docs/StudyMaxer-Buildathon-Demo.mp4)

---

## Screenshots

### Minimalist Interactive Landing Page (`1440×900` Desktop Dark Mode & `390×844` Mobile)
![Study Maxer Landing Page](./docs/landing-desktop.png)
![Study Maxer Mobile Landing Hero](./docs/landing-mobile.png)
![Study Maxer Mobile Compact Feature Tiles](./docs/landing-mobile-tiles.png)

### App Shell — Overview Dashboard, `+Overtime` Counter & Offline Coaching Engine
![Study Maxer Overview Dashboard](./docs/overview-desktop.png)

### Live Study Room — Clutter-Free Setup, Full-Screen Mode, Floating Mini Timer & End-Session Prompt
![Study Maxer Live Study Room](./docs/study-room-desktop.png)
![Study Maxer Fullscreen Study Mode](./docs/study-fullscreen-desktop.png)
![Study Maxer End-Session Log Prompt](./docs/study-room-modal.png)

### Target & Subject Status View
![Study Maxer Target View](./docs/target-desktop.png)

### Syllabus Setup Gate & 1-Click AI Prompt Helper (`NEW` Until Unlocked)
![Study Maxer Syllabus Setup Gate](./docs/syllabus-setup-gate.png)

### Syllabus Mastery Engine — Countdown, Overall / Theory / Practice % (Dark Mode)
![Study Maxer Syllabus Dark Mode](./docs/syllabus-desktop.png)

### Syllabus Mastery Engine (Light Mode)
![Study Maxer Syllabus Light Mode](./docs/syllabus-light.png)

### Offline Display Picture (DP) Crop, Rotate & Zoom Editor
![Study Maxer DP Editor](./docs/dp-editor-modal.png)

### Log Session & Drift-Free Focus Timer
![Study Maxer Log Session & Timer](./docs/log-timer-desktop.png)

### Mobile Full-Screen, Floating Timer, Prompt & Overview (`390×844` — 6-Tab Navigation)
![Study Maxer Mobile Fullscreen Study Mode](./docs/study-fullscreen-mobile.png)
![Study Maxer Mobile Floating Study Timer](./docs/study-floating-mobile.png)
![Study Maxer Mobile Floating Pause Stop Menu](./docs/study-floating-menu-mobile.png)
![Study Maxer Mobile Overview](./docs/mobile-overview.png)
![Study Maxer Mobile Study Prompt](./docs/study-room-modal-mobile.png)
![Study Maxer Mobile Syllabus](./docs/mobile-syllabus.png)

---

## Live Routes & Capabilities

- **Landing Page (`/`)**: Compact, interactive entry featuring an editorial hero with rotating display typography, live interactive **Pulse / Syllabus % / Study Room** preview widget, compact **8-Tile Feature Showcase** (2 columns on phone, 4 columns on desktop), **Launch App** (`/app`), **Try Demo** (`/demo`), 1-click **Install**, Dark/Light theme switcher, and clean version (`v3.2.5`) + attribution footer. Returning signed-in users open `/app` directly.
- **Smart Class, Stream & Exam Onboarding (`/app`, `/demo`, `/sample`)**:
  - **Daily Study Goal (`3h/day` Default)**: Sets a flexible daily target (`3h/day` default, deriving weekly goal `21h` and default exam hours) editable anytime in Profile or separately on the Weekly Goal card.
  - **Class 1–10**: Automatically opens a subject customizer popup with grade-appropriate subjects where students can add or remove subjects.
  - **Class 11–12**: Prompts for **Stream** (`Science (PCM)`, `Science (PCB)`, `Commerce`, `Humanities / Arts`) and loads matching subjects for customization.
  - **Popular Exams & Custom Tracks**: Supports `JEE`, `NEET`, `UPSC`, `CUET`, `SSC / Banking`, `GATE / B.Tech`, `CAT / MBA`, `CA Foundation`, and `CLAT`—or leaves unknown/blank tracks open for free custom subject entry.
  - Zero passwords or external accounts; stored locally in `localStorage` and editable anytime via **Subjects**.
- **One-Click Install, Silent Zero-Flicker Updates & 100% Offline**: Install directly onto mobile or desktop via the **Install** prompt, run offline via Workbox Service Worker precaching, and pick up published updates silently without visual flicker.
- **Double-Confirmation Total Reset**: Wipe all saved profile, study log, target, and syllabus data cleanly with a two-step confirmation + acknowledgment checkbox.
- **Dark & Light Theme Toggle**: Defaults to obsidian Dark Mode (`data-theme="dark"`) with an instant Sun/Moon toggle persisted across sessions.

---

## Core Features

### Mandatory Features (F1–F6)
- **F1 — Log Study Sessions & Focus Timer**: Record `date` (`YYYY-MM-DD`), `subject` (dynamic presets or custom input), `minutes` (> 0), and `confidence` (1–5) with strict inline validation, plus an integrated drift-free **Focus Timer** (`25m` / `45m` sprint countdown or `Stopwatch`) with 1-click **Use Time** auto-fill.
- **F2 — Saved History (Newest First)**: Displays all recorded sessions sorted newest-first by session date and creation time, persisted automatically in `localStorage`.
- **F3 — Edit, Delete & CSV Export**: Inline editing (with full validation), 1-click deletion backed by a 6-second **Undo** toast, and 1-click **Export CSV** download (`studymaxer-sessions-YYYY-MM-DD.csv`). All dashboard metrics, charts, streaks, and alerts recalculate immediately.
- **F4 — Filter & Search**: Filter saved history by **subject**, **From / To date range**, and **search query** (matching subject, date, duration, or confidence level/label) with a quick **Clear filters** option.
- **F5 — Weekly Goal & Dashboard**:
  - Editable **Weekly Study Hours Goal** (validated `> 0` and `<= 168` hours).
  - **Rolling Last 7 Days** window (`[today - 6 days, today]` using local calendar math).
  - **By Subject** horizontal bar chart (`All` / `7d` toggle) + **3D 7-Day Volume** pulse visualizer.
  - **Weakest Subject** spotlight ranked by lowest recorded confidence with a 1-click revision shortcut.
  - Visual **Weekly Goal Progress Bar** showing percentage and hours remaining/completed.
- **F6 — Expanded Offline Coaching & Smart Alerts Board**:
  - **All / Priority Filter & Actionable Signals**: Toggle between all signals and priority warnings across every student track & syllabus type, with 1-click actions (`Study <Subject>`, `Open Syllabus`, `Start Study`).
  - **Date-based subject inactivity detection** (e.g., `"You haven’t studied Science for 3 days. Time to revise it!"`), plus **unlogged track subject** detection.
  - **Daily goal & streak protection alerts** (tracking daily target remaining/completed + protecting active streaks at risk).
  - **Syllabus Matrix intelligence**: Flags **Theory vs Practice gaps** (`theoryPct - practicePct >= 20%`), lagging syllabus subjects, high-priority revision topics, and 100% syllabus completion.
  - **Weekly target shortfall / subject balance** & **milestone burn-rate mismatch** signals.

### Live Study Environment & Advanced Features
- **Live Study Room (Full-Screen Mode, Floating Mini Timer & Daily Balance)**:
  - **Clutter-Free Pre-Start Screen**: Shows live **Daily Left (`HH:MM:SS`)** or **`+HH:MM:SS` Daily Extra** once today's goal is exceeded, alongside strict **1-Subject-Per-Timer** single-select selection (`finish & stop before starting the next subject`).
  - **Distraction-Free Full-Screen Mode**: Starting the timer (or pressing `Space` on laptop) immediately launches a full-screen overlay (`100vw × 100dvh`, phone & desktop compatible) showing only your Daily Balance, active Subject, giant clock, `Pause / Resume`, `Stop & Log`, and two exit choices: **Float Timer** or **Back to App**.
  - **Cross-Device Floating Clock (`Auto-PiP`, `Document PiP`, `Video PiP` & Compact Capsule Pill)**: Starting a timer pre-arms a silent live `Canvas` stream + `MediaSession` (`enterpictureinpicture`) and listens to `visibilitychange` so leaving the app/tab while studying automatically switches into floating mode (and launches OS Auto-PiP on supporting Chrome Desktop/Android builds; or tap **Float Timer** on iOS Safari / manual browsers). Resting pill shows **only** compact `MM:SS` (`1:00:00` once `>= 1h`); tapping reveals crisp **Pause / Resume** and **Stop**, and tapping **Stop** redirects straight to Study Room for 1-subject logging. Active timers persist in `localStorage` across reload/reopen.
  - **End-Session Single-Subject Prompt ("What did you study?")**: Auto-fills elapsed minutes cleanly, validates strictly single-subject logging, recalculates all analytics & streaks immediately, and resets for your next subject session.
- **Target Subjects & Status View**: Add subjects or target milestones (`Not Started`, `In Progress`, `Needs Revision`, `Mastered`) with confidence-weighted readiness % and automatic **High-Priority Revision** callouts.
- **Syllabus Setup Gate & 1-Click AI Prompt Helper**:
  - After initial Name & Class onboarding, a quick guide explains how to set your main Exam Target and import your syllabus—leaving a **`NEW`** notification pill on the **Syllabus** tab until configured (preventing empty screens).
  - Copy the pre-formatted **AI Syllabus Prompt** (customized with your class/subjects) into ChatGPT, Gemini, or Claude, and paste the output directly to set your Main Target + unlock your syllabus in one click.
- **Syllabus Mastery Engine (Main Target, Countdown & Theory/Practice %)**:
  - **Main Exam Target & Countdown**: Configure Exam Name, Target Date, Target Time, and Study Hours Goal directly inside Syllabus with a live `Days : Hours : Mins : Secs` countdown.
  - **3-Card Percentage Matrix**: Track **Overall Mastery %**, **Theory & Concepts %**, and **Question Practice %** across subjects, chapters, and nested subtopics.
  - **Offline Share Card (PNG) & Silent Celebration**: Export a high-resolution PNG syllabus snapshot card (rendered locally on HTML5 Canvas with your DP and subject percentages) and view a silent confetti celebration modal with time saved when reaching 100% mastery.
- **Offline Display Picture (DP) Studio & Cartoon Avatars**: Automatically assigns an offline geometric cartoon avatar (`Astro Cat`, `Cyber Owl`, `Pixel Fox`, `Ninja Panda`, `Turbo Bunny`, `Spark Bot`) when no photo is set, supports 1-click random cartoon shuffling, or lets users upload any photo during onboarding or in-app to drag-to-crop, zoom (`1.0×–3.0×`), rotate (`±90°` + fine tilt), and store locally in `localStorage`.
- **Study Streak Engine**: Compute **Current Streak** and **Best Streak** dynamically from persisted daily study logs.

---

## Repository Structure & Privacy Guarantee

```text
├── public/                 # PWA manifest, Service Worker icons & Study Maxer vector logo
├── docs/                   # Desktop/mobile verification screenshots, demo video & poster
├── src/
│   ├── components/         # Landing, Onboarding, Overview, Study Room, Syllabus, Target, History & Modals
│   ├── hooks/              # Study Room timer, external PiP capsule, PWA install, theme & scroll hooks
│   ├── types/              # Strict TypeScript interfaces for study logs, targets & syllabus trees
│   ├── utils/              # Rolling 7-day math, alert rules, validation, storage & syllabus engine + tests
│   ├── App.tsx             # Root router (/ , /app , /demo , /sample), state store & keyboard shortcuts
│   └── styles.css          # Obsidian dark & light design system + responsive mobile capsule layout
├── vercel.json             # Static SPA route rewrites for Vercel Hobby deployment
└── vite.config.ts          # Vite 6 + Workbox PWA precache configuration
```

- **Zero Secrets & Zero Personal Data**: No `.env` credentials, API keys, external databases, auth servers, or real student personal details exist anywhere in the codebase or sample datasets. All study sessions, exam targets, syllabus milestones, and avatars remain strictly in the user's browser `localStorage`.

---

## Local Development & Vercel Deployment

### Run Locally

```bash
npm install
npm run dev
```

### Run Tests & Production Build

```bash
npm test
npm run build
```

### Deploy on Vercel (Hobby Plan)

1. Push the repository to GitHub (`main` branch).
2. Import the project in Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. [vercel.json](./vercel.json) routes `/`, `/app`, `/demo`, and `/sample` directly to `index.html` with zero environment variables or API keys required.

---

## Tools, Libraries & AI Disclosure

| Category | Tool / Library / Runtime | Role in Project |
| --- | --- | --- |
| AI Assistant & App Builder | **Antigravity (Google DeepMind)** powered by **Gemini** | Architecture, UI/UX design, TypeScript implementation, test authoring, responsive verification, and documentation |
| UI Framework | **React 19** (`react`, `react-dom`) | Component-driven multi-view App Shell and reactive state management |
| Language & Type Checking | **TypeScript 5.7** | Strict static typing across data models, validation, and analytics |
| Build Tool & Dev Server | **Vite 6** (`vite`, `@vitejs/plugin-react`) | Fast local HMR, build-time version/timestamp injection, and production bundling |
| Offline Canvas & PWA Tooling | **`vite-plugin-pwa`**, **Workbox**, **HTML5 Canvas** | Offline Service Worker precaching, client-side DP crop/rotate/zoom image processing, and offline PNG progress card export |
| Icons & Graphic Assets | **`lucide-react`**, **Python 3.12 + Pillow (`PIL`)** | Crisp vector UI icons and custom SVG/PNG/JPEG Study Maxer emblem & video slide cards |
| Demo Capture & Media | **Playwright**, **Edge Neural TTS (`edge-tts`)**, **FFmpeg** | Automated `1440×900` Desktop & `390×844` Mobile recording, AI narration, and MP4 post-production |
| Testing & DOM Harness | **Vitest 3**, **Testing Library** (`@testing-library/react`, `@testing-library/jest-dom`), **`jsdom`** | Automated unit tests for date/analytics/syllabus math and full-app integration tests |
| Version Control & Hosting | **Git**, **GitHub**, **Vercel** | Source control, CI/static hosting, and SPA deployment |

---

## Disclaimer

This application is provided for **educational and demonstration purposes only**. Any data shown in `/demo` or `/sample` mode is purely fictional sample data. Study Maxer stores all user-entered data locally in browser `localStorage` and does not provide medical, psychological, academic grading, or financial advice.
