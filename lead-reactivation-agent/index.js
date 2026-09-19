#!/usr/bin/env node
// Lead reactivation agent
// -----------------------
// Re-engage cold CRM leads over iMessage with Blue Reacher.
//
// For each lead it:
//   1. skips anyone who has opted out (compliance first),
//   2. checks iMessage capability (so you know blue vs green),
//   3. sends a personalized, paced (drip) reactivation message.
//
// Run:
//   export BLUEREACHER_API_KEY=brk_test_your_key   # simulator, sends nothing
//   node index.js
//
// Docs: https://docs.bluereacher.com
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const API_KEY = process.env.BLUEREACHER_API_KEY;
const BASE_URL = (process.env.BLUEREACHER_BASE_URL || "https://api.bluereacher.com/v1").replace(/\/+$/, "");

if (!API_KEY) {
  console.error("Set BLUEREACHER_API_KEY (a brk_live_ or brk_test_ key) first.");
  process.exit(1);
}

async function api(method, endpoint, { query, body } = {}) {
  const url = new URL(BASE_URL + endpoint);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }
  const headers = {
    Authorization: `Bearer ${API_KEY}`,
    Accept: "application/json",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(url.toString(), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${res.status} ${data.error || "request failed"}`);
  }
  return data;
}

// Compose the reactivation copy. Swap this for an LLM call if you want the
// agent to write bespoke openers per lead; keep it short and human.
function writeMessage(lead) {
  const first = lead.first_name || "there";
  const context = lead.last_touch
    ? ` We last spoke about ${lead.last_touch}.`
    : "";
  return `Hey ${first}, it's ${lead.rep || "the team"} at ${lead.company_from || "Blue Reacher"}.${context} Are you still looking into this? Happy to pick it back up whenever suits you.`;
}

async function reactivate(lead) {
  // 1. Respect opt-out.
  const optOut = await api("GET", "/opt-out", { query: { phone: lead.phone } });
  if (optOut.opted_out) {
    return { phone: lead.phone, skipped: "opted_out" };
  }

  // 2. Capability check (informational; iMessage falls back to SMS on the line).
  let capability = "unknown";
  try {
    const cap = await api("POST", "/capability", { body: { phones: [lead.phone] } });
    capability = cap.results?.[0]?.status || "unknown";
  } catch {
    // Non-fatal: capability is a nicety, not a gate.
  }

  // 3. Send a paced reactivation message.
  const res = await api("POST", "/messages", {
    body: { to: lead.phone, message: writeMessage(lead) },
  });

  return {
    phone: lead.phone,
    capability,
    message_id: res.message_id,
    mode: res.mode,
  };
}

async function main() {
  const file = process.argv[2] || path.join(__dirname, "leads.sample.json");
  const leads = JSON.parse(fs.readFileSync(file, "utf8"));
  console.log(`Reactivating ${leads.length} lead(s) from ${path.basename(file)}\n`);

  for (const lead of leads) {
    try {
      const result = await reactivate(lead);
      if (result.skipped) {
        console.log(`- ${result.phone}: skipped (${result.skipped})`);
      } else {
        console.log(
          `- ${result.phone}: queued ${result.message_id} (${result.mode}, ${result.capability})`
        );
      }
    } catch (err) {
      console.log(`- ${lead.phone}: error - ${err.message}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
