# Persona Atlas

**English-first social persona cards, built from a profile or posts you explicitly choose.**

Status: working production beta · mobile Web Paste Mode · Chrome/Edge extension
· consent-based pair cards · live AI and D1 storage

Production URL: <https://persona.creatorreplyai.com>  
Extension install page: <https://persona.creatorreplyai.com/extension.html>  
Direct Cloudflare Pages URL: <https://persona-atlas-2ws.pages.dev>

GitHub repository:
<https://github.com/a0920103307-droid/persona-atlas>  
GitHub release:
<https://github.com/a0920103307-droid/persona-atlas/releases/tag/v0.3.0>

Traditional Chinese remains available as a secondary interface. Product
direction, outreach, launch copy, and public documentation are English-first.

## Product

Persona Atlas turns your own public-facing social profile or a set of posts you
paste into a shareable persona card without requiring a long questionnaire.

Primary mobile flow:

1. Open the Web Paste Mode.
2. Add 3–10 recent posts and an optional bio.
3. Review the data and confirm permission.
4. Receive an English social persona card.

Desktop fast path:

1. Open your own X, Threads, Instagram, or LinkedIn profile.
2. Click the Persona Atlas extension.
3. Review the visible profile and recent posts the extension found.
4. Confirm that you own the profile or have permission to analyze it.
5. Approve the upload and receive the same English persona output.

Growth loop:

1. Create a consent-based pair invite from the individual result.
2. The other person completes Web Paste Mode or the extension flow.
3. Both consented analyses produce a 1080×1350 social rhythm comparison card.
4. Either person can delete their capture, which invalidates the pair link.

The 48-question profile is retained as a fallback for:

- users who do not want to connect a social profile;
- users on unsupported platforms;
- relationship comparisons that require both people to answer the same fixed
  prompts.

The questionnaire is no longer the primary acquisition experience.

## What is live

- Social profile capture for X, Threads, Instagram, and LinkedIn.
- Mobile/desktop Web Paste Mode with no extension required.
- User-triggered browser-extension capture only; no background scraping.
- Visible-data preview and explicit ownership/permission consent.
- Cloudflare D1 capture storage with a 30-day expiry.
- DeepSeek Flash social persona generation through a server-side secret.
- English-first archetype, four social axes, summary, strength, watch-outs,
  love, work, and share line.
- Downloadable persona card.
- Immediate hard-delete for the capture and generated analysis.
- Consent-first social-persona pair invites and downloadable pair cards.
- Consent-first relationship invitations and five-facet pair analysis.
- Anonymous event analytics with allowlisted properties only.
- Privacy and terms pages in English and Traditional Chinese.

This is an entertainment and self-reflection product. It is not a
psychological diagnosis, relationship verdict, hiring tool, or prediction of
relationship success.

## Install the extension

Download the packaged extension:

<https://github.com/a0920103307-droid/persona-atlas/releases/download/v0.3.0/persona-atlas-extension.zip>

Mirror:

<https://persona.creatorreplyai.com/downloads/persona-atlas-extension.zip>

Install in Chrome or Edge:

1. Download and unzip the package.
2. Open `chrome://extensions` or `edge://extensions`.
3. Enable Developer mode.
4. Choose **Load unpacked**.
5. Select the unzipped extension folder.
6. Open your own supported social profile and click the Persona Atlas icon.

No-install web entry:

<https://persona.creatorreplyai.com/paste.html?utm_source=github_readme&utm_medium=developer_documentation&utm_campaign=growth_validation_2026_12&utm_content=no_install_web_paste&experiment_id=pa-01>

The extension requests only `activeTab`, `scripting`, and `storage`. It does not
read passwords, cookies, private messages, or unrelated tabs. Platform DOM
changes can require selector updates; the current release is a beta and is not
affiliated with X, Meta, Instagram, Threads, or LinkedIn.

## Run locally

Requirements: Node.js 18+.

```powershell
cd "C:\Users\USER\Desktop\經營生意\人格圖鑑"
npm test
npm start
```

Open `http://127.0.0.1:4173`.

For the Cloudflare Worker and D1 development environment:

```powershell
npm run build:cloudflare
npx --yes wrangler@4 dev --local --config wrangler.toml --var PUBLIC_SITE_URL:http://127.0.0.1:8787
```

Local live-AI secrets belong in `.dev.vars`, which is gitignored. Never commit
Cloudflare or model-provider secrets.

## Repository layout

| Path | Purpose |
|---|---|
| `extension/` | Chrome/Edge Manifest V3 extension source |
| `paste.html`, `src/paste.js` | No-install mobile entry and consented paste flow |
| `social.html`, `src/social.js` | Social persona result experience |
| `cloudflare/worker.js` | Pages Worker, API, AI routing, D1 writes |
| `cloudflare/migrations/` | D1 schema |
| `src/` | Shared scoring, cards, analytics, relationship flow |
| `tests/` | Automated scoring, consent, privacy, and social parser tests |
| `qa/` | Browser and mobile visual evidence |
| `release/` | Packaged extension ZIP |
| `.github/workflows/` | GitHub CI and release packaging |

## Production architecture

```text
Chrome/Edge extension
  -> activeTab DOM preview
  -> explicit consent
  -> Cloudflare Worker /api/captures
  -> Cloudflare D1 storage
  -> deterministic social signals
  -> DeepSeek Flash narrative
  -> cached result
  -> social persona card
  -> delete token in URL fragment
  -> immediate hard delete or 30-day expiry
```

The public web form uses the same capture and analysis pipeline with
`webPaste: true`; it does not fetch a social profile in the background.

The server validates platform/profile URL alignment, strips URLs and
email-like strings from captured text, limits post count and length, caches
duplicate analysis, and enforces daily call and budget limits.

## Commercial test

Recommended first paid offer:

- Free: one social persona card and immediate deletion.
- Paid: a deeper social report with communication patterns, relationship
  prompts, and a comparison card.
- Relationship pack: invite one person after both sides consent.

Price validation should start with a one-time purchase before introducing a
subscription. The primary acquisition loop is the shareable persona card, not
paid traffic.

## Evidence and decisions

- [Worklog](00_工作日誌.md)
- [Current status](STATUS_開發狀態.md)
- [Decision log](17_決策記錄.md)
- [Social extension production report](21_Social_Extension_Production.md)
- [English-first go-to-market plan](13_全球推廣與首批用戶計畫.md)
- [English launch copy bank](22_English_Launch_Copy.md)
- [Chrome Web Store listing draft](23_Chrome_Web_Store_Listing.md)
- [Consent-first partner kit draft](24_Partner_Kit_Draft_2026-12-04.md)
- [v0.2.1 release notes](24_Release_Notes_v0.2.1.md)
- [v0.3.0 release notes](25_Release_Notes_v0.3.0.md)
- [Partner kit draft](24_Partner_Kit_Draft_2026-12-04.md)
- [Wordware source review](02_Wordware完整原始碼研究報告.md)
- [License boundary](03_授權與可合法重用元件清單.md)
- [Global competitor matrix](05_競品比較矩陣.csv)
- [Cost model](12_成本模型.csv)
- [Metrics and stop-loss rules](14_測試指標_停損與擴張.md)

## Research archive

The original A–H research deliverables remain in this folder as the evidence
base:

- `01`–`06`: investment thesis, Wordware review, licensing, and competitor
  research.
- `07`–`10`: MVP options, product specification, architecture, and model
  routing.
- `11`–`12`: cost and margin model.
- `13`–`16`: marketing, metrics, execution plan, and data governance.
- `17`–`23`: decisions, implementation, beta operations, production evidence,
  English launch copy, and Chrome Web Store preparation.

Historical questionnaire-first assumptions are marked as legacy where they
conflict with the current extension-first direction.
