# bluereacher-examples: iMessage recipes for AI agents

Runnable recipes that give an AI agent an iMessage channel on a dedicated line from [Blue Reacher](https://bluereacher.com), the iMessage platform for sales teams and AI agents. Each folder is a small, self-contained project you can copy, run, and adapt. They use Node's built-in `fetch`, `http`, and `crypto` with zero dependencies.

Every example runs safely with a test key (`brk_test_...`), which hits the simulator: request validation is identical, but no message is ever sent.

Docs: https://docs.bluereacher.com  
OpenAPI: https://docs.bluereacher.com/openapi.json  
Official SDKs: [bluereacher-node](https://github.com/Blue-Reacher/bluereacher-node), [bluereacher-python](https://github.com/Blue-Reacher/bluereacher-python)

## Recipes

| Folder | What it shows |
| --- | --- |
| [`lead-reactivation-agent`](./lead-reactivation-agent) | Re-engage cold CRM leads over iMessage: respect opt-out, check capability, send a paced reactivation message. |
| [`booking-reminder-agent`](./booking-reminder-agent) | Appointment reminders and no-show follow-ups, plus a signed-webhook receiver that reacts to replies. |
| [`claude-code-imessage-channel`](./claude-code-imessage-channel) | An adapter so an AI coding agent can text a human and take instructions back over iMessage. |

## Quick start

```bash
export BLUEREACHER_API_KEY=brk_test_your_key
cd lead-reactivation-agent
node index.js
```

Each folder has its own README with the exact commands.

## License

MIT. Copyright 2026 Sagency International LLC (Blue Reacher).
