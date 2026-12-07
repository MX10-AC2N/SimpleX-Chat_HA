# Development

## Architecture

```
Home Assistant
    │
    ├── notify.* entities  ──┐
    ├── services           ──┼──► SimplexWsClient ──► ws://…:5225 ──► simplex-chat CLI
    ├── LLM tool           ──┘                              │
    │                                                       │
    └── events + sensors  ◄─────────────────────────────────┘
```

| Module | Role |
|--------|------|
| `websocket_client.py` | WebSocket transport, RPC correlation (`corrId`), event dispatch, reconnection with exponential backoff, redaction of sensitive links in logs |
| `mapping.py` | Pure mapping between the CLI frames and the integration's own dicts — no I/O, so it is directly unit-testable |
| `targets.py` | The runtime registry: manual contacts + auto-discovered ones, merged into a single view |
| `stats.py` | Activity counters derived from the chat history |
| `entity_base.py` | Shared entity helpers (device naming, state) |
| `ws_api.py` | The websocket commands the dashboard cards call |
| `http.py` | The upload endpoint used by the wall tablet |
| `llm_api.py` | The Assist / LLM tools |

Discovery is runtime-only: it never rewrites the config entry, so no reload
is triggered and nothing is written to the storage.

---

## Frontend — the Messenger card

The three original cards are plain JavaScript served as they are. The Messenger
card (`custom:simplex-messenger-card`) is written in TypeScript with
[Lit](https://lit.dev) in [`frontend/messenger/`](../frontend/messenger) and
compiled into a single file, **committed** at
`custom_components/simplex/cards/simplex-messenger-card/simplex-messenger-card.js`
(HACS runs no build step, so users get exactly what is in the repository; Lit
is bundled, nothing to install).

```bash
cd frontend/messenger
npm ci            # first time (or: npm install)
npm run typecheck
npm run build     # rewrites the committed bundle
```

CI rebuilds it and fails if the committed bundle is out of date.

How it works: the shell hosts `simplex-conversations-card` and
`simplex-chat-card`, themes them through their `--simplex-*` CSS variables and
`--simplex-card-height`, and follows the URL hash they write
(`#alias`, plus `sessionStorage["simplex_chat_alias"]`). It must never change
those cards' contract: a click in the list does `pushState(<navigate_prefix>#alias)`,
so the prefix has to be the messenger's own view path (auto-detected).

---

## Tests

The repository ships a dependency-free test suite that replays **real**
SimpleX Chat CLI v7.1.4.0 frames through the integration's mapping:

```bash
python3 -m unittest discover -s tests -v
```

No `homeassistant`, `aiohttp`, `voluptuous` or `yaml` needed — the stubs live
in `tests/ha_stubs.py`, so the suite runs anywhere Python 3.9+ does.

| File | Covers |
|------|--------|
| `tests/test_simplex.py` | Mapping, targets, stats, upload kinds, services, websocket client |
| `tests/test_dashboards.py` | Dashboard install, card bundle (incl. the Messenger), navigation rewrite |
| `tests/test_lifecycle.py` | Connection lifecycle, `accept_invite_link`, auto-discovery edge cases |
| `tests/data/cli_v7_replay_frames.json` | Real CLI frames captured from v7.1.4.0 |

---

## Roadmap

- [x] Long-term user address
- [x] File / image sending
- [x] Auto-discovery of contacts and groups
- [x] Per-contact sensors and binary sensors
- [x] Lovelace cards
- [x] Chat / message search across conversations
- [x] Activity statistics
- [x] Group membership events (`simplex_group_member_changed`)
- [x] Reactions: `simplex_reaction_received` event and `simplex.send_reaction`
- [x] Voice messages: duration on received voices and `simplex.send_voice`
- [ ] Validate on a real CLI 7.1.5 and replace the documented-frame fixtures
      with real captures (bridge tests T15 to T17, see
      [T15-T17-validation-spec.md](T15-T17-validation-spec.md))
- [ ] Group management services (create, invite, change a role, remove) and
      mentions: syntax to read from the official API first
- [ ] Reactions and voice in the Messenger card
- [ ] Text-to-speech bridge: any `tts.*` service to a SimpleX voice message
- [ ] Assist / LLM tools for reactions and voice

Multi-profile support is no longer planned.

> The tests for reactions, group events and voice
> (`tests/test_reactions_groups_voice.py`) run on frames written from the
> official Bot API documentation (`tests/data/documented_event_frames.json`),
> not on real captures. Real, anonymized frames from SimpleX CLI 7.1.5.0
> (reaction, role change, group rename, received voice message, group system
> item) are in `tests/data/real_frames_cli_7.1.5.json` and are exercised by
> `tests/test_real_frames_cli_715.py`. Group joins, leaves and removals are
> still covered by documented frames only.

---

## Credits

- [SimpleX Chat](https://simplex.chat/) — the messenger itself, by
  [SimpleX Chat Ltd](https://simplex.chat/)
- [Mushroom](https://github.com/piitaya/lovelace-mushroom) — the Lovelace
  cards used by the Mushroom dashboards
- [Auto Entities](https://github.com/thomasloven/lovelace-auto-entities) —
  used by the dashboards to list the entities dynamically
- [simplex-bridge](https://github.com/MX10-AC2N/simplex-bridge) — the
  reference WebSocket daemon
