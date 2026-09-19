# Lead reactivation agent

Re-engage cold CRM leads over iMessage with [Blue Reacher](https://bluereacher.com). The agent walks a list of leads and, for each one, respects opt-out, checks iMessage capability, then sends a personalized paced (drip) reactivation message.

## Run

```bash
export BLUEREACHER_API_KEY=brk_test_your_key   # simulator: nothing is sent
node index.js
# or point at your own list:
node index.js ./my-leads.json
```

A test key (`brk_test_...`) hits the simulator, so this is safe to run end to end without messaging anyone.

## Input

A JSON array of leads. See `leads.sample.json`:

```json
[
  { "first_name": "Jordan", "phone": "+13035550101", "rep": "Sam", "last_touch": "the Pine St listing" }
]
```

Only `phone` is required. The rest feed the message template.

## What it does

1. `GET /v1/opt-out` - skip anyone who opted out. Compliance comes first.
2. `POST /v1/capability` - note whether each number is on iMessage or SMS.
3. `POST /v1/messages` - send a paced reactivation message.

## Make it smarter

`writeMessage()` is a plain template. Swap it for an LLM call to write a bespoke opener per lead from their CRM history. Keep it short and human; the paced pipeline handles deliverability.

## Endpoints used

- `GET /v1/opt-out`
- `POST /v1/capability`
- `POST /v1/messages`

Docs: https://docs.bluereacher.com
