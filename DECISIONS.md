# Decisions

- The explicit Night-1 scope defines acceptance. Build a usable app and real Supabase data path, with clearly named simulations where live integrations need separate approvals. No subscriptions are sold in this build.
- Launch into an explorable example. Keep a clean start available without requiring an email, and give the acquisition page its own route. This makes the first value visible before asking for personal data.
- Prefer a small, consistent metric vocabulary over country-specific unit guessing. Use metric units throughout and editable daily nutrition targets. Scores reward consistency with daily caps and must never be presented as a health diagnosis.
- Use a bounded first-party barcode catalog and explicit review of photo suggestions. Camera permission is optional. Unsupported products remain enterable by hand.
- The cloud machine has a read-only default npm cache location. Use a workspace cache for installation and headless checks. Keep machine-specific paths out of shipped configuration.
