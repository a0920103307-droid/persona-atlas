# Persona Atlas Partner Kit — Draft

Status: outreach drafts prepared. Web Paste, pair-card consent, and deletion
are implemented and verified. Individual messages and public posts still
require human approval. Trademark clearance remains pending.

## Core promise

> Paste your last few posts. Turn your own words into a persona card people can
> question. No extension required.

The product is entertainment and self-reflection, not diagnosis, hiring screening, or a prediction of relationship success.

## Consent rule

- The creator must submit or capture their own public profile.
- The creator must review what the product reads before upload.
- A pair card requires both people to complete their own consented flow.
- Persona Atlas never creates and publicly tags an analysis of an unconsenting third party.
- An official account may repost a card only after the creator explicitly approves the public share.

## Campaign formats

### #ReadMyPattern

Creator prompt:

> I turned my own public posts into a Persona Atlas card. One line felt accurate; one line is still up for debate. Which one would you question?

CTA:

> Claim your own card — no questionnaire.

### Same Job, Different Brain

Pair two consenting people in the same role or community and compare:

- how they process information;
- how much context they share;
- whether they lead with logic or relationship;
- how they respond to change.

Do not use this format for employment screening or rank people as better employees.

### Podcast host and guest card

1. Host and guest each claim their own card.
2. Both approve the pair comparison.
3. Use one neutral prompt on air: “Where does this difference help, and where does it create friction?”
4. Publish only the consented pair card or text quotes.

## Creator invitation email

Subject: `A persona card from your own posts — no questionnaire`

> Hi [Name],
>
> I’m inviting a small group of creators to try Persona Atlas. You submit your own public post or profile snapshot, review exactly what is used, and receive one shareable English persona card.
>
> There is no automatic posting and no analysis of anyone who has not consented. If you like the card, you can approve it for the official account to reshare.
>
> Would you like to claim one free card for your own profile?
>
> [Tracking link]
>
> Affiliate terms: 25–30% of eligible net orders initially; 35–40% after the agreed qualifying threshold. Every paid partnership must be disclosed.
>
> [Sender identity, physical address and opt-out]

## Partner post checklist

- [ ] Creator owns or has permission to use the submitted profile data.
- [ ] Card text contains no diagnosis, ranking, or certainty claim.
- [ ] User reviewed the card before public sharing.
- [ ] No third-party profile was analyzed without consent.
- [ ] Download and delete paths work.
- [ ] Affiliate or sponsorship disclosure is present.
- [ ] UTM and partner code match the approved campaign.

## Metrics

- `web_paste_started`
- `web_paste_submitted`
- `persona_card_generated` (current production instrumentation alias: `social_persona_generated`)
- `share_download`
- `social_pair_invite_created`
- `social_pair_completed`
- `paywall_intent` or `checkout_started`

