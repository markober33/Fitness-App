# Formbrio launch plan

**Run today. Lift tomorrow.**

**30-day goal** — 1,000 people finish setting up their own profile, 550 log a real session within 24 hours, and at least 25% of mature signup cohorts return to log in days 7–13. These are targets. No acquisitions, partnerships or retention results are claimed.

## 1. Start with the athlete who has two training logs

The first audience is English-speaking adults in the US who run two to four times a week, lift at least twice, and have a 5K, 10K or hybrid event on the calendar. Start with Austin-area recreational run clubs and independent gyms plus hybrid training creators with an engaged audience of 2,000–40,000. Choose partners whose members regularly ask how to fit lifting around running. A city is a recruiting focus, never a required profile field.

The moment to own is Tuesday morning after a heavy lift. A runner has intervals scheduled, slept badly and has 30 minutes before work. They can open three apps and decide what to skip. In Formbrio they can see both types of training, log the short night and open an easier session from the same screen.

**Positioning** — For recreational athletes balancing strength and endurance, Formbrio is the training log that puts today’s decision, the work you did and the people you train with in one place.

**What earns the switch** — A club captain posts a lift once. Every runner can save its sets, change the weights and count the workout toward a shared challenge. Nobody has to post a route, food diary or sleep score to take part. Prove this with two devices in a live pilot or the labeled sample feed in a demo. Avoid asking people to migrate years of data. Ask them to use Formbrio for the next two sessions.

**Expansion order** — Once two weekly cohorts hit the retention target, test a beginner walk-and-lift version. Competitive teams come later, after independent result verification and moderation are staffed. Avoid paid acquisition until two channels reliably produce a second logged session.

## 2. Release conditions and offer

Begin the 30-day clock when the public preview has an HTTPS origin, the sign-up path and two-account sharing work on that origin, telemetry consent is implemented, and the pilot has support coverage. Assign a founder to product and partner conversations, a growth lead to creator operations and editing, and an engineer to measurement and reliability. One founder can cover the first two roles.

- **Today’s build** opens a sample profile. Start free creates a clean local profile. Demo activity is local. The app supports hosted accounts when Supabase is configured. Live coaching, wearable access, photo inference, a large product catalog and billing are outside this preview. Always label simulated readings and photo suggestions in demonstrations.
- **Before a hosted pilot**, publish a privacy notice, deletion process, support address, community rules and a way to report abuse. Test device permissions, blocked GPS, data separation and media deletion. Review dependency findings, ad disclosures and health claims. Recruit consenting adults. Treat local-only previews as usability research until these prerequisites are met.
- **Invitation path** — Use the deployed origin followed by `/welcome`. Open the session selector, then choose Explore demo. Use Profile → Sign up on the hosted build for a club account. The current Start free path stays on-device. Make that distinction explicit at club onboarding. Prevent double counting by counting the hosted account once. Do not tell people their local history will migrate.
- **Referral loop** — After someone saves a shared routine, have the captain ask them to invite their next training partner. Profile → Copy invite link sends the public preview with `?ref=athlete`. Native sharing uses `EXPO_PUBLIC_WEB_URL`. The link contains no user ID. The friend creates an account, looks up the inviter under Social → People, requests a connection and saves a routine. A captain can repeat the prompt at the next meetup. No referral credits are promised.
- **Capacity fallback** — If the pilot fills, change campaign links to a consent-based signup form on the operator’s domain. Collect only email, preferred platform and an optional invite source. Use double opt-in, one confirmation, one weekly cohort invitation and an unsubscribe link. Delete unconverted entries after 60 days. Keep waitlist entries outside the user count. This form is an operating contingency, separate from the app.

## 3. Copy ready to use

### Landing page

**Run today. Lift tomorrow.**

Keep your runs, lifts, meals and recovery in one place. Pick a session that fits today and share the ones worth repeating.

**Start free** · **Explore demo**

| Section | Final copy |
|---|---|
| Train across sports | Track a run with GPS, log your working sets and see both count toward one weekly goal. |
| Plan around recovery | Log a meal, check your sleep and see when an easy walk might fit better than intervals. |
| Bring a training partner | Turn a friend’s workout into your next routine. Join a monthly challenge together or race the leaderboard. |
| Already using a running app and a lifting log? | See distance, training time and lifting volume in one four-week view. |
| Trading screenshots? | Save a shared routine with every set intact and adjust the weights as you go. |
| Keeping a separate food diary? | Save a recipe from the feed and log the portion you ate, including its calories and macros. |
| Final call | Give your next two sessions a home. Start free. |

### Store listing and web metadata

**App name** — Formbrio

**iOS subtitle** — Run, lift and recover together

**Google Play short description** — Log runs, lifts and meals. Save shared routines and train with friends.

**Promotional copy** — One week. Two kinds of training. See your runs and lifts together, then save a friend’s workout and make the next session yours.

**Long description**

Your run and your strength session belong in the same week. Formbrio helps you see both, review your recovery and decide what fits today.

- Log sets, reps and weight. Save routines and track personal records.
- Time a run, walk or ride with foreground GPS. Log a swim manually.
- Track meals and macros. Turn a recipe from your feed into a serving in your diary.
- Record sleep, resting heart rate and HRV. Review an example plan and adjust your goal.
- Join a challenge or keep your score private. Share a workout without a map of your home.

Explore a sample profile before you start. Local logs stay on this device. Sharing with other people requires a hosted account. Wearable imports and food-photo examples are simulated in this preview. Coaching uses local rules. Food and recovery estimates are for general fitness tracking.

**Store keywords** — workout,gym,sets,reps,strength,cardio,5k,10k,cycling,macros,meal,sleep,hrv,routine,challenge

**Web title** — Formbrio | Lift, run and recover together

**Meta description** — Track runs, lifts, meals and recovery in one place. Plan your next session, save shared workouts and join optional challenges with Formbrio.

**Social title** — Formbrio | Run today. Lift tomorrow.

**Screenshot sequence** — Lead with Home and the weekly goal. Show Train with a real set, Social with a saved routine, Nutrition with half a serving and Compete with the opt-in control. Use a test account with consent and fictional content. Add platform badges only after store approval.

### Objection handling

| Question | Answer |
|---|---|
| Do I have to give up my current tracker? | Try one run and one lift here this week. Your other tracker can stay exactly as it is. |
| Does it work without a gym or watch? | Yes. Start a walk, choose a bodyweight routine or log your own sleep. |
| What happens to my route? | GPS fixes are used to calculate distance and discarded. Check your photos and videos for identifiable locations before sharing them. |
| Can people see my recovery? | Readings are private. You decide which posts to share, whether to compete and whether to publish a region. |
| Does it sync with my watch? | The preview demonstrates imports with simulated readings. It does not read your watch. |
| How accurate is photo logging? | The preview offers example foods. You choose a match, verify the label and edit the portion before logging. |
| Are rankings fair? | Daily credit is capped. A check mark identifies a reviewed rating. Other scores and monthly challenge results are self-reported. |
| Is there a subscription? | Core tracking and challenges are free. Premium is proposed. There is no checkout or automatic renewal in this build. |
| Where did my sample data go? | Starting a personal local profile replaces the demo. Hosted accounts use separate storage. |

## 4. Ten short videos to produce

Shoot one vertical 1080 × 1920 master per concept. Use a human demonstration, large captions and the actual app. Keep essential controls above platform overlays. Show the result by second three, close on one action and cut back to the opening frame. Export clean masters for Reels, Shorts and TikTok. Use a sample badge for example data. No added soundtrack is necessary.

| # | First two seconds, spoken and captioned | Seconds 2–13, shot and narration | Seconds 13–20, proof and call |
|---|---|---|---|
| 1 | “Where did my leg day go?” | Hold a pair of trainers over the gym floor. Cut to Recent activity. “Yesterday I lifted. Today I ran. Here’s the week with both in it.” | Tap Weekly progress. “Try logging your next two sessions together.” |
| 2 | “My coach sent me nine sets. I typed zero.” | Open Maya’s sample post. “Save routine. Now I’ve got all three movements. I can change just my last set.” | Edit weight and start. “Send this to whoever writes your workouts.” |
| 3 | “Five hours of sleep. Still doing intervals?” | Show Tempo run, enter five hours in Recovery and cut to the plan. “The preview suggests a walk. I get to choose.” | Open the alternatives. “Try changing one reading in the demo.” |
| 4 | “Here’s my run. Where’s my house?” | Finish a short foreground GPS session on a neutral test route. “My friends get the distance and time. The app discards the coordinates.” | Show the activity post without geotags. “Check your sharing settings before your next run.” |
| 5 | “I ate half the recipe. Why log all of it?” | Save a recipe from the feed. “One serving is 440 calories. I’m entering point five.” | Show the 220 kcal total. “Save a breakfast for tomorrow.” |
| 6 | “Can a fifteen-minute walk count?” | Log a walk, open Compete and expand scoring. “One active day earns 25 points. Ten minutes adds five. Daily time credit stops at ninety minutes.” | Show the breakdown. “Pick a goal you can repeat.” |
| 7 | “My gym partner and I never train at the same time.” | Use two consented pilot accounts. “She posts Monday’s lift. I save it Tuesday and change my load.” | Show both copies. “Invite one person who’d use your routine.” |
| 8 | “My watch is on the charger.” | Leave the watch in frame. “I can enter time and distance myself. The next session still shows up in my week.” | Show the manual label. “Try a phone-only session.” |
| 9 | “North or South? A lift counts on either side.” | Open the monthly team challenge. “Choose a team. Finish a run or lift. The session moves your team total.” | Cut between totals on a test account. “Which team would your club pick?” |
| 10 | “Can I train without joining a leaderboard?” | Start a clean profile. “Ratings start off. My logs stay private. If I join, I can leave my city blank.” | Open Privacy and sharing. “Explore the demo before you decide.” |

Post the same concept across the three channels within 24 hours. Rotate 07:00 and 18:00 Central. Compare the first 1,000 impressions per variant after 48 hours. Test the opening shot separately from the CTA. Retain clips with at least 65% three-second hold and 30% completion. If reach is small, use comments and observed clicks as directional signals. Choose the winning clip by activated profiles per 1,000 views once there are 20 activations per variant.

### Outreach ready for personalization

**Creator invitation**

> Hey [first name], the point you made in [specific post] about fitting a run around heavy squats is exactly what we’re testing. Would you try logging one lift and one run in Formbrio and show what worked or got in the way? We’d like one 20-second vertical clip with your honest take. What’s your rate for organic use on your channel? We’ll agree on fees, disclosure and reuse rights in writing first. Here’s the sample profile [tagged preview link].

**Club captain or gym owner**

> Hi [name], could I host a ten-minute demo after [specific meetup]? I’ll bring a three-exercise routine your members can save, a phone-only walkthrough and a private club example. No routes or recovery numbers need to be posted. If members want to try it, I’ll return a week later to hear what made the second session easier or harder. Would [date] work?

**Member-created story**

> You turned a shared workout into a session this week. Would you record the two taps that helped most and one thing you’d change? A screen capture with example data is enough. Please leave names and health details out. We’ll ask separately before reposting and agree credit and compensation with you.

**One follow-up after five days**

> Hi [name], here’s the 15-second example I mentioned [link]. If it fits your group, I can bring the demo to [event]. If now’s a bad time, I’ll leave it here.

Use only permitted channels. Ask moderators before posting. Log permission, date, rate, agreement and disclosure status. Stop after the follow-up or any decline. For a paid post, disclose the relationship prominently in the video and caption and use the platform’s branded content setting.

## 5. First 1,000 profiles

These are planning assumptions for one month. Each profile gets one acquisition source. Deduplicate invited athletes already counted via a creator or club. A visit here means a unique eligible visitor attributed by the first non-direct touch in a seven-day window.

| Channel | Operating assumption | Visitors | Profile rate | Profiles |
|---|---|---:|---:|---:|
| Founder short-form | 40 posts or variants across three channels, 320,000 total views at 1% click-through | 3,200 | 10% | 320 |
| Clubs and gyms | 15 approved demos or partner newsletters with 60 unique visits each | 900 | 25% | 225 |
| Creator collaborations | 10 partner clips averaging 150 visits | 1,500 | 15% | 225 |
| Direct opt-in invitations | 500 warm contacts or requested pilot invites with 70% visiting | 350 | 40% | 140 |
| Member referrals | 300 sharers bringing 1.5 unique visitors on average | 450 | 20% | 90 |
| **Total** | **Stretch case** | **6,400** | **15.6% blended** | **1,000** |

If founder views reach only half the target and everything else holds, the plan yields 840 profiles. At 25% conversion, closing the 160-person gap takes 640 more qualified club visits, about 11 additional partner sends at the modeled volume. Reforecast on days 7, 14 and 21. Extend the horizon if the numbers do not support 30 days. Never compensate with unsolicited mass messages.

**Proposed operating cap** — $1,500, subject to approval before spending. Reserve $1,000 for up to five small paid creator tests at negotiated rates, $300 for three club events and $200 for captioning or accessibility edits. Seek another five voluntary collaborations with genuine mutual value. Never presume free participation. The no-spend version uses founder-led recordings, virtual club walk-throughs and approved posts only. No purchases or outreach have been made.

### 30-day operating calendar

Every day, the founder reviews overnight support and replies to real questions. Growth publishes one vertical master across the three channels, logs first-touch links and keeps an opt-in list. On ten days marked **variant**, publish a second cut with a different opening shot. Engineering checks sign-up, save errors and privacy reports before promoting a new cohort. Suppress reminders after conversion or opt-out. Days 1–7 are for a closed pilot, 8–14 for launch week and 15–30 for retention and expansion.

| Day | Lead | Action and output |
|---:|---|---|
| 1 | Founder | Recruit ten runners who lift and ten lifters who run from existing contacts. Ask how they chose yesterday’s session. Film hook 1 with example data. |
| 2 | Engineering | Validate source tags, demo exclusions, opt-out and a second-device login. Publish hook 10. Run five timed onboarding sessions. |
| 3 | Growth | Map 30 clubs or gyms and 40 relevant creators. Send ten personalized invitations in each category. Publish hook 2 and a **variant** opening on the saved sets. |
| 4 | Founder | Watch five more people save a lift without help. Ask moderators of three running or strength groups for permission to share a demonstration. Post hook 3. |
| 5 | Growth | Host the first captain demo. Provide a hands-on routine, a QR link and a private-club walkthrough. Publish hook 4 with a **variant** opening on the blank map area. |
| 6 | Engineering | Fix the two most frequent points of friction, then repeat the first-session test with five new people. Publish the serving calculation from hook 5. |
| 7 | Founder | Review the first 50-profile target. Interview people who stopped before saving. Publish hook 8. Delay broad promotion if anyone reports a data leak or if fewer than 40% of mature profiles activate. |
| 8 | Growth | Publish the public preview and hook 1 with a **variant** focused on weekly progress. Send the first 100 requested invites. Ask captains to schedule two club demos. |
| 9 | Founder | Run the second demo with two test accounts. Post hook 7. Follow up once with interested day-3 creators and confirm disclosure terms. |
| 10 | Growth | Publish hook 9 and a **variant** naming the two teams in the first frame. Invite two partner groups into the existing monthly team challenge. Explain the UTC reset and optional visibility. |
| 11 | Founder | Share a useful four-week training example in approved communities. Answer questions in the thread. Publish hook 6 with daily score limits. |
| 12 | Growth | Release partner clips 1–2, each with its own tagged path. Send the second 100 requested invites. Publish hook 2 with a **variant** showing a weight edit. |
| 13 | Founder | Host a run-club and gym exchange. Ask members to choose one shared workout and set a time to repeat it. Film a consented recap or recreate the flow with test accounts. |
| 14 | Engineering | Check the 200-profile milestone, first mature D7 cohorts, errors by platform and partner conversion. Publish a screen recording resolving the most common question. |
| 15 | Growth | Send a second-session prompt to consenting one-log athletes. “Your first session is in. What fits today, a walk or a lift?” Post hook 3 with an easier-session **variant**. |
| 16 | Founder | Hold two virtual office hours for captains. Recruit five more partners and share the recipe-to-log flow. Publish hook 5 with a real label comparison. |
| 17 | Growth | Release clips 3–4. Send 100 requested invites. Test a **variant** of hook 7 ending on Profile → Copy invite link. Count referred profiles and second sessions. |
| 18 | Engineering | Check the 500-profile target. Compare completion on /welcome and demo-first journeys. Fix the largest verified drop before requesting additional traffic. Publish a walkthrough of the fix. |
| 19 | Founder | Ask three returning members to record their routine workflow. Agree usage terms before reposting. Publish a beginner bodyweight example with a captioned cue. |
| 20 | Growth | Run two club workshops. Publish clips 5–6 and a hook 8 **variant** contrasting manual and GPS input. Review permission-denial feedback. |
| 21 | Engineering | Reforecast from actual visits and activations. Inspect the first mature 14-day repeat cohorts. Publish a weekly recap using only approved aggregate figures. |
| 22 | Founder | Test a second club newsletter with “Save our warm-up” as the only CTA. Send 100 requested invites. Publish hook 2 with a warm-up example. |
| 23 | Growth | Check the 750-profile milestone. Run the most effective approved partner format again. Release clips 7–8 and a hook 9 **variant** showing a solo challenge. |
| 24 | Founder | Interview five users who logged once and five repeat users. Ask what they reopened Formbrio to do. Publish one answer with permission, otherwise demonstrate the task directly. |
| 25 | Engineering | Audit onboarding by screen width, sign-up confirmation and failed saves. Test account deletion handling internally. Publish a privacy settings tour. |
| 26 | Growth | Release the final two partner clips. Send the last 100 requested invitations. Publish a **variant** of the highest-activation hook, holding the CTA constant. |
| 27 | Founder | Host a captain roundtable and complete the remaining partner activations toward 15. Ask each club which routine members actually repeated. Publish an approved recap. |
| 28 | Engineering | Compare qualified cohorts by source, retention and cost. Run five voluntary pricing interviews with returning users. Publish the free-versus-proposed comparison with no checkout link. |
| 29 | Growth | Share the strongest member workflow with written permission. Ask existing participants to invite one partner for next month. Show how to leave a challenge and keep tracking. |
| 30 | Founder | Count unique personal profiles against 1,000, report activated and retained cohorts separately, publish a transparent pilot recap and book the next four partner dates only if quality gates hold. |

## 6. Measurement and monetization

### Measurement plan for day one

Telemetry is a proposed, consent-based launch implementation. This build contains no ad tracker or third-party analytics. Until measurement is deployed, use observed pilot sessions and anonymized aggregate counts with their denominator. Record missing data as unknown. Never imply that uninstrumented actions have been measured.

Use only a random analytics ID, UTC event time, platform, build version, approved source tags, experiment assignment and a demo flag. Use a separate controlled identity mapping for deduplication, minimize retention and support deletion. No names, emails, message contents, region, GPS, biometric values, photos, meal text or raw exercise data go to analytics. Suppress cohort breakdowns below 20 people. Show an explicit consent choice before nonessential tracking. Report consent coverage alongside results.

Use `/welcome?utm_source=club&utm_medium=qr&utm_campaign=first_month&utm_content=lift_a` as the link pattern. Keep the source list bounded to founder, club, creator, direct, referral and unattributed. Map the existing `ref=athlete` link to referral. Never encode a member’s identity in a URL.

| Metric | Definition and collection point | Pilot target and response |
|---|---|---|
| Acquisition | Distinct non-test hosted accounts with first successful `profile_created`. Record after the first private snapshot is acknowledged. | 1,000 in 30 days. Report demo starts and waitlist entries separately. |
| Landing conversion | Cohort’s new profiles within seven days divided by unique eligible `landing_view` visitors. Track `demo_opened` and `setup_started` between these points. | 15.6% blended. Below 10%, simplify the account explanation before buying traffic. |
| Activation | Distinct profiles with a first successful `session_saved` within 24 hours divided by profiles at least 24 hours old. Exclude examples, draft starts and edits. | 55%. Below 40%, suspend broader distribution and observe five first logs. |
| Time to value | Median and 90th percentile from `profile_created` to first completed manual save. Report GPS workouts separately because the clock includes exercise time. | Median under three minutes, p90 under eight. Remove unnecessary fields if missed. |
| Second session | Profiles logging sessions on two different days in the first seven days divided by all profiles with a full seven-day window. | 35%. Test a single opt-in prompt before adding reminders. |
| D1, D7, D30 retention | Distinct original profiles with a session save on elapsed day 1, days 7–13, or days 30–36 respectively, each divided by profiles old enough to finish that window. | 20%, 25%, 15%. D30 is unavailable at day 30. Review each cohort after day 36. |
| Cross-sport adoption | Users with both a strength and endurance save in their first 14 days divided by all 14-day mature activated users. | 30%. If lower, interview single-sport users about the second workflow. |
| Shared plan reuse | Distinct users logging a saved shared item within seven days of `item_saved` divided by mature savers. Derive a yes/no reuse event locally. | 25%. Check the post-to-log path if saves rarely convert. |
| Referral | Unique people clicking Invite, unique tagged arrivals, profile completions and activations by that source. Count each separately. | 450 arrivals and 90 profiles. No individual referral attribution is needed. |
| Reliability and privacy | Failed commits divided by attempts, crash-free sessions and confirmed unauthorized disclosures. Test permissions and dry-run incident response. | Under 1% failed saves, at least 99.5% crash-free, zero exposures. Halt affected flows immediately on a confirmed exposure. |
| Channel cost | Approved spend per channel divided by net new activated profiles attributed to it. Exclude organic accounts from a paid denominator. | Pilot cap of $10 per paid activation. Pause a channel above cap after 20 activations. |

### Pricing tests

- **Free** keeps basic training, records, food logging, social participation, ratings, leaderboards and available core connections. Keep privacy, deletion and data access free.
- **Proposed Premium** costs **$9.99 monthly or $79.99 annually**. Annual pricing saves $39.89 against twelve monthly payments. Reserve advanced cross-sport analytics, personalized programming, deeper coaching and higher recognition limits for a validated service. The current preview does not collect money.
- **Timing** — After four logged weeks, show a preview of a deeper training trend. After a second completed plan, offer a more detailed next block. Only after real photo inference launches, show a clear allowance and offer expanded recognition at its limit. Keep manual logging available. Never show an upsell in a low-recovery warning.
- **Validation** — Begin with 15 voluntary interviews. Then test an interest-only screen labeled “Planned feature. No charge.” Once billing, restore purchases, cancellation, tax and refund paths are certified, compare offers with a randomized holdout. Track `offer_viewed`, `purchase_started`, `purchase_confirmed`, renewals, cancellations and refunds. Do not count clicks as paid demand.
- **Gate** — Target 3% paid within 30 days among mature eligible free accounts and at least 60% 90-day paid retention. Compute each with the full eligible cohort denominator. Compare free D7 against the holdout. Stop if free retention falls more than two percentage points or if billing complaints rise above 1% of purchases. Small pilot samples warrant more observation before a general rollout.

Only after repeat usage is established, test club dashboards with independent gyms, then sponsored competitions with adjudication. Coaching marketplaces and organization administration follow separate consent, trust and safety reviews.
