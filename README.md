# MedAlert

A medication reminder application built on **Zoho Catalyst** — manage daily medication schedules, track dose statuses in real time, and receive browser notifications and audio alarms when it's time to take a dose.

---

## Features

- **User Authentication** — Sign up and sign in via Catalyst Auth.
- **Patient Setup** — One-time profile creation with patient name.
- **Medication Management** — Add, edit, and delete medications with name, dosage, category, notes, and a colour tag.
- **Dose Scheduling** — Multiple dose times per medication with custom labels (Morning, Evening, etc.). Each dose gets a dedicated daily recurring cron.
- **Real-Time Alerts** — Full-screen overlay with pulsing animation and synthesized audio alarm when a dose is due.
- **Dose Actions** — Mark a dose as taken, snooze it for 10 minutes (creates a one-time cron), or dismiss the alert.
- **Daily Statistics** — Dashboard showing taken, currently due, and missed doses for the day.
- **Pills Remaining Tracker** — Track refill thresholds per medication with configurable alert level.
- **Daily Reset** — Dose statuses reset automatically at midnight while preserving running totals.
- **Offline Support** — State persisted to localStorage with cloud sync on reconnect.
- **Light / Dark Mode** — Theme toggle stored in the user profile.

---

## Stack & Services

### Frontend & Backend Stack

| Category | Technology | Purpose |
|----------|-----------|---------|
| Frontend Framework | React 19 + TypeScript | App UI, state management, and real-time polling |
| Build Tool | Vite 8 | Dev server, bundling, and Catalyst client output |
| Styling | Tailwind CSS v4 | Utility-first styling with custom alert animations |
| UI Components | shadcn-inspired + Base UI | Dialogs, dropdowns, inputs, and headless primitives |
| Icons | lucide-react | Consistent icon set across the UI |
| Backend Runtime | Node.js 18 | Catalyst Function environment |
| API Framework | Express.js | REST routing inside the `med-scheduler` function |
| Package Manager | pnpm | Dependency management |

### Catalyst Services Used

| Catalyst Service | How It's Used |
|-----------------|--------------|
| **Catalyst Auth** | User sign-up, sign-in, and sign-out. The authenticated user's ID scopes all DataStore queries. |
| **Catalyst DataStore** | Three tables — `UserProfiles` (patient name, theme, stats), `Medications` (med details, colour, pills count), `DoseTimes` (schedule, status, snooze metadata). Queried via ZCQL. |
| **Catalyst Functions (Advanced I/O)** | `med-scheduler` — Express REST API that creates and deletes Catalyst Cron jobs for dose times and snoozes. |
| **Catalyst Functions (Job)** | `med-alert-job` — Triggered by crons to mark a dose status as `'due'` in DataStore. Also self-deletes snooze crons after firing. |
| **Catalyst Job Scheduling** | Daily `Calendar` crons per dose time for recurring reminders. One-time `OneTime` crons for snooze. Both target the `med-alert-job` function via `medalertpool`. |
| **Catalyst Web Client Hosting** | Serves the compiled React app as static assets on the Catalyst domain. |

---

## Generative UI with Om.AI

The UI for MedAlert was designed and scaffolded using **Om.AI** — Zoho's generative AI service for building application interfaces.

| Om.AI Capability | How It Was Used |
|-----------------|----------------|
| **Component generation** | Initial React component structure for Dashboard, MedicationCard, AddMedicationDialog, and AlertOverlay were generated from natural language prompts |
| **Tailwind styling** | Colour themes, animation classes (pulse-ring, pulse-glow, alert-bg-pulse), and responsive layouts were produced by Om.AI and refined manually |
| **shadcn-style UI system** | Headless UI primitives (Button, Dialog, Input, DropdownMenu, Badge) scaffolded via Om.AI and adapted to the Catalyst Auth + DataStore data model |
| **Type definitions** | Domain types (`DoseStatus`, `DoseTime`, `Medication`, `AppState`) and Catalyst SDK type stubs were generated and then tightened with strict TypeScript |
| **Iterative refinement** | Alert overlay interactions (Take / Snooze / Dismiss flow), the ROWID caching strategy, and the daily reset logic were iteratively refined through Om.AI conversations |

---

## Project Structure

```
MedAlert/
├── catalyst.json                   # Catalyst deployment configuration
├── client/                         # Compiled frontend assets (Vite build output)
│   └── assets/
├── med-app-source/                 # Frontend source code
│   ├── src/
│   │   ├── App.tsx                 # Root router: Auth → Setup → Dashboard
│   │   ├── main.tsx                # React 19 entry point
│   │   ├── components/
│   │   │   ├── AuthView.tsx        # Sign-in / sign-up screen
│   │   │   ├── SetupView.tsx       # First-run patient name setup
│   │   │   ├── Dashboard.tsx       # Main app screen with stats and med list
│   │   │   ├── MedicationCard.tsx  # Per-medication card with dose times
│   │   │   ├── AddMedicationDialog.tsx
│   │   │   ├── EditMedicationDialog.tsx
│   │   │   ├── AlertOverlay.tsx    # Full-screen dose-due alert
│   │   │   └── ui/                 # Headless UI primitives
│   │   ├── hooks/
│   │   │   ├── useAppState.ts      # Core state, cloud sync, polling, alerts
│   │   │   └── useVisibilityRecovery.ts
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx     # Catalyst Auth provider
│   │   ├── lib/
│   │   │   ├── datastore.ts        # DataStore ZCQL client + ROWID cache
│   │   │   ├── scheduler.ts        # HTTP client for med-scheduler function
│   │   │   ├── storage.ts          # localStorage persistence + daily reset
│   │   │   ├── alarm.ts            # Web Audio API synthesized alarm
│   │   │   └── notifications.ts    # Browser Notification API wrapper
│   │   └── types/
│   │       ├── medication.ts       # Domain types (Medication, DoseTime, AppState)
│   │       └── catalyst.d.ts       # window.catalyst SDK type stubs
│   └── vite.config.ts
└── functions/
    ├── med-scheduler/              # Advanced I/O function — cron management REST API
    │   ├── index.js
    │   └── package.json
    └── med-alert-job/              # Job function — marks doses as due on cron trigger
        ├── index.js
        └── package.json
```

---

## API Reference

All requests go to `POST /server/med-scheduler/execute`.

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/schedule` | Create a daily recurring cron for a dose time |
| `POST` | `/snooze` | Create a one-time snooze cron |
| `DELETE` | `/schedule/:cronName` | Delete a dose or snooze cron |

---

## Datastore Schema

### `UserProfiles`
| Column | Type | Notes |
|--------|------|-------|
| `ROWID` | bigint | Primary key |
| `user_id` | varchar | Catalyst user ID |
| `patient_name` | varchar | Display name |
| `theme` | varchar | `light` or `dark` |
| `total_taken` | integer | Running total of taken doses |
| `total_missed` | integer | Running total of missed doses |
| `is_setup_complete` | boolean | First-run flag |
| `last_reset_date` | varchar | ISO date of last daily reset |

### `Medications`
| Column | Type | Notes |
|--------|------|-------|
| `ROWID` | bigint | Primary key |
| `medication_id` | varchar | App-generated UUID |
| `user_id` | varchar | FK → UserProfiles |
| `name` | varchar | Medication name |
| `dosage` | varchar | e.g. "10 mg" |
| `category` | varchar | e.g. "Tablet", "Capsule" |
| `notes` | text | Optional |
| `pills_remaining` | integer | Current pill count |
| `refill_at` | integer | Alert threshold (default: 7) |
| `color` | varchar | `violet`, `blue`, `amber`, `rose`, or `slate` |

### `DoseTimes`
| Column | Type | Notes |
|--------|------|-------|
| `ROWID` | bigint | Primary key |
| `dose_time_id` | varchar | App-generated UUID |
| `medication_id` | varchar | FK → Medications |
| `user_id` | varchar | FK → UserProfiles |
| `time_dose` | varchar | HH:MM (24-hour) |
| `label` | varchar | e.g. "Morning" |
| `status` | varchar | `pending`, `due`, `snoozed`, `taken`, or `missed` |
| `taken_at` | varchar | ISO timestamp |
| `snoozed_until` | varchar | ISO timestamp |
| `snooze_count` | integer | Number of snoozes |
| `cron_name` | varchar | Catalyst Cron name for this dose |

---

## Local Development

### Prerequisites
- Node.js 18+
- pnpm
- Catalyst CLI (`npm i -g @zohotools/catalyst`) installed and authenticated

### Frontend

```bash
cd med-app-source
pnpm install
pnpm dev
```

### Backend

```bash
cd functions/med-scheduler && npm install
cd ../med-alert-job && npm install
```

Run the full stack locally:

```bash
catalyst serve
```

### Build & Deploy

```bash
# Build frontend
cd med-app-source
pnpm build

# Deploy everything from project root
cd ..
catalyst deploy
```

---

## Live Application

[https://medalert-60047186223.development.catalystserverless.in](https://medalert-60047186223.development.catalystserverless.in)
