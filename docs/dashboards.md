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

Since 2.12.3 the card detects a fixed bar at the bottom of the screen (Dockbar, a custom footer…) and stops above it by itself. If detection ever fails, set `bottom_offset` (px) in the card configuration to lift the message field, e.g. `bottom_offset: 64`; it then replaces the automatic detection.

## Voice messages without HTTPS

A live microphone needs a secure context (HTTPS, or `localhost`): browsers and the Home Assistant app refuse it on `http://192.168.x.x`. Without HTTPS the microphone button opens a file picker so you can send an existing voice recording (use a recorder app first; `.m4a` plays best on the SimpleX apps). To record directly from the dashboard:

- open Home Assistant through an `https://` address (Nabu Casa, or a reverse proxy with a certificate such as Nginx Proxy Manager / Caddy), including from the LAN;
- in the Android app, you can also point the app at your `https://` external URL.

## Disk usage of media files

Pictures, voice messages and files sent from the dashboard are copied to the outbox, and received attachments accumulate in the inbox. *Configure → Advanced settings* has two limits, checked at startup and every 6 hours:

| Option | Default | Effect |
|---|---|---|
| Delete files after (days) | 30 | removes older files; `0` = keep forever |
| Max folder size (MB) | 0 | when exceeded, oldest files go first; `0` = no limit |

The inbox is mounted read-only in the documented compose file, so it is skipped unless you mount it read-write (`:rw`); otherwise clean it on the bridge side. Messages stay readable after a file is removed: the bubble keeps its thumbnail.

## Inviting someone (QR code)

The person icon at the top of the list opens the invitation sheet (administrators only):

- **One-time invitation**: a fresh link and QR code, valid for a single contact. The sheet waits and closes by itself, with a confirmation, when the person connects.
- **My address**: your permanent SimpleX address, reusable; share it only with people you trust.

The person scans the code in SimpleX (*Connect via QR code*), or you copy / share the link. The `simplex.create_invite` service does the same without the dashboard.

## "Manage" tab: contacts, groups, invitations

The *Manage* tab (next to *Chats*) gathers what used to require the integration options:

| Area | What you can do |
|---|---|
| Quick actions | **Invite** (one-time QR code or permanent address), **Join a link** (invitation, contact address or group link), **New group** |
| Contacts | status, unread count, open the chat |
| Groups | members and roles; for administrators: change role, remove a member, add one of your contacts, rename (one word), leave |

Management actions need an administrator account and the group services (`simplex.*_group_*`); the bot must be an owner or admin of the group for member changes.

## Automatic installation (2.13.1)

The *SimpleX* dashboard is created by the integration at first start and refreshed after updates when you did not modify it. If you edited it, your version is kept; to get the shipped one back, use the `simplex.install_dashboard` service with `overwrite: true`. If you delete the dashboard, it is not recreated. After an update, restart Home Assistant fully and reload the page (in the mobile app: *Settings → Companion app → Troubleshooting → Reset frontend cache*).
