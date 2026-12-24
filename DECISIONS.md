# Decisions

- The explicit Night-1 scope defines acceptance. Build a usable app and real Supabase data path, with clearly named simulations where live integrations need separate approvals. No subscriptions are sold in this build.
- Launch into an explorable example. Keep a clean start available without requiring an email, and give the acquisition page its own route. This makes the first value visible before asking for personal data.
- Prefer a small, consistent metric vocabulary over country-specific unit guessing. Use metric units throughout and editable daily nutrition targets. Scores reward consistency with daily caps and must never be presented as a health diagnosis.
- Use a bounded first-party barcode catalog and explicit review of photo suggestions. Camera permission is optional. Unsupported products remain enterable by hand.
- The cloud machine has a read-only default npm cache location. Use a workspace cache for installation and headless checks. Keep machine-specific paths out of shipped configuration.

## Verification findings

- Browser automation exposed an unnecessary external QR worker in Expo Camera’s web entry point. Use Expo Camera on native and the browser’s own BarcodeDetector when supported. A typed code also works offline. Three packaged examples ship with the build. Label data from a new code is reusable from the athlete’s private meal history. Shared food cards omit the barcode.
- A centered crop cut off the runner on small screens. Measure the card and anchor the image to its subject. Constrain training photos to the actual card and test their rendered width on every web run.
- React Native Web keeps the underlying page mounted while a dialog is open. Scope the barcode test to the dialog so it clicks the visible action. Wait for submission to finish before reloading posts.
- Use the Expo SDK 54 compatibility set and a scoped PostCSS 8.5.35 override for Metro. The npm audit count dropped from 14 to 12. Remaining findings span the Expo build chain (tar, image-size and glob matching) and the SVG selector stack (css-select, css-what and domutils). Avoid untrusted build inputs. The application renders programmatic SVG paths and icons, and never parses user-supplied SVG or CSS. Revisit patched compatible releases before distribution. Forcing cross-major parser and bundler overrides without testing their changed APIs can break native builds.
- Native routes use the formbrio scheme. Web routes use path-based history and static-host fallback to index.html. Invite links contain only a channel tag, no athlete identifier. Native sharing requires EXPO_PUBLIC_WEB_URL to point at a deployed web origin.
- A second export with test credentials reused the previous demo bundle. Key Metro’s transform cache by the four public account and sharing settings. Verify the configured path with a separate browser export, a local HTTP fixture and a session round trip. The ordinary build stays free of test credentials.
- A second pass at 320 px showed low contrast for Quick log in dark mode and a wrapped row of tool shortcuts. Keep dark ink over lime, use text-only shortcuts on very narrow phones and preserve tap widths. Include expo-system-ui so Android can follow the device theme.
