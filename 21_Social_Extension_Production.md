# Persona Atlas Social Extension

Production implementation and release record  
Version: 0.3.0  
Updated: 2026-12-04

## 1. Product definition

Persona Atlas is an English-first social persona product. The primary user
journey is:

```text
Open Web Paste Mode and add 3–10 posts
  or open your own social profile with the extension
  -> review the visible data
  -> confirm ownership/permission
  -> send the consented capture
  -> generate a social persona card
  -> create a consent-based pair invite
  -> friend pastes or captures their own persona
  -> download the social rhythm pair card
  -> delete immediately or after the 30-day retention period
```

The product is an entertainment and self-reflection tool. It does not diagnose
mental health, determine whether a relationship should continue, rank
employees, or predict relationship outcomes.

## 2. Supported platforms

| Platform | Capture surface | Current state |
|---|---|---|
| X / Twitter | Visible display name, bio, recent `tweetText` nodes | Implemented |
| Threads | Visible profile copy and recent article text | Implemented |
| Instagram | Open Graph profile copy and visible image alt text | Implemented |
| LinkedIn | Visible headline/about copy and recent activity text | Implemented |

The extension is intentionally dependent on the visible DOM. A platform UI
change may require a selector update. The release therefore includes a platform
support matrix and a beta warning rather than claiming permanent compatibility.

## 3. Extension architecture

### Distribution

- Source: [`extension/`](extension/)
- Package: [`release/persona-atlas-extension.zip`](release/persona-atlas-extension.zip)
- GitHub repository:
  <https://github.com/a0920103307-droid/persona-atlas>
- GitHub release:
  <https://github.com/a0920103307-droid/persona-atlas/releases/tag/v0.3.0>
- Public download:
  <https://persona.creatorreplyai.com/downloads/persona-atlas-extension.zip>
- Browser support: Chrome and Edge, Manifest V3, minimum Chrome 120.

### Permissions

| Permission | Purpose |
|---|---|
| `activeTab` | Read the page only after the user clicks the extension. |
| `scripting` | Inject the one-time visible-profile extraction function. |
| `storage` | Remember the selected API origin. |

Host permissions are limited to the supported social sites and the production
or local Persona Atlas API.

The extension does not request:

- cookies;
- web history;
- clipboard access;
- private messages;
- background page or site access;
- password or session data.

### User safeguards

1. Capture starts only from an extension click.
2. The current page must match a supported platform.
3. A preview shows display name, handle, bio, post count, and sample posts.
4. Upload is disabled until the ownership/permission checkbox is selected.
5. The result page shows capture platform, post count, and expiry.
6. The user can delete the capture and analysis immediately.

## 4. Backend architecture

### Cloudflare resources

| Resource | Value |
|---|---|
| Account | `681209559ba33ed4c913f363c714d3b2` |
| Pages project | `persona-atlas` |
| Production domain | `https://persona.creatorreplyai.com` |
| Direct Pages domain | `https://persona-atlas-2ws.pages.dev` |
| D1 database | `persona-atlas` |
| D1 ID | `e7d74445-9ba7-459f-b520-8efafef705c0` |
| AI provider adapter | DeepSeek OpenAI-compatible endpoint |
| Production model variable | `deepseek-flash` |

### API routes

| Route | Function |
|---|---|
| `GET /api/health` | D1 and live-AI readiness |
| `GET /api/ai/status` | Daily calls, tokens, cost, and budget status |
| `POST /api/captures` | Create a consented social capture |
| `GET /api/captures/:id` | Read a non-deleted, non-expired capture |
| `POST /api/captures/:id/analyze` | Generate or fetch cached persona analysis |
| `DELETE /api/captures/:id` | Hard-delete capture and analysis using delete token |
| `POST /api/social-pairs` | Create a consent-based social pair invite |
| `GET /api/social-pairs/:token` | Read limited inviter context |
| `POST /api/social-pairs/:token/compare` | Compare two analyzed captures |
| `POST /api/invites` | Create consent-first relationship invite |
| `POST /api/invites/:token` | Record recipient consent |
| `POST /api/invites/:token/revoke` | Revoke an invite |
| `POST /api/narrative` | Pair-analysis AI narrative with deterministic fallback |
| `POST /api/events` | Allowlisted anonymous product events |

### Data model

Social capture includes only:

- platform;
- canonical profile URL;
- sanitized handle and display name;
- sanitized bio;
- up to 15 posts from the extension and at most 20 stored server-side;
- capture/expiry timestamps;
- consent flag and consent version.

Delete tokens are hashed at rest. The result page stores the raw delete token
locally after receiving it in the URL fragment. The fragment is removed from
the address bar so the token is not sent to the server on subsequent navigation.

### AI cost controls

- Deterministic social signals are calculated before model generation.
- Responses must match strict required string fields.
- Identical analysis requests use D1 cache.
- Production has a daily provider-call cap.
- Production has a daily CNY budget cap.
- Session AI calls are capped.
- The model receives the consented profile snapshot only; secrets stay
  server-side.

## 5. English-first experience

The default experience is English:

- document language is `en`;
- public homepage copy is English-first;
- extension popup is English;
- social result copy is English;
- marketing and launch plan are English-first;
- Traditional Chinese remains available through the language control.

The homepage explicitly tells users that they can use the profile instead of a
long questionnaire. The fixed questionnaire remains as a secondary fallback.

## 6. Verification record

### Automated tests

`npm test` completed with:

- 30 tests;
- 30 passed;
- 0 failed.

Coverage includes:

- social capture consent;
- platform/profile URL validation;
- URL and email-like text removal;
- bounded social signals;
- strict AI JSON field validation;
- relationship scoring;
- invite consent and expiry;
- local data import/export validation.

### Infrastructure

- Cloudflare Worker dry-run passed.
- Remote D1 schema applied through the dashboard.
- Production health returned:

```json
{"ok":true,"storage":"d1","liveAi":true,"model":"deepseek-flash"}
```

- CORS preflight from a `chrome-extension://` origin returned `204`.
- Extension ZIP returned `200 application/zip`.

### Model calls

The first real DeepSeek pair-analysis test consumed:

- 200 input tokens;
- 326 output tokens;
- estimated cost CNY 0.0036096.

A repeated identical request hit D1 cache and did not create a second provider
call.

A production social-capture smoke test on the public custom domain used ten
synthetic posts and produced a real English DeepSeek result:

- source: `ai`;
- archetype: `Campaigner`;
- confidence: `medium`;
- 363 input tokens;
- 307 output tokens;
- estimated cost CNY 0.0038184.

Deleting the capture returned success, and the next read returned `404`.

### Visual QA

- [English mobile homepage](qa/public-home-en-mobile.png)
- [English mobile extension page](qa/public-extension-en-mobile.png)
- [English mobile social result](qa/public-social-result-en-mobile.png)

Visual QA found and fixed:

- the missing `legal.css` deployment;
- a horizontal overflow caused by the decorative orbit layer;
- stale CSS caching after a new Pages deployment.

The final mobile layout has matching client and scroll widths at the 390px
viewport with no horizontal page scroll.

### Clean extension runtime test

The exact GitHub release ZIP was downloaded, expanded into a fresh directory,
and loaded into a clean Chromium profile.

- Extension name/version detected: `Persona Atlas Social Capture 0.3.0`.
- Popup rendered with no console or page errors.
- Synthetic X visible-profile fixture returned the correct platform, name,
  handle, bio, and six post samples.
- Analyze remained disabled before consent and enabled after consent.
- The extension created a production capture and opened the result page.
- Real DeepSeek analysis produced the `Muse` archetype.
- Delete control removed the result and returned the capture-unavailable state.

Evidence:

- [Clean popup](qa/extension-popup-clean-install.png)
- [Consented preview](qa/extension-preview-clean-install.png)
- [Extension E2E result](qa/extension-e2e-social-result.png)
- [Mobile Web Paste Mode](qa/web-paste-mobile.png)
- [Mobile pair comparison](qa/social-pair-result-mobile.png)
- [1080×1350 pair card](qa/social-pair-card.png)

The `v0.3.0` GitHub release asset was downloaded separately, expanded, and
loaded into another clean Chromium profile. The browser detected version
`0.3.0`, rendered the popup without console errors, and the release asset digest
matched:

`C80BEFC410312327AB9D764371ECDC5E3BB67A7F10D809E217A444A33AC23388`

## 7. Commercial boundary

The current product can support a free acquisition test, but payment should not
be enabled until:

- entitlement is stored server-side;
- checkout and refund flows are tested;
- deletion behavior is verified against paid reports;
- tax and consumer-law requirements are reviewed for target markets;
- support ownership is assigned.

Recommended first paid product:

**Persona Atlas Deep Read** — a one-time report that expands the four axes into
communication patterns, practical watch-outs, relationship prompts, and a
shareable comparison card.

## 8. Launch checklist

- [x] Package extension.
- [x] Publish download page.
- [x] Add custom domain.
- [x] Configure D1.
- [x] Configure server-side AI secret.
- [x] Verify live AI.
- [ ] Test in a clean Chrome/Edge profile.
- [ ] Test X, Threads, Instagram, and LinkedIn with consented profiles.
- [ ] Prepare Chrome Web Store screenshots and permission justification.
- [ ] Submit for store review.
- [ ] Recruit the English beta cohort.
- [ ] Obtain trademark and market-specific legal review.

## 9. Known risks

1. **Platform DOM drift** — selectors can break without notice.
2. **Platform policy** — visible capture still needs review against each
   platform's terms and distribution rules.
3. **Third-party consent** — the ownership checkbox is a product safeguard, not
   proof of legal consent.
4. **Model variance** — output can be inconsistent; deterministic signals and
   disclaimers reduce but do not eliminate this.
5. **Interpretation risk** — users may over-read an entertainment output.
6. **Payment risk** — conversion assumptions are unverified and checkout is not
   live.
7. **Store risk** — broad host permissions and social-data capture may trigger
   additional review.

## 10. Rollback

If the social capture flow creates unacceptable policy or privacy risk:

1. Disable the extension download link.
2. Set `ALLOW_LIVE_AI=0` or remove the provider secret.
3. Keep the questionnaire fallback available.
4. Preserve deletion and privacy pages.
5. Export and evaluate any necessary operational logs without exposing user
   content.
