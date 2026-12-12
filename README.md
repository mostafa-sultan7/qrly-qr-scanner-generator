# QRly

QRly is a QR scanner and generator that runs entirely on the phone, without any online QR service. You can make codes for Wi-Fi, contacts, links and more, and scanning never opens a link until you've seen the full address and confirmed.

<p align="center">
  <img src="docs/screenshots/1-home.png" width="200" alt="Home" />
  <img src="docs/screenshots/2-create.png" width="200" alt="Create" />
  <img src="docs/screenshots/3-preview.png" width="200" alt="Preview" />
  <img src="docs/screenshots/4-library.png" width="200" alt="Library" />
</p>

## Features

- 8 types: text, URL, phone, email, Wi-Fi, contact (vCard), SMS, location
- Colors, size (512 to 2048 px) and an optional logo in the middle
- Warns you when the colors don't have enough contrast to scan
- Scanner with flashlight and haptic feedback
- Detects the type of a scanned code and shows the right actions
- Saved codes and scan history
- Share any code as PNG

It works fully offline. No account, no ads, no analytics, and nothing gets uploaded anywhere.

## Running it

You need Node 20+.

```bash
npm install
npx expo start
```

Then press `a` to open it on an Android emulator, or scan the QR code with Expo Go.

To run the tests:

```bash
npm test
npm run typecheck
```

For a release build: `npx expo prebuild` and then `npx expo run:android --variant release`, or use EAS Build.

## Built with

Expo + React Native, TypeScript, Expo Router, SQLite (expo-sqlite), expo-camera.

```
src/
  app/         screens (Expo Router)
  components/  UI components
  db/          SQLite schema and queries
  features/    business logic + tests
  lib/         helpers (money, dates, ...)
  data/        static JSON content
```

## A few notes

- Unsafe link types (`javascript:`, `file:`, etc.) are refused, and plain `http` links are marked as not secure.
- Arabic text and emoji are encoded as UTF-8 so they scan correctly on other phones.

## Privacy

Privacy policy: https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.qrly/
