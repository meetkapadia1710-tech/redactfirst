# RedactFirst demo script (3:00 max)

## 0:00–0:20 — Problem and promise

“Students and job seekers want specific resume feedback, but may not want to send their contact details with it. RedactFirst lets you review what will be shared first.” Show the promise line and select **Try sample resume**.

## 0:20–1:00 — Detect and review

Select **Find personal details**. Point out regex findings and the on-device model findings. Toggle one detected value. Go back to the text field, select a phrase, add it as a manual redaction, and run detection again.

## 1:00–1:30 — Approve the exact text

Compare the original and redacted preview. Point to the right-hand payload and say: “This exact redacted resume text is the only resume content in the feedback request.” Check the consent box and approve.

## 1:30–2:00 — Feedback and restoration

Show the route badge returned by Firebase AI Logic. For an on-device run, it says **Ran on-device**; a cloud fallback says **Ran in cloud**. Switch between placeholders and restored details.

## 2:00–2:25 — Long request routing

Use a longer fake resume that exceeds the configured **max_ondevice_chars** value. Explain that the app prefers cloud for this request. Point to the route badge, which reports where Firebase actually ran it.

## 2:25–2:50 — Reduced protection

In the development panel, select **Simulate unavailable model** and analyze the sample again. Show the persistent reduced-protection banner and regex-only findings. The approval control remains unchecked until the exact payload has been reviewed and approved.

## 2:50–3:00 — Metadata and close

“A completed run can write the route, category counts, protection mode, and app and prompt versions. It does not write resume text, tokens, or personal values.” Show the repository and Apache-2.0 license.

### Before recording

- Configure Firebase, App Check, Anonymous Auth, Remote Config, and Firestore if the demo includes live feedback or logs.
- Check the desktop Chrome version and Gemini Nano availability.
- Use only the built-in fake sample or other fake resume content.
- Keep the development simulation controls for the recording build only; production builds omit them.
