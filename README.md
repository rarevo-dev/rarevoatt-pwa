# RarevoAtt Web App (PWA)

The employee attendance app for iPhone (and any browser), at **https://att.rarevoindia.com/app/**.
It is built from the same Flutter code as the Android app ([rarevoatt-mobile](https://github.com/rarevo-dev/rarevoatt-mobile)),
so the screens and features are the same.

## What is in this repo
- `web/`: the page, install settings (`manifest.json`), icons, service worker (`sw.js`: offline + push notifications)
  and the Face ID / Touch ID helper (SimpleWebAuthn browser bundle).
- `MOBILE_REF`: which branch or tag of rarevoatt-mobile to build. Set it to the app's release tag (e.g. `v1.2.0`).
- `build.sh`: builds into `dist/app/`.
- `deploy/`: nginx config and the `pwa` service for the VPS compose file.

## Release
Change `MOBILE_REF` (or run the workflow with a ref) and push to `main`. GitHub Actions builds and deploys;
the admin site forwards `/app/` to the `pwa` container, so the API and passkeys share the same domain.
Repo secrets: `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS` (same as the other RarevoAtt repos).

## Web app vs Android app
| | Android app | Web app (iPhone) |
|---|---|---|
| Arrival detection | In the background | While the app is open |
| Automatic check-out on leaving | In the background | While open; otherwise the server closes the day after the shift |
| Fingerprint / Face | Phone unlock | Face ID / Touch ID passkey, checked by the server |
| Shift reminders | Scheduled on the phone | Push from the server (add to Home Screen first, iOS 16.4+) |
| Offline | Yes | Yes (after the first open) |
