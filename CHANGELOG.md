# Changelog

## [2.15.1] - 2026-12-29

### Fixed
- **Chat commands and forwarded notifications did nothing from real events** (the *Test* buttons worked). The Home Assistant listeners (notification bell, `notify.*` calls, state changes, messages received) were not marked `@callback`, so Home Assistant ran them in a worker thread where scheduling the delivery is refused. They now run in the event loop: `/chauffage_off` from SimpleX runs the action and answers, and rules fire on real notifications.
- Phone layout: the rule / command / summary editors no longer overflow the screen with long entity names.
- Chat commands: every message starting with `/` leaves a line in *Recent activity* (received, or "not a valid command" with the exact text). Invisible characters and a full-width `／` are ignored when reading the command.

## [2.15.0] - 2026-12-28

### Added
- **Quiet hours per rule** (*Notifications → rule → Timing*): a window such as 22:00 → 07:00 (it may cross midnight, in the Home Assistant time zone). During it the rule either **holds** the notifications and sends **one summary** when the window ends, or **ignores** them.
- **Urgent rules** bypass the quiet hours (alarm, smoke, water leak).
- **Grouping of identical repeats**: the same message from the same rule is sent once per chosen period (minutes); the next one tells how many identical ones were skipped.
- *Recent activity* shows *held*, *ignored (quiet hours)* and *grouped* outcomes, plus the summaries sent.
- **Scheduled summaries** (*Notifications → Scheduled summaries*): a message listing the state of chosen entities (with unit), sent at a set time on chosen weekdays (none = every day) to the chats you pick, e.g. every morning at 8:00. Sent at most once a day, within 30 minutes after the set time (a restart at noon does not send the morning summary). *Run* sends it now to try it; results appear in *Recent activity*.
- WebSocket commands `simplex/summaries_list|save|delete|run` (admin). Stored in `.storage/simplex.rules`.
- **README** (English and French) rewritten with screenshots (fictional data) and ready-made recipes; screenshots in `docs/img/`.

Held notifications are kept in memory: a Home Assistant restart during the quiet window drops them.

## [2.14.3] - 2026-12-26

### Added
- **Command wizard with the entity's own settings.** After choosing the entity, the actions and their parameters come from its attributes: a heating/climate offers *Set mode* (the modes it really supports, e.g. Off), *Set temperature* (min/max/step), *Set preset*; lights (brightness), covers (position), fans (speed), media players (volume), `select`/`input_select` (options), `number`/`input_number` (value). The service `data` is built for you.
- **Contact sheet (*Manage* tab, administrators):** rename (display name stored in Home Assistant), add to / remove from a group, delete the contact (with confirmation). WebSocket commands `simplex/contact_groups`, `simplex/contact_manage`; `simplex/prefs_set` accepts `display_name`.
- Commands appear in **Recent activity** with the reason when ignored (unknown, disabled, contact not allowed, too old) and the result of the service call.

### Fixed
- A command whose service never returns no longer hangs: after 25 s the chat gets "❌ … délai dépassé".

## [2.14.2] - 2026-12-23

### Fixed
- ***Manage* tab: touching a contact opened the conversation.** It now opens the contact's own sheet: open the chat, pin, mute, archive, edit quick replies, and (administrators) the notification rules and commands that concern this contact, with a shortcut to edit them.

## [2.14.1] - 2026-12-23

### Added
- **Recent activity** (bottom of the *Notifications* tab): the last events the integration received from Home Assistant (sidebar bell, `notify.*` calls, watched entities) and what was done with each: sent, failed (with the reason) or *no rule matches*. It answers "why did this notification not reach SimpleX?". WebSocket command `simplex/rules_log` (admin).

### Changed
- **Creating a command is now a 3-step guided form.** Search the entity by name (no more typing ids), pick an action suited to its type (light: turn off/on/toggle; heating: turn off/on; shutter: open/close/stop; lock; script; scene; automation; media player; vacuum; alarm…), and the command name is suggested for you (`eteindre_chauffage`). Reply, description, custom service and JSON data moved under *Advanced*. If there is a single contact, it is preselected.

## [2.14.0] - 2026-12-22

### Added
- **Threshold alerts.** In *Notifications → Alert on a value or state*: send a message when a numeric entity goes **below** or **above** a threshold (e.g. outside temperature below -6 °C → "🥶 Attention grand froid"). It fires once when the value crosses the threshold, not at every update. Message variables: `{name}` `{state}` `{old}` `{entity_id}` `{threshold}`.
- **Commands from SimpleX.** In *Notifications → New command*: define `/stop_chauffage` (turn off / on / toggle an entity, run a script, activate a scene, or call any service with JSON data), the reply message, and the contacts allowed to use it. `/aide` (or `/help`) lists the commands a contact may use. A **Try** button runs a command from the dashboard.
  - Safety: only commands you defined, only from the **direct contacts** you allowed (never groups), messages older than 5 minutes are ignored, and unknown or forbidden commands get no answer.
- WebSocket commands `simplex/commands_list|save|delete|run` (admin).

### Fixed
- Deleting a notification rule from the dashboard did nothing (the rule id clashed with the WebSocket message id). The commands now use `rule_id` / `command_id`.

## [2.13.1] - 2026-12-22

### Added
- **The Messenger dashboard is installed and kept up to date automatically.** On first start it is created; after an update it is replaced by the new shipped version **only if you never edited it** (a customised dashboard is left untouched), and it is not recreated if you deleted it on purpose. No more manual *Configure → Install dashboard* step.
- **Quick menu on each conversation**: right-click (computer) or long-press (phone) on a row to pin, mute, archive or edit its quick replies without opening it.

## [2.13.0] - 2026-12-21

### Added
- **Notification rules and a new *Notifications* tab** in the Messenger dashboard (administrators). Choose what goes to which SimpleX chat(s), per rule:
  - all Home Assistant notifications (sidebar bell + `notify.*` calls), or only the bell, or only `notify.*` calls (mobile app, automations);
  - or **an entity changing state** (door opened, alarm triggered…), optionally only when it becomes a given state, with an optional message using `{name}`, `{state}`, `{old}`, `{entity_id}`;
  - optional text filter, several chats per rule, enable/disable switch, edit, delete.
  - A **Test** button sends a test message to the rule's chats right away and shows the exact error if it fails (bridge down, unknown chat…).
- WebSocket commands `simplex/rules_list`, `rules_save`, `rules_delete`, `rules_test` (admin). Rules are stored in `.storage/simplex.rules`.

### Changed
- The former *Configure → Notifications* options step is replaced by the tab. Chats that were selected there are migrated once into a first rule ("Notifications Home Assistant").
- Delivery is logged (`custom_components.simplex.rules`): a warning with the reason when a rule cannot be delivered.

## [2.12.4] - 2026-12-19

### Fixed
- **A notification visible in Home Assistant could still be missing in SimpleX.** When a notification is created again with the same id (automations with a fixed `notification_id`, repairs, `http-login`…), Home Assistant reports it as *updated*, not *added*, and the mirror ignored it. Both are now forwarded. Debug log: `custom_components.simplex.notifications`.

## [2.12.3] - 2026-12-19

### Fixed
- **The messenger card no longer slides under a fixed bar at the bottom of the screen** (Dockbar, custom footers…). The card detects it by itself and stops above it, so the message field and the microphone stay reachable. No setting needed; `bottom_offset` still works and, when set, replaces the automatic detection.

## [2.12.2] - 2026-12-19

### Changed
- **Clearer voice recording flow when Home Assistant is opened over `http://`.** The dialog now opens the secure recorder straight away and explains it in 3 numbered steps (open, accept the certificate once, record and send); the QR code is folded away (only useful for another device). If the recorder port is not set yet, it shows the exact settings path and the value to enter (8124) instead of a generic HTTPS warning.

## [2.12.1] - 2026-12-19

### Fixed
- **Home Assistant notifications were not reaching SimpleX unless they came from the sidebar bell.** The mirror now also relays calls to `notify.*` services (`notify.mobile_app_*`, `notify.notify`, automations…). New option *Also include notify.\* services* (on by default) in *Configure → Notifications*. Our own services, `persistent_notification` (already covered) and mobile_app commands (`clear_notification`, `request_location_update`, `command_*`) are never forwarded.
- The mirror now logs what it does: the chats it mirrors to at startup, and a warning when the bridge is down or a chat in the options no longer exists.

## [2.12.0] - 2026-12-18

### Added
- **Pinned, muted and archived conversations.** From the "⋮" menu of a conversation: pinned chats stay at the top of the list, muted ones show a quiet badge and no longer count in the unread total, archived ones move to a new *Archived* filter. Stored on the Home Assistant side (`.storage/simplex.prefs`), shared by every device, independent of the SimpleX CLI. Muting only affects the dashboard (it does not change SimpleX notifications).
- **Quick replies per conversation** (text only): buttons above the message field that send the text in one tap. Edited from the conversation menu (one reply per line, 12 max).
- **Health panel** (administrators, bottom of the *Manage* tab): bridge connection, integration version, contacts/groups, unread count, received/sent files (count and size), retention settings, HTTPS recorder status, last CLI error, and a *Clean up now* button.
- New WebSocket commands `simplex/prefs_set`, `simplex/health` (admin), `simplex/cleanup` (admin); `simplex/conversations` rows now carry `pinned`, `muted`, `archived`, `replies`.

## [2.11.0] - 2026-12-18

### Added
- **"Manage" tab in the dashboard** (next to "Chats"), with quick actions *Invite* (QR code), *Join a link* and *New group*.
  - **Contacts**: list with status and unread count; tap to open the chat.
  - **Groups**: expand a group to see its members and roles; administrators can change a role, remove a member, add one of their contacts, rename the group or leave it.
- Uses the existing services (`create_group`, `add_group_member`, `set_group_member_role`, `remove_group_member`, `rename_group`, `leave_group`, `accept_invite`, `list_group_members`): no new backend.

## [2.10.0] - 2026-12-17

### Added
- **HTTPS voice recorder built into the integration.** New option *Advanced settings → HTTPS voice recorder port* (0 = off, e.g. 8124). The integration then serves a small recorder page over HTTPS with a self-signed certificate it generates, so voice messages can be recorded even when Home Assistant is opened over `http://`. From the dashboard, the microphone button offers "Record on a secure page" (QR code + button). Access uses a 10-minute token tied to one conversation, created by an administrator.
- Upload processing is shared (`process_upload`) between the HA endpoint and the recorder.

## [2.9.0] - 2026-12-17

### Added
- **Voice recording from the dashboard**: when Home Assistant is opened over `http://` the microphone button now explains why (browsers allow a microphone on HTTPS pages only), links to the new guide `docs/voice-https.md` (Nabu Casa, reverse proxy with a real certificate on the LAN) and offers to send an existing recording.
- **Invite button with QR code** in the dashboard (admins only): a one-time invitation (single contact) or your permanent address, shown as a QR code to scan from the SimpleX app, with copy / share and a "waiting for the connection" state that closes by itself when the new contact appears. New admin-only websocket command `simplex/invitation`.
- Recordings are converted to AAC `.m4a` with `ffmpeg` when available, so they play on iOS too.

## [2.8.6] - 2026-12-16

### Added
- **Automatic cleanup of media files**: *Advanced settings* → "Delete files after (days)" (default 30) and "Max folder size (MB)". Oldest files go first; the inbox is only cleaned if it is writable.
- Pictures and clips you sent are now displayed in full (the media endpoint also serves the outbox), not only as a thumbnail.

### Changed
- Microphone button without HTTPS: clearer message that live recording needs HTTPS and a file picker for an existing recording; docs explain how to get HTTPS on the LAN.

## [2.8.5] - 2026-12-16

### Fixed
- **Received pictures showed a broken image.** The media endpoint requires authentication, which `<img>`, `<audio>` and `<video>` cannot send; the card now uses signed URLs (`auth/sign_path`), so received photos, voice messages and videos load.
- Image / video bubbles show their thumbnail while the file itself is not (yet) available (e.g. a sent picture, "Transferring…").
- Date separators no longer pile up at the top of the thread.

## [2.8.4] - 2026-12-16

### Added
- Card option `bottom_offset` (px): lifts the message field above a floating dock bar that would cover the send / microphone button.
- **Voice messages over plain http:// (LAN).** The browser forbids a live microphone without HTTPS, so the microphone button now opens the phone's own voice recorder and sends the recording as a voice message.
- Accepted audio extensions: `.aac`, `.3gp`, `.amr` (phone recorders).

### Changed
- Uploads go through `hass.fetchWithAuth` (expired tokens are refreshed) and failures show the HTTP status and the server's message.

## [2.8.3] - 2026-12-16

### Fixed
- **Photos and videos sent from the dashboard stayed "Not sent".** SimpleX requires a thumbnail in `image` / `video` messages and none was provided. A thumbnail is now generated (Pillow, with a neutral placeholder as fallback, e.g. HEIC) for the dashboard, `simplex.send_file` and uploads. Videos also carry their duration.
- Clearer microphone messages: insecure connection (HTTPS required), permission blocked (with the Android path), or no usable microphone.

## [2.8.2] - 2026-12-16

### Fixed
- **Entry setup failed** with `NameError: SERVICE_INSTALL_DASHBOARD` (constant never defined): services were not registered and the integration did not load.
- `entity_category` now uses `EntityCategory.DIAGNOSTIC` (HA rejected the string `"diagnostic"` for the sensors / binary sensors).
- Card registration no longer reads files in the event loop (blocking I/O warning).
- Regression tests for service registration and entity categories.

## [2.8.0] - 2026-12-14

### Added
- **Home Assistant notifications to SimpleX.** *Configure → Notifications*: pick the contacts/groups that also receive HA's own notifications
  (sidebar bell, repairs, `notify.persistent_notification`). Empty = off.
- **`@name` in notifications.** In a group, `@Paul` (or `@'Jean Dupont'`) written in a
  `notify.simplex_chat_<group>` message becomes a real SimpleX mention when it
  matches exactly one member; otherwise it stays plain text and the message is
  still sent.
- History items now carry the reactions already on a message
  (`reactions: [{emoji, count, mine}]`).

### Changed
- **Clearer Configure menu**: five entries instead of seven — *Contacts* and *Groups*
  (each: add or join, rename, remove, list), *Notifications*, *Messenger dashboard*,
  *Advanced settings* — with short labels, one explanatory text per page and every text
  translated (English and French).
- **One dashboard.** The eleven bundled dashboards are replaced by a single
  *SimpleX Messenger* (`simplex_messenger`): a full-screen messaging app for
  desktop, tablet and phone. Dashboards you installed earlier keep working;
  `simplex.install_dashboard` now only offers `simplex_messenger`.
- `simplex-messenger-card` rewritten: conversation list with search and filters,
  grouped bubbles, delivery ticks, reaction chips and picker (3 max per message),
  voice-message recorder and waveform player, `@mention` completion in groups,
  image lightbox, file chips, bridge-down banner, light/dark theme, three layouts.
  The old "Glass" options are ignored.

### Fixed
- A voice recorded in the dashboard is now sent as a real SimpleX voice message
  (the upload endpoint accepts `duration`); an audio upload without a duration
  is sent as a plain file instead of an invalid "audio" message type.

## [2.7.0] - 2026-12-12

Needs **simplex-bridge v1.7.0 or later** (or a SimpleX CLI 7.1.5 you run yourself):
earlier bridge images could not finish downloading received files and voice
messages. The wire formats used below were checked on a real SimpleX CLI 7.1.5 by the
bridge's validation suite (19 PASS / 0 WARN / 0 FAIL).

### Added

- **Group management services**: `create_group`, `add_group_member`,
  `list_group_members`, `set_group_member_role` (observer, member, moderator,
  admin, owner), `remove_group_member`, `rename_group`, `join_group`, `leave_group`.
  A member can be given by display name or numeric id; a group by alias or id.
- **@mentions**: `send_message` takes `mentions: [names]` in a group, and incoming
  messages carry `mentions` and `mentioned` (true when the bot is named).
- **Reactions**: `send_reaction`, and the `simplex_reaction_received` event.
- **Voice messages**: `send_voice` (audio file or media source), and received voice
  messages arrive with `file.kind: voice`.
- `simplex_group_member_changed` event: joined, joining, connected, left, removed,
  role changed, group renamed (with `about_self`, `by_member`, roles).
- Real SimpleX frames (anonymised) as test fixtures, in `tests/data`.

### Changed

- 21 services (was 10).

## [2.6.0]

Earlier releases: see the GitHub releases page.
