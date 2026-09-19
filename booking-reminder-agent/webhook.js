#!/usr/bin/env node
// Booking reminder agent: inbound reply handler
// ---------------------------------------------
// A tiny signed-webhook receiver. Blue Reacher POSTs inbound replies here; this
// verifies the signature and reacts to "C" (confirm) or "R" (reschedule).
//
// Register your endpoint once (see the SDK or docs), store the signing secret,
// then run:
//   export BLUEREACHER_WEBHOOK_SECRET=whsec_...
//   node webhook.js         # listens on :3000
//
// Docs: https://docs.bluereacher.com
"use strict";

const http = require("node:http");
const crypto = require("node:crypto");

const SECRET = process.env.BLUEREACHER_WEBHOOK_SECRET;
const PORT = Number(process.env.PORT || 3000);

if (!SECRET) {
  console.error("Set BLUEREACHER_WEBHOOK_SECRET (from registering your webhook) first.");
  process.exit(1);
}

// Verify X-BlueReacher-Signature = sha256=HMAC-SHA256(secret, raw_body).
function verify(rawBody, signature) {
  if (!signature) return false;
  const expected = crypto.createHmac("sha256", SECRET).update(rawBody).digest("hex");
  const provided = signature.startsWith("sha256=") ? signature.slice(7) : signature;
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(provided, "hex");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

function handleReply(event) {
  const data = event.data || {};
  const text = (data.content || "").trim().toUpperCase();
  const from = data.phone_number;
  if (text === "C") {
    console.log(`Confirmed by ${from}. Mark the appointment confirmed in your CRM.`);
  } else if (text === "R") {
    console.log(`Reschedule requested by ${from}. Send booking options next.`);
  } else {
    console.log(`Reply from ${from}: ${data.content}`);
  }
}

const server = http.createServer((req, res) => {
  if (req.method !== "POST") {
    res.writeHead(405).end();
    return;
  }
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const rawBody = Buffer.concat(chunks);
    const signature = req.headers["x-bluereacher-signature"];
    if (!verify(rawBody, signature)) {
      res.writeHead(400).end("invalid signature");
      return;
    }
    let event;
    try {
      event = JSON.parse(rawBody.toString("utf8"));
    } catch {
      res.writeHead(400).end("invalid json");
      return;
    }
    // Acknowledge fast; do work after responding.
    res.writeHead(200).end("ok");
    if (event.event === "message.received") handleReply(event);
  });
});

server.listen(PORT, () => {
  console.log(`Listening for Blue Reacher webhooks on http://localhost:${PORT}`);
});
