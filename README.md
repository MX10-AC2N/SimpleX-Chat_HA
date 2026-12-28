# 💬 SimpleX Chat for Home Assistant

[![hacs][hacs-badge]][hacs-url]
[![release][release-badge]][release-url]
![downloads][downloads-badge]

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=MX10-AC2N&repository=SimpleX-Chat_HA)

> 🇫🇷 **Version française** : [README_fr.md](README_fr.md)

SimpleX Chat is a messenger with **no user identifiers**, end-to-end
encryption and minimal metadata. This integration brings it into Home
Assistant as a first-class citizen: a secure notification channel for your
home, a messaging front-end for a wall tablet, a no-YAML automation tool (alerts,
chat commands, summaries), and a target for voice assistants and AI agents.

---

<p align="center">
  <img src="docs/img/chats.png" width="190" alt="Conversation list">
  <img src="docs/img/thread.png" width="190" alt="A conversation">
  <img src="docs/img/notifications.png" width="190" alt="Notifications, commands and summaries">
  <img src="docs/img/command-wizard.png" width="190" alt="Command wizard">
</p>

*Screenshots use fictional data.*

---

## What you get

**Messaging**
- 🔎 Auto-discovery — contacts and groups appear on their own, no invitation link to paste for each of them
- 🔔 One `notify.*` entity per contact or group, `@mentions` in groups
- 💬 Incoming messages as events and sensors
- 👥 Group management: create, invite, roles, rename, remove, leave — and `@mentions`
- 😀 Reactions and 🎤 voice messages, sent and received
- ⚡ Live connection tracking — a contact accepted while HA runs shows up immediately

**Automate from the dashboard — no YAML**
- 🚨 **Notification rules**: forward the sidebar bell, `notify.*` calls or an entity's state to the chats you choose
- 🥶 **Threshold alerts**: "if the outside temperature drops below -6 °C, send *grand froid*" (fires once, when the value crosses the limit)
- 🎛 **Commands from the chat**: send `/chauffage_off` and Home Assistant runs the service; the wizard offers the settings of the entity itself (heating modes, temperature, brightness, cover position…)
- 🌙 **Quiet hours**: hold the night's notifications and get one summary in the morning; mark a rule *urgent* to always get through; group identical repeats
- 📋 **Scheduled summaries**: every morning at 8:00, the state of the entities you pick
- 🔍 **Recent activity** shows what was received and why something was or was not sent

**Messenger dashboard**
- 📌 Pin, mute and archive conversations, quick replies per conversation
- 👤 Contact sheet: rename, add to / remove from a group, delete
- 🩺 Health panel, installed and updated automatically with the integration

**Content**
- 🖼️ Images, audio and video, sent as real SimpleX content and displayed inline
- 🔍 Search across every conversation, from the card or from a service
- 📊 Activity statistics — messages per day and per contact

**Home Assistant**
- 📇 One device per contact: last message, unread counter, connectivity
- 🧩 21 services: send (with @mentions), voice, reactions, files, search, statistics, invitations, group management…
- 🤖 Two Assist/LLM tools: `send_simplex_message` and `search_simplex_messages`
- 🌍 English and French

---

## Getting started

```bash
simplex-chat -p 5225
```

Then add the integration:

**Settings → Devices & services → Add integration → SimpleX Chat**,
and enter the WebSocket URL (`ws://127.0.0.1:5225` by default).

Your contacts are discovered automatically — you should see a
`notify.simplex_chat_*` entity for each of them a few seconds later.

Running Home Assistant in Docker? The CLI runs in a separate container:
→ **[DOCKER.md](DOCKER.md)**.

---

## Requirements

- **SimpleX Chat CLI** in WebSocket mode (`simplex-chat -p 5225`)
- Home Assistant **2025.8+**

The three SimpleX Lovelace cards (with a visual editor) and the dashboards ship with the integration — install a dashboard in one click from *Configure → Messenger dashboard*.

---

## Dashboard

One dashboard ships with the integration: **SimpleX Messenger**, a full-screen
messaging app (conversation list + thread, reactions, voice messages, groups and
mentions) for desktop, tablet and phone. No extra card needed.

Install it from *Configure → Messenger dashboard* (or `simplex.install_dashboard`).

Full details: **[docs/dashboards.md](docs/dashboards.md)**.

---

## Recipes

All of these are set up from the **Notifications** tab of the dashboard.

| I want… | How |
|---|---|
| A message when it freezes | *Alert on a value or a state* → entity `sensor.outside_temperature`, trigger **drops below**, threshold `-6`, message `🥶 Cold snap: {state} °C` |
| To know when the front door opens | *Alert…* → entity `binary_sensor.front_door`, trigger **changes**, state `on` |
| To stop the heating from my phone | *New command* → pick the heating, action **Set mode**, mode **Off** → send `/chauffage_off` |
| Every HA notification on my phone | *Send all HA notifications…* → pick the chat |
| No night-time noise, but never miss an alarm | Rule → *Timing*: quiet hours `22:00 → 07:00`, **Hold**; tick **Urgent** on the alarm rule |
| A morning briefing | *New summary* → 08:00, the temperature, heating and door entities |

Details and screenshots of each screen: **[docs/usage.md](docs/usage.md)**.

<p align="center">
  <img src="docs/img/rule-editor.png" width="230" alt="Rule editor with quiet hours">
  <img src="docs/img/summary-editor.png" width="230" alt="Scheduled summary">
  <img src="docs/img/contact.png" width="230" alt="Contact sheet">
</p>

---

## Documentation

| | |
|---|---|
| 📦 **[Installation](docs/installation.md)** | HACS, manual, Docker, bridge configuration |
| ⚙️ **[Configuration](docs/configuration.md)** | Auto-discovery, aliases, manual contacts |
| 💬 **[Usage](docs/usage.md)** | Services, events, entities, search, images, statistics, LLM |
| 🗂 **[Dashboards & cards](docs/dashboards.md)** | The Messenger dashboard and its options |
| 🩺 **[Troubleshooting](docs/troubleshooting.md)** | By symptom: blank cards, no message, counters at zero… |
| 🛠 **[Development](docs/development.md)** | Architecture, modules, tests, roadmap |

---

## Credits

- [SimpleX Chat](https://simplex.chat/) — the messenger itself
- [Mushroom](https://github.com/piitaya/lovelace-mushroom) and [Auto Entities](https://github.com/thomasloven/lovelace-auto-entities) — the Lovelace cards the dashboards build on
- [simplex-bridge](https://github.com/MX10-AC2N/simplex-bridge) — the reference WebSocket daemon

## License

MIT — SimpleX Chat is a project by [SimpleX Chat Ltd](https://simplex.chat/).
This integration is an independent community project and is not officially
affiliated.

<!-- Badges -->

[hacs-url]: https://github.com/hacs/integration
[hacs-badge]: https://img.shields.io/badge/hacs-default-orange.svg?style=flat-square
[release-badge]: https://img.shields.io/github/v/release/MX10-AC2N/SimpleX-Chat_HA?style=flat-square
[downloads-badge]: https://img.shields.io/github/downloads/MX10-AC2N/SimpleX-Chat_HA/total?style=flat-square

<!-- References -->

[mushroom-url]: https://github.com/piitaya/lovelace-mushroom
[auto-entities-url]: https://github.com/thomasloven/lovelace-auto-entities
