#!/usr/bin/env node
// Example: wire the iMessage channel into a coding-agent workflow.
//
// The agent pings the operator when a task finishes, then listens for a reply.
// A reply of "deploy" or "status" routes to a handler. Swap the handlers for
// your real build, deploy, or status commands.
//
// Run:
//   export BLUEREACHER_API_KEY=brk_test_your_key      # simulator, sends nothing
//   export OPERATOR_PHONE=+13035550101
//   node example.js
//
// To also receive replies, register a webhook, then:
//   export BLUEREACHER_WEBHOOK_SECRET=whsec_...
//   node example.js --listen
//
// Docs: https://docs.bluereacher.com
"use strict";

const { ImessageChannel } = require("./channel.js");

const apiKey = process.env.BLUEREACHER_API_KEY;
const operatorPhone = process.env.OPERATOR_PHONE;

if (!apiKey || !operatorPhone) {
  console.error("Set BLUEREACHER_API_KEY and OPERATOR_PHONE first.");
  process.exit(1);
}

const channel = new ImessageChannel({ apiKey, operatorPhone });

// Route an operator's reply to an action.
async function handleCommand({ from, text }) {
  const command = text.trim().toLowerCase();
  console.log(`Operator ${from} said: ${text}`);
  if (command === "deploy") {
    await channel.send("Starting deploy now. I'll text you when it's live.");
    // ... kick off your real deploy here ...
  } else if (command === "status") {
    await channel.send("Build is green, tests passing, nothing blocked.");
  } else {
    await channel.send(`Not sure how to handle "${text}". Try: deploy, status.`);
  }
}

async function main() {
  // The agent finished a task; notify the operator.
  await channel.send(
    "Finished the auth refactor and pushed the branch. Reply 'deploy' to ship or 'status' for details."
  );
  console.log(`Pinged ${operatorPhone}.`);

  if (process.argv.includes("--listen")) {
    const secret = process.env.BLUEREACHER_WEBHOOK_SECRET;
    if (!secret) {
      console.error("Set BLUEREACHER_WEBHOOK_SECRET to listen for replies.");
      process.exit(1);
    }
    channel.listen({ port: Number(process.env.PORT || 3000), secret }, (msg) => {
      handleCommand(msg).catch((err) => console.error(err));
    });
    console.log("Listening for operator replies. Ctrl+C to stop.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
