# Formbrio data service

The sample app runs without configuration. For hosted accounts, use the Supabase Data API, Auth and Storage in the same project. The app reads only public client settings at bundle time. Never put a service role, secret key or database password in Expo configuration.

## Run the policy suite

From the repository root, run `npm ci` followed by `npm run test:db`. The suite creates an isolated, in-memory PostgreSQL database with PGlite. It defines the minimum Supabase platform objects for the test runner, executes all migrations and seed SQL, changes to non-owner roles with separate test identities, and asserts allowed and rejected operations. It does not contact a hosted instance, send emails or start containers.

## Local Supabase with Docker

With Docker and the Supabase CLI available, run at the repository root

```sh
supabase start
supabase status
```

A new local stack applies migrations in filename order and loads the disposable seed. `supabase db reset --local` recreates the local database and **erases local data**. Use it only on a disposable stack. No fixture has login credentials. Use signup in the app to create your own account.

Copy the local API URL and **publishable** key from the CLI into an untracked `.env.local` at the repository root. The legacy anon key also works. Set `EXPO_PUBLIC_SUPABASE_URL` to the API URL and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the public key. Restart Expo or rebuild the exported bundle. Devices must be able to reach the API. Loopback on a phone points to the phone itself. Use a private development network or an HTTPS project for device tests.

## Hosted staging

1. Create a dedicated Supabase project with Auth and Storage. Link the CLI to this project using `supabase login` and `supabase link --project-ref "$PROJECT_REF"`.
2. Review `supabase db push --dry-run`, verify the target, then run `supabase db push`. Keep `seed.sql` and local-only Auth settings out of hosted projects. Leave `formbrio_private` off the exposed schema list.
3. Enable email/password auth, email confirmation and password policies. Configure the Auth site URL and allowed redirects for your HTTPS deployment. The app uses password login after confirmation. Register the two public build settings above and rebuild.
4. Create two test accounts. Confirm each can restore its own logs and cannot see the other's private metrics. Send and accept a friend request. Share a friends-only image, reply, remove the connection and refresh both feeds. Previously issued signed URLs may remain usable for 15 minutes. Verify that a denied private club request cannot access posts, and that contest opt-out removes standings.
5. Before a public release, review audit logging, retention and deletion processes, backups, sizing, abuse reporting, moderation and Auth rate limits with the operator. Video uploads preserve the supplied file and may include metadata. Only share files you trust. Keep the bucket private. Clean up orphaned Storage objects through the Storage API if an upload is interrupted.

## Authorization and limits

- Only the owner can read a private snapshot. `POST /rest/v1/rpc/save_snapshot` accepts `account_id`, `snapshot` and `expected_revision`, where zero means creation. The RPC returns the next revision or HTTP 409 on conflict. The app must reload a conflicting revision. The SQL payload cap is 16 MiB. Hosting limits can be lower.
- `POST /rest/v1/rpc/read_community` returns signed-in profiles, discoverable club headers, the latest 100 visible posts, associated likes and replies, and up to 250 recent messages for the caller. It also returns authorized memberships, friendships and challenge entries. Pilot boards filter the directory locally. Move search, boards and older histories to cursor-based queries before scaling past a small cohort.
- Community table writes use explicit column grants and row-level security. Authenticated users see public posts and public club activity. Friends must mutually consent to new messages. Removing a friend revokes access to friends-only posts and retains prior messages for the participants. Closed club members need owner approval. Authors retain access to their own posts.
- Score publication is optional. Only trusted database operators can set `athletes.verified` after validating a score against independent evidence. This marks that score only. A changed score clears verification. Scores and monthly challenge entries remain self-reported, unsuitable for prizes without adjudication. Opting out removes entries and clears published regions.
- Native auth tokens are split into SecureStore values. The web SDK uses browser storage on the current origin. Media uses the private `post-media` bucket and owner-prefixed, random object names. Images are re-encoded as JPEG. Storage enforces a 25 MiB file limit. Server policy checks whether the caller may access the associated post before issuing new signed links.
