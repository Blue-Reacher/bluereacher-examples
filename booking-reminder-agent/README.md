# Booking reminder agent

Appointment reminders and no-show follow-ups over iMessage with [Blue Reacher](https://bluereacher.com), plus a signed-webhook receiver that reacts to replies.

## Send reminders

```bash
export BLUEREACHER_API_KEY=brk_test_your_key   # simulator: nothing is sent
node index.js remind
# custom list:
node index.js remind ./appointments.json
```

## No-show follow-up

Sends a warm follow-up to anyone marked `"status": "no_show"`.

```bash
node index.js followup
```

## Input

A JSON array of appointments. See `appointments.sample.json`:

```json
[
  { "name": "Jordan", "phone": "+13035550101", "business": "Bright Smile Dental", "when": "Tue at 2:00pm", "status": "scheduled" }
]
```

## Handle replies (webhook)

`webhook.js` is a tiny receiver that verifies the `X-BlueReacher-Signature` header and reacts to `C` (confirm) or `R` (reschedule).

```bash
# 1. Register your endpoint once and store the signing secret it returns
#    (see the SDK's registerWebhook or the docs).
# 2. Run the receiver:
export BLUEREACHER_WEBHOOK_SECRET=whsec_your_secret
node webhook.js         # listens on http://localhost:3000
```

Signatures are `sha256=HMAC-SHA256(secret, raw_body)`. The receiver verifies the raw body before parsing it, so it never acts on an unsigned payload.

## Endpoints used

- `POST /v1/messages` (reminders and follow-ups)
- Inbound `message.received` webhook (replies)

Docs: https://docs.bluereacher.com
