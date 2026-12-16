# Dashboard & cards

The integration ships **one** dashboard: **SimpleX Messenger**, a full-screen
messaging app inside Home Assistant (conversation list + thread, like Signal or
WhatsApp). It works on desktop, tablet and phone, follows your Home Assistant
language and light/dark theme, and needs no extra card or add-on.

The card itself is served and loaded by the integration: nothing to copy to
`/config/www`, no Lovelace resource to declare. Hard-refresh the browser
(Ctrl+F5) after an update.

## Install (one click)

*Settings → Devices & services → SimpleX Chat → Configure → **Messenger dashboard***,
or:

```yaml
action: simplex.install_dashboard
data:
  dashboard: simplex_messenger
  url_path: simplex-messenger   # optional, must contain a hyphen
  overwrite: false              # true = replace an existing UI-mode dashboard
```

Administrators only. It creates a sidebar entry, never writes to YAML-mode
dashboards and never overwrites without `overwrite: true`.

Or add the card to any view yourself (use a *panel* view for the best result):

```yaml
type: custom:simplex-messenger-card
```

## What it does

| | |
|---|---|
| **Conversations** | Search (names and message content), *All / Unread / Groups* filters, unread badges, last message preview, relative time, colour avatars, group badge. |
| **Thread** | Day separators, grouped bubbles, sender names in groups, delivery ticks, links, infinite scroll back through history, "latest messages" button with a new-message counter. |
| **Reactions** | Tap a message → 👍 👎 😀 😂 😢 ❤️ 🚀 ✅. Maximum 3 reactions of yours per message (SimpleX apps' rule). Tap a chip to remove yours. |
| **Voice messages** | Press the microphone, speak, send (the length is sent with it). Received voice messages have a waveform player with seek and 1×/1.5×/2× speed. |
| **Groups & mentions** | Type `@` in a group to pick a member; mentions are sent as real SimpleX mentions and highlighted; messages that mention the bot get an outline. |
| **Files** | Photos (lightbox), videos, audio and files in the thread; send pictures, videos and audio from the paperclip. |
| **Responsive** | ≥ 880 px wide: list + thread. 560–880 px: narrower list. Phone: list, then a full-screen thread with a Back button (the browser back button works too). |
| **Status** | A banner appears when the bridge is disconnected; the empty states explain how to add a first contact. |

Deep link: `…/messenger#<alias>` opens a conversation directly (handy for
notification actions).

### Card options

All optional; the visual editor (Add a card → *SimpleX Messenger*) shows them.

| Option | Default | |
|---|---|---|
| `title` | `SimpleX` | Header title |
| `show_branding` | `true` | Show the header block |
| `show_search` | `true` | Show the search box |
| `accent_color` | SimpleX green | Any CSS colour |
| `history_limit` | `50` | Messages loaded per page |
| `auto_mark_read` | `true` | Mark messages read when the thread is open |
| `height` | viewport | Fixed height (`700` or `80vh`) |
| `entry_id` | | Only with several SimpleX entries |
| `connection_entity` | `binary_sensor.simplex_chat_connection` | Bridge sensor for the banner |

### Notes

- Voice recording needs HTTPS (browser rule) and the microphone permission.
  Chrome 126+, Safari and Edge record AAC (`.m4a`), which the SimpleX phone apps
  play; Firefox records Opus (`.webm`/`.ogg`), which some phone apps may not play.
- Reactions already on a message come with the history; new ones appear live.
- The sender-side limits (reaction set, voice codecs) are those of the SimpleX
  apps; see [usage](usage.md).

## Other cards (kept for existing setups)

`simplex-chat-card`, `simplex-conversations-card` and `simplex-intercom-card`
(wall tablet: big recipient picker, picture and record buttons) are still loaded
for dashboards you already built, but they are no longer shipped as dashboards.
The eleven dashboards of earlier versions were replaced by the single Messenger;
dashboards you installed before keep working.

## Next steps

- [Sending messages](usage.md)
- [Something not working?](troubleshooting.md)

## Floating dock bar covering the send button

Set `bottom_offset` (px) in the card configuration to lift the message field, e.g. `bottom_offset: 64`.

## Voice messages without HTTPS

A live microphone needs HTTPS. On a plain `http://` LAN address the microphone button opens the phone's voice recorder instead and sends the result as a voice message (`.m4a` plays best on the SimpleX apps; `.amr`/`.3gp` may not).
