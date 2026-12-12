# Changelog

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
