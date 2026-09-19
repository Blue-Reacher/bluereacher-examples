#!/usr/bin/env node
// Booking reminder agent
// ----------------------
// Appointment reminders and no-show follow-ups over iMessage with Blue Reacher.
//
//   node index.js remind     Send a reminder for each upcoming appointment
//   node index.js followup    Send a no-show follow-up for missed appointments
//
// Run:
//   export BLUEREACHER_API_KEY=brk_test_your_key   # simulator, sends nothing
//   node index.js remind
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

async function send(to, message) {
  const res = await fetch(`${BASE_URL}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ to, message }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${data.error || "request failed"}`);
  return data;
}

function loadAppointments() {
  const file = process.argv[3] || path.join(__dirname, "appointments.sample.json");
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function reminderText(appt) {
  return `Hi ${appt.name}, this is a reminder for your appointment with ${appt.business} on ${appt.when}. Reply C to confirm or R to reschedule.`;
}

function followUpText(appt) {
  return `Hi ${appt.name}, we missed you for your ${appt.when} appointment at ${appt.business}. Want to grab another time? Just reply and we'll sort it out.`;
}

async function remind() {
  const appts = loadAppointments();
  console.log(`Sending ${appts.length} reminder(s)\n`);
  for (const appt of appts) {
    try {
      const res = await send(appt.phone, reminderText(appt));
      console.log(`- ${appt.name} ${appt.phone}: queued ${res.message_id} (${res.mode})`);
    } catch (err) {
      console.log(`- ${appt.name} ${appt.phone}: error - ${err.message}`);
    }
  }
}

async function followup() {
  const appts = loadAppointments().filter((a) => a.status === "no_show");
  if (appts.length === 0) {
    console.log("No missed appointments to follow up on.");
    return;
  }
  console.log(`Sending ${appts.length} no-show follow-up(s)\n`);
  for (const appt of appts) {
    try {
      const res = await send(appt.phone, followUpText(appt));
      console.log(`- ${appt.name} ${appt.phone}: queued ${res.message_id} (${res.mode})`);
    } catch (err) {
      console.log(`- ${appt.name} ${appt.phone}: error - ${err.message}`);
    }
  }
}

async function main() {
  const command = process.argv[2];
  if (command === "remind") return remind();
  if (command === "followup") return followup();
  console.error("Usage: node index.js <remind|followup> [appointments.json]");
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
