# Persona Atlas Social Capture

English-first Chrome/Edge Manifest V3 extension for user-initiated social
profile analysis.

## What it does

- Runs only after the user opens their own supported profile and clicks the
  extension.
- Reads the currently visible profile and recent post text.
- Shows a preview before any upload.
- Requires an explicit ownership/permission checkbox.
- Sends only the reviewed capture to Persona Atlas for AI-generated reflection.
- Never reads cookies, passwords, private messages, or unrelated tabs.

## Supported pages

- X / Twitter profile pages
- Threads profile pages
- Instagram profile pages
- LinkedIn profile pages

DOM selectors may change when platforms update their interfaces. The extension
is intentionally user-triggered rather than a background scraper.

## Local installation

1. Open `chrome://extensions` or `edge://extensions`.
2. Enable Developer mode.
3. Choose **Load unpacked**.
4. Select this `extension` folder.
5. Open your own supported social profile.
6. Click the Persona Atlas extension and review the capture.
7. For local testing, set the API endpoint to `http://127.0.0.1:8787`.

## Production endpoint

`https://persona.creatorreplyai.com`

## Review boundary

Platform terms, API permissions, and market-specific privacy rules must be
reviewed before public distribution. This extension is not affiliated with X,
Meta, Instagram, Threads, or LinkedIn.
