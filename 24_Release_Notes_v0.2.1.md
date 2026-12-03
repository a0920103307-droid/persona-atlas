# Persona Atlas v0.2.1

English-first social persona cards built from a profile you explicitly choose.

## Download

[persona-atlas-extension.zip](https://github.com/a0920103307-droid/persona-atlas/releases/download/v0.2.1/persona-atlas-extension.zip)

SHA-256:
`0747B3BEE43FA1C6DDB8183406DF9B6C47A6A6AF488E9656E04C9FAC341D34FC`

## Highlights

- Chrome/Edge Manifest V3 extension for X, Threads, Instagram, and LinkedIn.
- User-initiated visible-profile capture with a preview before upload.
- Explicit ownership/permission consent before analysis.
- Cloudflare D1 storage with 30-day expiry and immediate delete.
- DeepSeek Flash social persona generation with strict JSON validation and
  caching.
- English archetype card with four axes, summary, strength, watch-out, love,
  work, and share line.
- Downloadable persona card.
- No password, cookie, private-message, unrelated-tab, or background scraping.

## Fixes in 0.2.1

- Added resilient X profile-title and description fallbacks.
- Added article-based X post extraction for the current social DOM.
- Added metadata content extraction and localized X title cleanup.
- Added Threads paragraph fallbacks.
- Added cross-platform GitHub CI and release packaging.

## Install

1. Download and unzip the release asset.
2. Open `chrome://extensions` or `edge://extensions`.
3. Enable Developer mode.
4. Choose **Load unpacked**.
5. Select the unzipped extension folder.
6. Open your own supported social profile and click the Persona Atlas icon.

## Known limits

- This is a beta and is not affiliated with X, Meta, Instagram, Threads, or
  LinkedIn.
- Platform DOM can change without notice.
- Threads, Instagram, and LinkedIn still need owner-profile testing in live,
  logged-in sessions.
- Payments and Chrome Web Store submission are not enabled yet.
- The product is for entertainment and self-reflection, not psychological
  diagnosis or relationship prediction.
