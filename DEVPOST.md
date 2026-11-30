# RedactFirst — Devpost description

## Review your resume before AI sees it

Students and job seekers often need detailed resume feedback but may not want to send their name, contact information, or home address to a cloud model. RedactFirst lets them inspect detected details and approve the exact redacted resume text before requesting feedback.

**Review and approve redactions before getting AI feedback on your resume. Your original details stay on your device.**

## What it does

- Checks resume text for emails, phone numbers, IDs, cards, URLs, dates of birth, postal codes, and address patterns.
- Uses Gemini Nano through Firebase AI Logic in on-device-only mode to look for names and other personal details. If the device model is unavailable, the app continues with regex checks and clearly shows reduced protection.
- Shows the original text and exact redacted payload side by side. Users can toggle detections or add a manual redaction.
- Requires explicit approval of the reviewed payload before calling Firebase AI Logic for feedback.
- Prefers on-device inference for shorter feedback requests and cloud inference for requests over a Remote Config cutoff. The route badge uses the route reported by the SDK.
- Restores only exact unchanged placeholders in the response. Changed or missing tokens remain placeholders.
- Writes only optional run metadata to Firestore.

## How Firebase AI Logic is used

**src/ai/onDeviceDetector.ts** creates the detector with **InferenceMode.ONLY_ON_DEVICE**, so it has no cloud fallback. **src/ai/taskRunner.ts** uses **PREFER_ON_DEVICE** for a shorter approved payload and **PREFER_IN_CLOUD** when the payload exceeds the configured character limit. It reads **response.inferenceSource** from Firebase AI Logic before displaying the route.

App Check, Remote Config, anonymous Auth, and Firestore metadata logging are initialized in **src/config/firebase.ts**, with typed defaults in **src/config/remoteConfig.ts** and metadata-only writes in **src/log/metadataLog.ts**.

## Built during the submission period

The submission includes the Vite and React application, local detection and exact token redaction, explicit consent gating, Firebase AI Logic hybrid routing, response restoration, privacy-focused UI, Firestore metadata rules, tests, setup documentation, and demo materials.

## Try it

Use the **Try sample resume** button for a fake-data walkthrough. A configured Firebase project is needed for live AI requests; the local UI and regex checks work before Firebase values are added. See **README.md** for setup.
