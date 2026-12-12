<div align="center">

<img src="docs/icon.png" alt="QRly icon" width="120" height="120" />

# 🔳 QRly

**Scan and create QR codes on your phone: links, Wi-Fi, contacts, text and more.**

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-on--device-003B57?logo=sqlite&logoColor=white) ![Offline](https://img.shields.io/badge/100%25-offline-2ea44f) ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)

</div>

---

QRly scans and creates QR codes entirely on your phone. Share your Wi-Fi with guests, turn a contact card into a code, or scan a code safely, with no online QR services involved and no link ever opening without your confirmation. No account and no internet connection needed.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/1-home.png" alt="Home" width="220"/><br/><sub><b>Home</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/2-create.png" alt="Create" width="220"/><br/><sub><b>Create</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/3-preview.png" alt="Preview" width="220"/><br/><sub><b>Preview</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/4-library.png" alt="Library" width="220"/><br/><sub><b>Library</b></sub></td>
  </tr>
</table>

## ✨ Highlights

- Create eight types of QR code: plain text, website, phone number, email (with subject and body), Wi-Fi network, contact card, SMS and map location
- Validation for every type, so the code you share actually works
- Customize colors, background and image size (512, 1024 or 2048 px), and add an optional logo in the centre
- A warning when your colors are too low in contrast to scan reliably
- Preview before saving, with an editable title
- Scanner with flashlight toggle, on-device decoding and haptic feedback
- Scan results understood automatically: link, phone, email, Wi-Fi, contact, SMS, location or text, with Copy, Open and Save as QR
- Safe links: the full address is shown before anything opens, unsafe link types are refused and plain http links are marked "Not secure"

## 🔒 Privacy first

- **No account, no sign-up.** Open the app and start.
- **No internet required.** Everything is stored and computed on the device.
- **No ads, no trackers, no analytics.**
- Privacy policy: <https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.qrly/>

## Screens

1. **Home:** big Scan and Create actions, recent scans and saved codes.
2. **QR generator:** eight types with validation:
   - Plain text · Website URL (adds `https://` if missing; strict host check) · Phone (`tel:`) · Email (`mailto:` with optional subject and body) · **Wi-Fi** (`WIFI:T:…;S:…;P:…;H:…;;` with proper escaping) · **Contact** (vCard 3.0) · SMS (`SMSTO:`) · **Location** (`geo:lat,lng`, range-checked)
   - **Customization:** foreground color, background, image size (512, 1024 or 2048 px), optional **centre logo** (switches to error-correction level H and keeps the logo under 20% of the width), and a low-contrast warning (WCAG ratio < 3).
   - **Preview before saving**, with an editable title. Content too long for a QR code shows a friendly error.
3. **QR scanner:** the camera opens only when you start scanning; flashlight toggle; on-device decoding; haptic feedback; the result is parsed (URL, phone, email, Wi-Fi, contact, SMS, location or text) with **Copy**, **Open** (after confirmation) and **Save as QR**.
4. **My QR codes:** saved codes with thumbnails and search, plus scan history (latest 200, clearable).
5. **QR details:** a large live render, share the PNG with the native share sheet, copy content, rename, delete. If the saved image is missing it is re-rendered from the stored content.
6. **Settings:** save scan history, vibrate on scan, theme, delete all, privacy notes.

## Safety

- Links never open automatically. The full destination is shown in a confirmation dialog first.
- Only `http(s)`, `tel`, `mailto`, `sms` and `geo` can be opened. `javascript:`, `file:`, `intent:` and anything malformed are refused. Plain-`http` links get a "Not secure" badge.
- Camera permission is requested only when scanning starts. If it's denied, the screen explains why it's needed and links to system settings.

## How QR codes are made

- Encoding uses `qrcode-generator` (MIT, pure JavaScript) with our own UTF-8 byte encoder, so Arabic, accents and emoji work in both the CommonJS and ESM builds and on Hermes.
- The matrix is drawn with `react-native-svg` (horizontal runs merged into one path, 4-module quiet zone). Saving captures the view to PNG with `react-native-view-shot` at the chosen pixel size and stores it in `Documents/qr/<id>.png`. SQLite keeps only the relative path.
- Verified: generated matrices (Arabic plus emoji, Wi-Fi with escaped characters, vCard, at EC levels M and H) and an on-screen render were decoded back to the exact original content with OpenCV's QR detector.

## Data model (SQLite)

| Table | Columns |
| --- | --- |
| `qr_codes` | id, title, type, content, fields (JSON form values), style (JSON: fg, bg, size, logo), created_at, local_image_uri |
| `scan_history` | id, content, detected_type, scanned_at |

## Additional dependencies

| Package | Why |
| --- | --- |
| `expo-camera` | On-device QR scanning |
| `react-native-view-shot` | Exporting the rendered QR to a PNG for sharing |
| `qrcode-generator` | Local QR encoding (no network) |
| `expo-clipboard` | Copy content |

## Tests

`src/features/__tests__/qr.test.ts` covers matrix generation (finder pattern), UTF-8 byte encoding, the capacity limit, SVG path compaction, every payload builder (escaping in Wi-Fi and vCard), validation for each type, strict URL checks, detection round-trips (Wi-Fi with escaped `;` and `,`, SMS containing `:`, mailto query decoding, vCard, `www.` links), the safe-to-open allow-list and WCAG contrast.

## Native permissions

| Permission | When |
| --- | --- |
| Camera | Only when you open the scanner. Denial is handled with an explanation and a link to settings. |

## Getting started

Requirements: Node.js 20+ and npm. For a phone, install **Expo Go** or build a development client (see below).

```bash
npm install
npm start            # starts the Expo dev server; press a (Android) or i (iOS)
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Start and open on a device or emulator |
| `npm run typecheck` | `tsc --noEmit` with strict mode |
| `npm test` | Run the Jest unit tests |

### Production builds

The project uses Continuous Native Generation (no committed `ios/` or `android/` folders).

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
# or build locally (requires Android Studio / Xcode):
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Run `npx eas-cli@latest build:configure` once to create `eas.json`. The bundle identifiers in `app.json` (`com.offline.*`) are placeholders, so change them to your own before publishing.

## Offline guarantee

- No backend, no accounts, no analytics, no network requests anywhere in the code.
- All data lives on the device (SQLite and/or AsyncStorage). Static content ships as JSON in `src/data/`.
- Exports go through the operating system's share sheet; the app itself never uploads anything.
- The test for this: put the device in airplane mode and use the app normally.

## Architecture

```
src/
  app/            Expo Router screens (file-based routes). Only UI + wiring.
  components/
    ui/           Design-system kit: Text, Card, Button, fields, pickers, charts, onboarding…
    AppProviders  Safe area, theme, navigation theme, status bar
  hooks/          React hooks (data loading on focus, persisted preferences, settings)
  services/       Side-effects: notifications, sharing/export, domain services
  db/             SQLite schema, versioned migrations (PRAGMA user_version) and repositories
  features/       Pure business logic (no React, no I/O) + unit tests
  lib/            Pure utilities: money (integer minor units), dates (timezone-safe day keys), CSV, ids, validation
  types/          Domain models
  constants/      App identity, icon sets and other constants
  data/           Static JSON content
  theme/          Design tokens (colors for light/dark, spacing, radius, typography) and ThemeProvider
```

Principles:

- **Business logic is pure and tested.** Screens call repositories/services; calculations live in `src/features` and `src/lib`.
- **Money is stored as integers** in minor units (cents) and formatted only for display.
- **Dates are local calendar days** (`YYYY-MM-DD`). Day arithmetic happens in UTC on those keys, so daylight-saving changes and time zones never shift a day.
- **Light and dark mode** follow the system by default and can be overridden in Settings.
- **Accessibility:** every interactive element has a role and label; touch targets are at least 44pt; charts carry text descriptions.

## Shared dependencies

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | Runtime |
| `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation |
| `expo-sqlite` | Structured local database |
| `@react-native-async-storage/async-storage` | Small preferences (theme, currency, onboarding flag) |
| `expo-notifications` | Local (on-device) scheduled notifications. No push service is used |
| `expo-file-system`, `expo-sharing` | Writing export files and opening the share sheet |
| `react-native-svg` | Charts and rings |
| `@expo/vector-icons` | Icons |
| `expo-haptics` | Subtle tap feedback |
| `expo-clipboard` | Copy to clipboard |
| `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-font`, `expo-splash-screen` | Standard Expo app plumbing |
| `jest`, `babel-jest`, `@types/jest` (dev) | Unit tests |

Packages an app doesn't use have been removed from its `package.json`.

## Verification performed

- `npm run typecheck`: passes with `strict` and `noUncheckedIndexedAccess`
- `npm test`: all suites pass
- `npx expo export --platform android`: bundles successfully with networking disabled (`EXPO_OFFLINE=1`)
- Screens were rendered and exercised in a headless browser (light and dark) to check for runtime errors.

---

<div align="center">

**QRly** v1.0.0 · `com.mostafasultan.qrly` · Built with Expo + React Native + TypeScript

Made by [Mostafa Sultan](https://github.com/mostafa-sultan7)

</div>
