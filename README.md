# RedactFirst

**Review and approve redactions before getting AI feedback on your resume. Your original details stay on your device.**

RedactFirst is a desktop Chrome resume review app for students and job seekers. It helps people get useful AI feedback without sending names, email addresses, phone numbers, or home addresses as part of the resume text. The app detects likely personal details, shows an original and a redacted preview side by side, and waits for the user to approve the exact redacted text.

## How it works

```mermaid
flowchart LR
  A[Paste or upload .txt] --> B[Regex detection]
  B --> C[On-device only detail detection]
  C --> D[Review highlights and exact payload]
  D -->|User approves| E[Firebase AI Logic hybrid task]
  E --> F[Read route reported by SDK]
  F --> G[Restore unchanged tokens locally]
  G --> H[Feedback shown in this tab]
```

### Firebase AI Logic

- **src/ai/onDeviceDetector.ts** uses **InferenceMode.ONLY_ON_DEVICE** for name, address, organization, and other identifying detail detection. It never falls back to cloud.
- **src/ai/availability.ts** initializes the device model after a user action and reports download progress.
- **src/ai/taskRunner.ts** accepts the branded **ApprovedPayload** type and uses **PREFER_ON_DEVICE** for shorter approved payloads. Payloads over the Remote Config cutoff use **PREFER_IN_CLOUD**.
- The task route comes from **response.inferenceSource**. The installed Firebase SDK 12.19.0 reports **on_device** or **in_cloud**; unfamiliar or missing values are rejected instead of guessed.
- **src/ai/prompts.ts** contains the detector and feedback prompts. The only resume text in the feedback request is the user approved redacted payload.

### Other Firebase products

- **App Check** protects Firebase AI Logic requests. Local development uses its debug provider; production needs a real App Check attestation provider.
- **Remote Config** supplies the on-device character cutoff and prompt version, with safe local defaults.
- **Firebase Auth** signs in anonymously for metadata records.
- **Cloud Firestore** can receive one metadata record after a completed run. The record contains a timestamp, route, category counts, reduced-protection flag, app version, prompt version, and anonymous UID. It contains no resume text, tokens, or personal values.

## Privacy and limits

- The original text, token map, and feedback result stay in memory in the current browser tab. The app does not use local storage.
- Regex checks run locally. The optional model detector uses on-device-only mode. If it is unavailable, the app uses regex checks and shows a persistent reduced-protection notice.
- Review every detected item and the exact right-hand preview. Detection can miss details. You can add a manual redaction before running detection.
- Organization names are optional and default to included in the redacted text (their redaction toggles start off).
- Feedback uses Firebase AI Logic hybrid inference. A short request may run on the device or fall back to cloud; a long request prefers cloud. The route badge reflects the route Firebase reports.
- Token restoration is exact. A token that the model changes or drops is left as a placeholder and reported.
- Run metadata is optional and is only attempted after feedback completes. Firestore rules deny reads, updates, and deletes.
- Text files are read locally. PDF extraction is not included.
- App Check enforcement and Firebase network behavior depend on the project's Firebase Console settings. RedactFirst does not claim that detection catches every personal detail.

## Requirements

- Node.js 22.12+ (Node 24 is supported by the current toolchain)
- Desktop Google Chrome 139 or later for Gemini Nano
- A Firebase project with Firebase AI Logic enabled, Anonymous Auth enabled, and an App Check web provider configured

For on-device inference, enable **chrome://flags/#prompt-api-for-gemini-nano-multimodal-input** and restart Chrome. Chrome may need to download the model before the first request; that can take several minutes. Device eligibility can also depend on Chrome and device conditions.

## Local setup

1. Create a Firebase web app and enable Firebase AI Logic. The current setup in **src/config/firebase.ts** uses the Gemini Developer API backend.
2. Enable Anonymous sign-in in Firebase Authentication.
3. Create an App Check web app provider and copy its site key.
4. Copy **.env.example** to **.env** and fill the Firebase web config values and App Check site key.
5. For local App Check debugging, set **VITE_APPCHECK_DEBUG_TOKEN=true** in **.env**. Start the app, read the generated token from the browser developer console, then register it in Firebase Console > Security > App Check > Apps > your app > Manage debug tokens. Or put an already registered debug token in the variable. Keep it private and out of git.
6. In Firebase Console, check Security > App Check > APIs and confirm Firebase AI Logic is enforced. AI Logic setup may enforce it automatically.
7. Optional metadata logging requires a Firestore database with **firestore.rules** deployed.
8. Optional Remote Config values are **max_ondevice_chars** (default **6000**), **task_prompt_version** (default **v1**), and **min_regex_only_warning** (default **true**).

Run the app:

    npm install
    npm run dev

Before sharing changes:

    npm run lint
    npm test
    npm run build

There is a development-only Firebase AI Logic check with a fixed, non-resume prompt. The development panel also includes a switch to simulate an unavailable on-device detector. These controls are omitted from production builds.

## Try the sample

1. Open the app in desktop Chrome and choose **Try sample resume**.
2. Choose **Find personal details**. Review the category labels and any reduced-protection banner.
3. Toggle a highlight, then select some resume text in the paste field to add a manual redaction and run detection again.
4. Compare the original with the exact redacted payload on the right.
5. Check the approval box and choose **Approve and get feedback**.
6. Check the route badge and switch between placeholders and restored details.

Live AI requests are disabled until local Firebase and App Check configuration is complete.

## Design

The interface uses a custom Material 3 Expressive inspired system built from self-hosted Roboto Flex, Roboto Mono, and Material Symbols. Color roles, typography, shapes, motion, and detection category styling live in `src/theme/tokens.css`; typed role names are exported from `src/theme/tokens.ts`. Fonts and icons are bundled locally, with no third-party font or script requests at runtime.

The review layout keeps the original and the exact “Will be sent” payload visible side by side on wider screens; compact screens switch between those panes. The payload remains monospaced and tokenized. The approval card gets a primary-container surface, larger shape, and larger action so it stands out while leaving the payload readable. Theme selection is Auto/Light/Dark and stays in memory for the current tab. Open `/theme-preview` in a development server to inspect the token samples.

`DESIGN_NOTES.md` records source guidance, component decisions, and motion approximations. `docs/design/component-mapping.md` records the old-to-new component mapping. Existing before screenshots are in `docs/screens/`; new desktop and dark-mode gallery screenshots still need a full viewport capture before the visual gallery is complete.

## License

Licensed under the Apache License, Version 2.0. See **LICENSE**.
