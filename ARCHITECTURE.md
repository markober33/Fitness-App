# Formbrio v1 architecture

## Runtime and boundaries

Expo SDK 54, React Native and strict TypeScript target iOS, Android and React Native Web. Metro produces a static web build. The root route is a working local sample account. The public landing page lives at /welcome. Navigation uses a small typed route list, browser history and native back handling. No server process is required for the sample.

- `App.tsx` mounts providers, the application shell and public page.
- `src/model.ts` defines the private, versioned athlete state. Training and community modules own their domain types and selectors.
- `src/training/` owns exercises, strength, routines, records and foreground location. Discard raw coordinates after computing distance.
- `src/community/` owns posts, connections, clubs, chat, challenges, divisions and the local command reducer.
- `src/cloud/` wraps Supabase Auth, snapshot reads and writes, community queries, commands and media. The app uses only a publishable key. PostgreSQL is the authorization boundary.
- `supabase/` contains migrations, fixtures, policy tests and deployment notes.
- `src/ui.tsx` centralizes theme, typography, cards, form controls, actions and responsive helpers. Root plans, nutrition, recovery, account management, onboarding and the public page share the same components.
- `assets/` contains local art. No remote image service is needed to render Home.

## State and data contracts

A profile has a display name, goals, experience, training and calorie targets, theme, dashboard visibility, posting audience and opt-in location fields. Workout and activity records, individual meals, per-serving recipes, wearable simulations and daily readings stay in the private record. Epoch milliseconds represent events. Local calendar days drive daily summaries and UTC months define competition periods. Quantities use kg, km, minutes, kcal and grams. Keep raw input as text until validated. Normalize amounts only at the boundary.

Local mode persists an athlete and a separate community via AsyncStorage. A fresh private athlete can start without seeded activity. Hosted accounts load their own data after authentication. Sample data never auto-uploads. The client serializes saves and surfaces failures. Concurrent devices must re-read on a version mismatch. Never silently overwrite another device.

| Operation | Request | Contract |
|---|---|---|
| Supabase Auth | email and password, sign-up, login or logout | Account id and email or pending confirmation. Observe session changes. |
| Read private progress | authenticated account id | Snapshot of typed data plus revision or null for first use. Owner-only access. |
| Write private progress | snapshot plus expected revision, zero for initial creation | Next revision or conflict. A mismatched revision cannot overwrite new data. |
| Read community | active session | RLS-filtered athletes, posts, reactions, comments, messages, groups, connections and enrollments. |
| Mutate community | typed command | Authorize the actor and validate in Postgres. Refresh after success. Demo commands use a local reducer. |
| Media | picked URI and content type | Upload under owner namespace, authorize reads with post visibility. |
| Suggestions | athlete preferences, logs and recovery | Local deterministic coaching, editable food estimates and simulated sensor readings. No paid API call, diagnostic claim or automatic meal save. |

Private and shared data have different lifetimes. Post only a deliberate copy of selected content. Publish the minimum public profile and only opt-in aggregates. A score is a capped consistency measure. Trusted verification requires an external adjudicator. No client is allowed to grant itself verification.

## Visual system

Near-white canvas, white surfaces, almost-black ink, cool gray secondary text, acid lime for primary actions and selected details. Invert surfaces for dark mode, retain dark ink on lime. Use warm orange, blue and lavender for secondary metric series. Inter with tight display tracking, tabular numbers and short sentence-case labels. Rounded cards, subtle 1 px outlines, 8 px spacing rhythm and large tap areas. Persistent rail on desktop, five bottom destinations on phones, fluid cards between them. One high-contrast photographic training recommendation anchors Home. Honor OS appearance alongside user overrides.

## Verification

Jest exercises domain transitions. A local PostgreSQL engine executes the migrations and RLS scenarios with Supabase role fixtures. TypeScript and ESLint guard the full app. Export all platform bundles, serve the web output with history fallback and check route responses, persisted interactions, accessibility labels and layout in headless Chromium. Device permissions, provider tokens and signed store artifacts require a separate device and release pass.
