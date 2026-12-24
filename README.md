# Formbrio

Track a run and a lift in the same week. See how last night's sleep changes today's plan, then turn a friend's workout into a routine you can edit.

[Morning briefing](MORNING_BRIEFING.md) · [Launch plan](MARKETING_PLAN.md) · [Verification output](docs/verification.txt) · [Desktop view](docs/dashboard.png)

<p>
  <img src="docs/mobile.png" alt="Home with today's tempo run and weekly progress" width="23%">
  <img src="docs/train.png" alt="Training log and performance tools" width="23%">
  <img src="docs/dark.png" alt="Home in dark mode" width="23%">
  <img src="docs/welcome.png" alt="Public preview on a phone" width="23%">
</p>

## Run locally

Use Node.js 22 or newer and npm. The verified environment used Node 24.22.3. From the project root, run

```sh
npm ci
npm run build
npm run serve
```

Open [Home](http://localhost:4173/) or the [public preview](http://localhost:4173/welcome). Use an HTTP server with an `index.html` fallback for deep links. The exported web app lives in `dist/`.

The sample account uses local storage. Try **Social → Save routine → View routine → Start routine**. To begin with an empty log, select **Profile → Set up my profile**. Confirming replaces the sample and all local edits. Local history stays on that device and clears with app or browser data.

## Develop and verify

| Command | What it runs |
| --- | --- |
| `npm run web` | Expo web development server |
| `npm start` | Metro for an Expo SDK 54 compatible client |
| `npm run ios` or `npm run android` | Expo with a configured iOS simulator on macOS or Android emulator |
| `npm test` | Jest tests for training, community, recovery, food, persistence and transport |
| `npm run test:db` | In-memory PostgreSQL migrations, seed and access controls |
| `npm run verify` | TypeScript, ESLint, both test suites, web and native exports, browser and account tests |

Run verification with the sample configuration. Install Chromium or Chrome for the browser tests. Set `CHROMIUM_PATH` to its executable when automatic detection fails. The tests start their own HTTP servers. The native export produces Hermes bundles for a compatible native runtime. Store packages require a separate native build and signing.

## Connect accounts

Follow [Supabase setup](supabase/README.md) to apply migrations and configure email sign-in. Copy [.env.example](.env.example) to `.env.local`, fill in the public project URL and publishable key, then rebuild. Never embed secret keys in Expo. Sign-in opens a separate account. It does not upload the demo. Cross-user sharing requires a configured backend.

Coaching, food-photo suggestions and wearable data are local simulations. The barcode catalog starts with three foods and reuses labels from saved meals. Read the [release limits](MORNING_BRIEFING.md#before-public-release) before inviting other users.

## Project notes

- [Product comparison and design goals](COMPETITIVE_EDGE.md)
- [Architecture, data contracts and design system](ARCHITECTURE.md)
- [Implementation decisions and fixes](DECISIONS.md)
- [Night-1 acceptance checklist](BUILD_CHECKLIST.md)
