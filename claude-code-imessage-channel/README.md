# Claude Code iMessage channel

An adapter so an AI coding agent (Claude Code, Cursor, or your own) can reach a human over iMessage and take instructions back, using [Blue Reacher](https://bluereacher.com).

The agent texts you when a task finishes; you reply `deploy` or `status`; the adapter routes your reply to a handler.

## Use it

```js
const { ImessageChannel } = require("./channel.js");

const channel = new ImessageChannel({
  apiKey: process.env.BLUEREACHER_API_KEY,
  operatorPhone: "+13035550101",
});

// Notify the operator
await channel.send("Finished the auth refactor. Reply 'deploy' to ship.");

// Receive replies over a signed webhook
channel.listen({ port: 3000, secret: process.env.BLUEREACHER_WEBHOOK_SECRET }, (msg) => {
  console.log(`${msg.from} said: ${msg.text}`);
});
```

## Run the example

```bash
export BLUEREACHER_API_KEY=brk_test_your_key   # simulator: nothing is sent
export OPERATOR_PHONE=+13035550101
node example.js
```

To also receive replies, register a webhook, store the signing secret, then:

```bash
export BLUEREACHER_WEBHOOK_SECRET=whsec_your_secret
node example.js --listen
```

## How it works

- `send(text)` posts to `POST /v1/messages` with `send_mode: "instant"`, so the agent's ping arrives right away.
- `listen({ port, secret }, onMessage)` runs a small HTTP server that verifies the `X-BlueReacher-Signature` header (`sha256=HMAC-SHA256(secret, raw_body)`) before parsing, then calls your `onMessage({ from, text, event })` for each inbound `message.received` event.

Point Blue Reacher's webhook at your public URL (a tunnel like ngrok works in development) so replies reach the listener.

## Endpoints used

- `POST /v1/messages`
- Inbound `message.received` webhook

Docs: https://docs.bluereacher.com
