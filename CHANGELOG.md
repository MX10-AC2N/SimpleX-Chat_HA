# Changelog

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
