# RedactFirst sample-flow test (Step 2)

Use fake sample content only. Never paste or send `.env` values, App Check tokens, or real personal information to a chat or issue.

1. Start the app with `npm run dev`, open it in desktop Chrome, open DevTools, then hard-reload the page (`Ctrl+Shift+R`). Expected: the page loads; no secret values or resume text appear in console output. If debug mode is enabled, the SDK may print its debug token in DevTools.
2. Open **Developer diagnostics** in the bottom-right corner, then choose **Check App Check and Auth**. Expected after Firebase setup: every listed environment key reports only `set` or `EMPTY`; App Check reports `OK`; anonymous Auth reports `yes` and at most a six-character UID prefix. The full token and UID are never shown.
3. Choose **Try sample resume**, then **Find personal details**. Review the right-hand **Will be sent** preview. Expected: detected email, phone, URLs, and fake PAN ID are represented by tokens. If the on-device model is unavailable and the sample name is still visible, use **Edit resume text**, select the name, add it as a manual redaction, and detect again. Do not approve a payload that still contains details you want removed.
4. Tick the exact-payload consent checkbox and choose **Approve and get feedback**. Expected: feedback appears and the route badge reflects the SDK response (`Ran on-device` or `Ran in cloud`). Diagnostics records only the selected inference mode, reported route, elapsed milliseconds, and error code.
5. Change a redaction toggle after approval. Expected: approval is cleared, the checkbox is unchecked, and the approval button is disabled until the exact preview is reviewed and approved again.
6. Open **Developer diagnostics** and choose **Force model unavailable**, then return to the review flow or run detection again. Expected: detection stays regex-only, the persistent reduced-protection banner appears, and the send action remains blocked until the consent checkbox is checked again. This simulation does not make a cloud call during detection.
7. Paste or create a synthetic resume longer than `max_ondevice_chars` (Remote Config default: 6000 characters), detect, review, and approve it. Expected: diagnostics shows `PREFER_IN_CLOUD`; the route badge says `Ran in cloud` only if Firebase reports `in_cloud`. A cloud route is not assumed if the request fails or Firebase reports otherwise.
8. Choose **Clear session**. Expected: resume text, spans, consent, result, errors, and last AI-call diagnostics are cleared from the page. The diagnostics panel may still show service configuration and anonymous sign-in status.

## What to send me if a step fails

- The first relevant DevTools console error, after removing all API keys, App Check tokens, UID values, resume text, email addresses, phone numbers, names, and other personal details. Keep only the error code and short safe message when possible.
- The Diagnostics panel values: environment `set`/`EMPTY` statuses, provider type, debug on/off, App Check status and error code, anonymous Auth yes/no and shortened UID prefix, AI mode/SDK route/latency/error code, and model status. Do not copy any token or full UID.
