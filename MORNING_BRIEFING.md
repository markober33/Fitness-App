# Formbrio morning briefing

**Night-1 is ready for a local walkthrough.** The app opens on a sample athlete with a week of activity. No account, API key or database installation is required. The web export and both native bundles passed verification. Public distribution still needs device tests, live service checks and release review.

[Source branch](https://github.com/markober33/Fitness-App/tree/autonomous-overnight-build) · [Checklist](BUILD_CHECKLIST.md) · [Test output](docs/verification.txt) · [Marketing plan](MARKETING_PLAN.md)

![Formbrio Home with a recommended tempo run, weekly activity and daily metrics](docs/dashboard.png)

## Start here

The fastest path in the prepared Cloud workspace is

```sh
cd /workspace/Fitness-App
npm run serve
```

For a fresh checkout, use Node.js 22 or newer and npm. If you extracted the source archive, start at `npm ci` inside the extracted `Formbrio` folder.

```sh
git clone --branch autonomous-overnight-build https://github.com/markober33/Fitness-App.git
cd Fitness-App
npm ci
npm run build
npm run serve
```

Open [Home](http://localhost:4173/) on the machine running the server. Open [the landing page](http://localhost:4173/welcome) to try the interactive session preview and onboarding. Stop the server with Ctrl+C. For the prebuilt web archive, extract it and run `npx --yes serve@14 -s . -l 4173` in the folder containing `index.html`. Use an HTTP server so navigation and asset paths work.

For development, run `npm run web` or `npm start` in the source directory. Scan the Expo QR code with a client compatible with SDK 54. With a compatible simulator or emulator configured, run `npm run ios` on a Mac with Xcode or `npm run android` with Android Studio.

### A five-minute walkthrough

1. On **Home**, move from **Tempo run** to **Upper body**. Choose **Start session** to open a populated log. Open **Customize** and hide a metric, then reload to check that it stays hidden.
2. Under **Social**, choose **Save routine → View routine → Start routine**. Edit the weights, enter minutes and save. Check **Train → History**. Return to Social and save the recipe. Half a serving of the demo blueberry oats adds 220 kcal.
3. In **Recovery**, log five hours of sleep and open **View coaching plan**. The explanation changes and **Start session** opens a recovery walk. These estimates are for planning only.
4. In **Compete**, compare the world and friends boards. Join a challenge. Under **Profile**, switch off competition to withdraw the sample athlete from the standings.
5. When ready, use **Profile → Set up my profile** to choose a goal, experience level and weekly training target. **Replace demo and start** clears the demo, including your local changes and media. To preserve it, try onboarding in a different browser profile.

## What works

| Area | What you can do |
| --- | --- |
| Home | Start a suggested session, review seven days of progress, open recent workouts, use quick logging, check notifications and choose which training, nutrition, sleep and recovery cards appear. |
| Strength | Search 36 movements with technique cues, add custom movements, build and edit routines, repeat sets, enter reps and weight, inspect records and compare four weeks of lifting volume, distance and training time. |
| Activities | Record running, cycling, walking, swimming, hiking, rowing and other sports. Review time, distance and sport-specific pace or speed. Outdoor GPS supports pause and resume. Keep the screen open. Enter pool totals manually. |
| Nutrition | Track calories and macros, edit goals, create and share recipes, log fractional servings and review meal history. Scan a barcode with the native camera or a compatible web browser, or enter it by hand. Try `3017620422003`. Three examples ship with the app. Other labels can be entered and reused from saved meals. |
| Recovery and coaching | Enter sleep, resting heart rate and HRV, inspect 7- and 14-day trends and see the inputs to a recovery estimate. Adjust a seven-day plan based on goals, experience, training load and sleep. |
| Social | Share workouts, routines, activities, records, meals, recipes, photos and video. Save editable copies, comment, react, accept friends, message connections, join public clubs and request or approve private membership. |
| Competition | Opt into a capped 28-day consistency rating, Bronze through Diamond divisions, tied ranks and verified-score filtering. Compare friends, city, county, state, country or world. Monthly challenges cover 25 km, eight strength sessions and a North vs South race to 100 team sessions. |
| Profile and access | Set posting defaults and region visibility independently, edit the profile, select light, dark or system appearance and share an invitation. Use email signup, confirmation, login and logout when Supabase is configured. |
| Public preview | Visit `/welcome` for a selectable workout preview, comparisons, FAQs, proposed pricing, a sample account and a clean start. The invite URL carries a channel tag without an athlete ID. |

Three product choices connect those screens. A suggestion opens a session already filled in. A shared post becomes a routine or recipe the recipient can change without affecting its author. An athlete can compete without publishing a GPS route, health readings or location. See the [five-product comparison](COMPETITIVE_EDGE.md).

## Decisions and data handling

- **Mobile first.** Expo SDK 54.0.38, React Native 0.81.5, React 19.1 and strict TypeScript share one app across iOS, Android and web. Phones use five tabs. Desktop uses a sidebar. Browser history and native links such as `formbrio://train` lead to the same screens. Branding is provisional. Measurements use metric units.
- **Local first launch.** Alex Morgan and the community are examples. The sample and clean local profiles use device or browser storage without application-level encryption. Clearing that storage removes the local history. Signing in opens a separate account and never imports the sample or local history. Real multi-user activity requires Supabase.
- **Selective sharing.** New profiles start with competition and regional publication off. GPS fixes calculate distance and are discarded. A shared post is a separate copy. Allowing a post to be seen does not grant access to the athlete's private log. Competition uses UTC days and months. Health insights are estimates. A trusted reviewer must validate a published score, and changing it clears verification. Challenge entries are self-reported and unsuitable for prizes.
- **Account storage.** Three SQL migrations define private, revision-checked snapshots, relational community data and private media. PostgreSQL row-level security enforces access. A conflicting save requires a reload. Native sessions use SecureStore and web sessions use browser storage. Media has a 25 MiB limit. Signed links can remain valid for 15 minutes. Photos are re-encoded and video files may retain metadata.
- **Pilot scale.** The community read returns up to 100 recent visible posts and 250 recent messages. Standings are filtered locally. Add pagination and server-side ranking before broad rollout. See [architecture](ARCHITECTURE.md) and [decisions](DECISIONS.md) for contracts and tradeoffs.

### Set up real accounts

Follow the [Supabase guide](supabase/README.md). Use the migrations in `supabase/migrations/`. Keep `supabase/seed.sql` on a disposable local database. With Docker and the Supabase CLI, run

```sh
supabase start
supabase status
cp .env.example .env.local
```

Fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` using the public client settings. A legacy public `EXPO_PUBLIC_SUPABASE_ANON_KEY` works if you remove the publishable-key line. Use a device-reachable API URL and set `EXPO_PUBLIC_WEB_URL` to the deployed HTTPS origin for native invites. Restart Expo or rebuild the web app. Never bundle a service-role key or a database password.

## Verification

The full `npm run verify` command exited successfully on application code `bd42077`. Subsequent commits contain handoff materials. [Read the command output](docs/verification.txt). A clean installation from the committed lockfile also passed TypeScript and all 37 Jest tests on Node 24.22.3 and npm 11.19.1. Installation emitted dependency deprecation warnings.

| Check | Result |
| --- | --- |
| Strict TypeScript and ESLint | Passed with zero errors and zero lint warnings |
| Jest | 37 of 37 across six suites |
| PostgreSQL policy tests | 6 of 6 with PGlite, migrations, seed and Supabase role and Storage fixtures. Tests cover anonymous access, owner isolation, conflicting revisions, consent, private clubs, media, ratings and opt-out. |
| Production exports | Web assets and separate iOS and Android Hermes bundles succeeded |
| Headless Chromium | 8 of 8 checks passed across dashboard, onboarding, nutrition, recovery, training, community, layout and accounts. No console or page errors were recorded. |
| HTTP and layout | 10 routes returned HTTP 200. The layout check inspected all ten at 320, 390, 768, 840, 1100 and 1440 px. |

Browser checks exercised persistence after reload, denied and simulated GPS, photo and video posts, routine and recipe reuse, a recovery-driven program change and a separate account build using the real Supabase client against a local HTTP fixture. Tested paths were `/`, `/home`, `/train`, `/compete`, `/social`, `/profile`, `/nutrition`, `/recovery`, `/coach` and `/welcome`. To reproduce, use the unconfigured sample app with Chrome or Chromium installed and run `npm run verify`. Set `CHROMIUM_PATH` if the browser is not detected.

## Before public release

- No native device, iOS simulator or Android emulator was available. Device GPS accuracy, camera access, system permission prompts, background transitions and native session restoration need physical testing. Native exports contain JavaScript bytecode and assets. No signed IPA, APK or AAB was produced.
- No live Supabase project, third-party OAuth credentials or AI keys were available. Hosted authentication, email delivery, Storage and cross-device behavior still require staging. Apple HealthKit, Android Health Connect, Garmin, Oura, Strava and WHOOP supply simulated readings. The coach is rule-based. Food-photo selection always offers the same three editable examples without analyzing or uploading the picture.
- `npm audit --omit=dev` reported **4 high and 8 moderate findings** across the Expo toolchain and SVG dependency tree, with zero critical findings. A scoped PostCSS update removed two earlier findings. Review and retest compatible upgrades before distribution. Avoid untrusted build inputs. The audit is separate from the passing build checks.
- There is no billing, acquisition telemetry or live campaign. Premium at $9.99 monthly or $79.99 annually is proposed. The [30-day plan](MARKETING_PLAN.md) includes store copy, FAQs, ten video scripts, club and creator outreach, daily work and retention measures. The first 1,000 profiles, 550 first-day sessions and 25% return rate in days 7–13 are targets.

## Three priorities this morning

1. **Run the walkthrough on a phone.** Save a friend's lift, record a short outdoor walk and try a barcode. Deny and re-enable permissions, reopen the app and check that the log survives.
2. **Create two staging accounts.** Verify private logs stay separate, share a friends-only image, remove the connection and check access after the signed link expires. Test a stale edit from a second device.
3. **Prepare a small club pilot.** Resolve the dependency findings, confirm provider permissions, publish privacy and deletion procedures, and establish abuse reporting and moderation. Then use the launch plan to recruit the first club and measure whether members return for a second session.
