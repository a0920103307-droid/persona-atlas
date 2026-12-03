# Chrome Web Store Listing Draft

Status: pre-submission draft  
Product version: 0.2.0

## Listing

**Name**

Persona Atlas Social Persona

**Short description**

Turn your own social profile into a consent-first, shareable persona card
without a long questionnaire.

**Detailed description**

Persona Atlas turns the social profile you explicitly choose into a designed
persona card.

Open your own X, Threads, Instagram, or LinkedIn profile, click the extension,
and review the visible display name, profile description, and recent posts
before anything is uploaded. You must confirm that you own the profile or have
permission to analyze it.

The result includes a social archetype, four social axes, an overall read, a
natural strength, a watch-out, love and work observations, and a shareable card.
Captures expire after 30 days and can be deleted immediately from the result
page.

What the extension does not do:

- It does not run in the background.
- It does not read passwords, cookies, private messages, or unrelated tabs.
- It does not analyze another person's profile without permission.
- It does not provide a psychological diagnosis or relationship verdict.
- It is not affiliated with X, Threads, Instagram, or LinkedIn.

## Category

Primary: Social & Communication  
Secondary: Productivity

## Permission justification

**activeTab**

Used only after the user clicks the extension, to identify the currently opened
social profile.

**scripting**

Used to run a one-time extraction function in the active tab that reads visible
profile text for preview.

**storage**

Used to remember the selected API endpoint. No social capture is stored in
extension storage.

**Host permissions**

Limited to X/Twitter, Threads, Instagram, LinkedIn, and the Persona Atlas
production/local API. These hosts are required to read the visible profile and
send the user-approved capture to the persona-generation service.

## Privacy practices

- Data is collected only after an explicit user action and consent checkbox.
- Profile text is sent over HTTPS to the Persona Atlas API.
- The server retains captures for at most 30 days.
- The user can permanently delete the capture and generated analysis.
- No passwords, cookies, private messages, unrelated tabs, or precise location
  are collected.
- Data is not sold.
- Data is not used to train a public model by default.

## Store assets needed

- 128×128 icon: `extension/icons/128.png`.
- Screenshot 1: English extension popup before consent.
- Screenshot 2: visible-data preview with consent checkbox.
- Screenshot 3: English social persona card.
- Screenshot 4: delete control and privacy notice.
- Small promo tile: 440×280.
- Marquee: 1400×560.

## Reviewer notes

1. Install the extension in Chrome.
2. Open a test X, Threads, Instagram, or LinkedIn profile owned by the reviewer.
3. Click the extension.
4. Select **Read this profile**.
5. Review the visible preview.
6. Select the ownership/permission checkbox.
7. Choose **Analyze in Persona Atlas**.
8. Review the English result.
9. Choose **Delete this snapshot** and confirm the deletion.

Production endpoint:
`https://persona.creatorreplyai.com`

Privacy:
`https://persona.creatorreplyai.com/privacy.en.html`

Terms:
`https://persona.creatorreplyai.com/terms.en.html`

## Pre-submission blockers

- [x] Test the packaged extension in a clean browser profile.
- [x] Verify the X selector and full consent/capture/result/delete flow.
- [ ] Verify Threads, Instagram, and LinkedIn against live logged-in sessions.
- [ ] Capture current popup and result screenshots.
- [ ] Recheck Chrome Web Store user-data and limited-use requirements.
- [ ] Confirm trademark and brand clearance.
- [ ] Confirm support email and incident-response owner.
- [ ] Produce final promotional images.
