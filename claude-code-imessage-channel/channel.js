// iMessage channel adapter
// -------------------------
// A small adapter so an AI coding agent (Claude Code, Cursor, your own) can
// reach a human over iMessage and take instructions back, using Blue Reacher.
//
//   send(text)                       push a message to the operator
//   listen({ port, secret }, onMsg)   receive replies via signed webhook
//
// Docs: https://docs.bluereacher.com
"use strict";

const http = require("node:http");
const crypto = require("node:crypto");

class ImessageChannel {
  /**
   * @param {object} opts
   * @param {string} opts.apiKey        Blue Reacher API key (brk_live_ or brk_test_).
   * @param {string} opts.operatorPhone E.164 number of the human to reach.
   * @param {string} [opts.baseUrl]     API base URL.
   */
  constructor({ apiKey, operatorPhone, baseUrl } = {}) {
    if (!apiKey) throw new Error("apiKey is required (brk_live_ or brk_test_).");
    if (!operatorPhone) throw new Error("operatorPhone is required (E.164).");
    this.apiKey = apiKey;
    this.operatorPhone = operatorPhone;
    this.baseUrl = (baseUrl || process.env.BLUEREACHER_BASE_URL || "https://api.bluereacher.com/v1").replace(/\/+$/, "");
  }

  /** Send a message to the operator. Instant, so the agent's ping arrives now. */
  async send(text) {
    const res = await fetch(`${this.baseUrl}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        to: this.operatorPhone,
        message: text,
        send_mode: "instant",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${res.status} ${data.error || "request failed"}`);
    return data;
  }

  /**
   * Listen for inbound replies from the operator. Blue Reacher POSTs signed
   * webhook events to your endpoint; this verifies them and calls onMessage
   * with { from, text, event } for each inbound message.
   *
   * @param {object} opts
   * @param {number} [opts.port]   Port to listen on (default 3000).
   * @param {string} opts.secret   Webhook signing secret from registerWebhook.
   * @param {(msg: {from: string, text: string, event: object}) => void} onMessage
   * @returns {import('node:http').Server}
   */
  listen({ port = 3000, secret } = {}, onMessage) {
    if (!secret) throw new Error("A webhook signing secret is required to listen.");
    if (typeof onMessage !== "function") throw new Error("onMessage callback is required.");

    const verify = (rawBody, signature) => {
      if (!signature) return false;
      const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
      const provided = signature.startsWith("sha256=") ? signature.slice(7) : signature;
      const a = Buffer.from(expected, "hex");
      const b = Buffer.from(provided, "hex");
      return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
    };

    const server = http.createServer((req, res) => {
      if (req.method !== "POST") {
        res.writeHead(405).end();
        return;
      }
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        const rawBody = Buffer.concat(chunks);
        if (!verify(rawBody, req.headers["x-bluereacher-signature"])) {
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
        res.writeHead(200).end("ok");
        if (event.event === "message.received") {
          onMessage({
            from: event.data?.phone_number,
            text: event.data?.content || "",
            event,
          });
        }
      });
    });

    server.listen(port);
    return server;
  }
}

module.exports = { ImessageChannel };
