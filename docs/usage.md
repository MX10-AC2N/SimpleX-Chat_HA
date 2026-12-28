# Usage

## Notifications

```yaml
action: notify.send_message
data:
  message: "Dinner is ready!"
target:
  entity_id: notify.simplex_chat_alice
```

Multiple recipients:

```yaml
target:
  entity_id:
    - notify.simplex_chat_alice
    - notify.simplex_chat_family
```

---

## Services

### Send a message

```yaml
action: simplex.send_message
data:
  alias: Alice
  message: "Front door opened"
  title: "Security"
```

By chat reference instead of alias:

```yaml
action: simplex.send_message
data:
  chat_ref: "@3"
  message: "Front door opened"
```

### Send a file or an image

```yaml
action: simplex.send_file
data:
  alias: Alice
  file_path: /config/simplex_outbox/clip.ogg
  message: "Doorbell recording"   # optional caption
```

The path must be readable by the `simplex-chat` process — use a volume
shared with the bridge container (see [DOCKER.md](../DOCKER.md)).

### Send a voice message

```yaml
action: simplex.send_voice
data:
  alias: Alice
  file_path: /config/simplex_outbox/alert.m4a
  duration: 12          # seconds, required
```

`duration` is required because the CLI does not measure the file. Use AAC
in a `.m4a` container: it is what the mobile apps play; other codecs are
not guaranteed to. The path must be readable by the `simplex-chat` process,
like for `send_file`. A voice message is never silently downgraded to a
plain file: if the CLI refuses it, the service fails.

> **Status:** the command follows the official Bot API, but the codec
> support is still to be confirmed on a real CLI 7.1.5 (bridge test T16).

### React to a message

```yaml
action: simplex.send_reaction
data:
  alias: Alice
  item_id: 17            # the item_id of the message
  emoji: "👍"
  add: true              # false to take the reaction away
```

Instead of `emoji` you can give `reaction`: the raw object found in the
`reaction` field of a `simplex_reaction_received` event, which sends a
reaction back exactly as it was received.

> **Status:** the exact JSON of an emoji reaction on the wire is still to
> be confirmed on a real CLI 7.1.5 (bridge test T15). Until then, prefer
> `reaction` when answering a received reaction.

### Manage groups

The bot can create and administer groups. Every group service takes either a
`group_id` (the number after `#` in a chat reference) or a group `alias`.

```yaml
action: simplex.create_group
data:
  name: famille            # one word, no spaces
response_variable: group   # -> {group_id: 1, name: famille}
```

```yaml
action: simplex.add_group_member
data:
  group_id: 1
  contact_alias: alice     # or contact_id: 3
  role: member             # observer | member | moderator | admin | owner
```

| Service | What it does |
|---|---|
| `create_group` | Creates a group owned by the bot, returns `group_id` and `name` |
| `add_group_member` | Invites one of the bot's contacts |
| `list_group_members` | Returns the members (ids, names, roles, status) |
| `set_group_member_role` | Changes a member's role (`member` = display name or numeric member id) |
| `remove_group_member` | Removes a member |
| `leave_group` | The bot leaves the group |
| `join_group` | Accepts a pending invitation |
| `rename_group` | Renames the group (one word) |

What changed in a group comes back as `simplex_group_member_changed` events
(see [Group membership](#group-membership)).

**What is verified.** Bridge test T18 ran every command behind these services
against a real SimpleX CLI 7.1.5 (2026-12-10): group creation, invitation,
`list_group_members` (fields `groupMemberId`, `localDisplayName`, `memberRole`,
`memberStatus`; the bot itself is not listed), role changes to `observer`,
`moderator`, `admin` and `owner` (each confirmed by the member list), rename,
removal and leaving. A member given as a name resolves when exactly one member
has that name. The promoted member sees a `memberRole` event.
Not verified: what happens when the bot lacks the right to act
(only an admin or an owner can change roles or remove members, only an owner can
rename a group).

### Mention members

In a group, `send_message` can mention members. Give their names in `mentions`
and write `@name` in the message:

```yaml
action: simplex.send_message
data:
  alias: famille
  message: "@phone1 dinner is ready"
  mentions: [phone1]
```

A name with spaces is rewritten `@'Jean Paul'` for you. The name must match exactly
one member of the group (see `list_group_members`); an unknown member or a
message without the matching `@name` is refused, and a mention is never sent
as plain text by mistake. Mentions only work in groups.

An incoming mention shows up in `simplex_message_received` as `mentions`, and
`mentioned: true` when it is the bot that was named (handy for "reply only when
someone calls me" automations).

**What is verified.** The command syntax, the refusal of an unknown member
(`invalidMention`) and the shape of the sent item (`mentions`, `formattedText`)
were checked on a real CLI 7.1.5; the names with spaces too. The bridge test T19
checks both directions with a second client; its first real run is still to come.

### Search across every conversation

```yaml
action: simplex.search
data:
  query: "dinner"
  limit: 50
```

### Activity statistics

```yaml
action: simplex.activity_stats
data:
  days: 30
```

Returns the daily series and the per-chat breakdown (count over the window,
all-time total, unread count).

### Create an invitation

```yaml
action: simplex.create_invite
```

The response contains `invite_link`.

### Accept an invitation

```yaml
action: simplex.accept_invite
data:
  invite_link: "https://simplex.chat/invitation#..."
  alias: Bob
```

### Discover / refresh

```yaml
action: simplex.refresh_contacts
```

Forces a re-read of the CLI's contact and group lists. The integration also
re-reads them after every reconnection.

### Mark as read

```yaml
action: simplex.mark_read
data:
  alias: Alice
  item_ids: [17, 18]
```

---

## Incoming events

Every incoming message fires `simplex_message_received`:

```yaml
automation:
  - alias: "React to a SimpleX message"
    trigger:
      - platform: event
        event_type: simplex_message_received
    condition:
      - condition: template
        value_template: "{{ trigger.event.data.alias == 'Alice' }}"
    action:
      - action: notify.persistent_notification
        data:
          message: "{{ trigger.event.data.text }}"
```

| Key            | Description                                 |
|----------------|---------------------------------------------|
| `alias`        | Alias of the chat (configured or derived)   |
| `chat_ref`     | `@123` or `#456`                            |
| `display_name` | Display name of the contact / group         |
| `sender`       | Who wrote it (group members)                |
| `type`         | `contact` or `group`                        |
| `text`         | Message body                                |
| `direction`    | `incoming` / `outgoing`                     |
| `status`       | `sent` / `delivered` / `read` / `sending`   |
| `item_id`      | Internal SimpleX ID                         |
| `timestamp`    | Message timestamp                           |
| `edited`       | Whether the message was edited              |
| `file`         | Attachment metadata (name, size, media URL) |
| `mentions`     | Names of the members mentioned with `@`    |
| `mentioned`    | `true` when the bot itself is mentioned     |

A voice message arrives as a normal message whose `file.kind` is `voice`;
its length in seconds is in `file.duration` when the CLI provides it.

### Reactions

`simplex_reaction_received` fires when a contact or a group member adds or
removes a reaction:

| Key         | Description                                                    |
|-------------|----------------------------------------------------------------|
| `added`     | `true` when put on the message, `false` when taken off         |
| `emoji`     | The emoji, or empty for a reaction kind that is not an emoji   |
| `reaction`  | The raw reaction object (can be sent back with `send_reaction`)|
| `item_id`   | Id of the message that was reacted to                          |
| `alias`, `chat_ref`, `display_name`, `type` | The chat, as for messages  |
| `sender`    | Who reacted (the group member in a group)                      |
| `direction` | `outgoing` for your own reaction, `incoming` otherwise         |
| `timestamp` | When the reaction was sent                                     |
| `raw`       | The untouched CLI event                                        |

A thumbs-up used as an acknowledgement:

```yaml
automation:
  - alias: "Acknowledge an alert with a thumbs-up"
    trigger:
      - platform: event
        event_type: simplex_reaction_received
        event_data:
          emoji: "👍"
          added: true
          direction: incoming
    action:
      - action: input_boolean.turn_off
        target:
          entity_id: input_boolean.alarm_pending
```

### Group membership

`simplex_group_member_changed` fires when the membership of a group
changes:

| Key           | Description                                              |
|---------------|----------------------------------------------------------|
| `event`       | `joined` (seen by the owner), `joining` then `connected` (what the bot sees when another member arrives), `left`, `removed`, `role_changed` or `updated` (group renamed / profile changed) |
| `alias`, `chat_ref`, `group_name` | The group                            |
| `member`      | The member concerned                                     |
| `member_id`, `member_role` | Their id and current role                   |
| `by_member`   | Who did it (removals and role changes)                   |
| `from_role`, `to_role` | Only for `role_changed`                         |
| `with_messages` | Only for `removed`: their messages were deleted too    |
| `previous_group_name` | Only for `updated`: the name before the change   |
| `about_self`  | `true` when the bot itself was promoted/demoted or removed (then `by_member` is who did it) |
| `raw`         | The untouched CLI event                                  |

Other events:

| Event | Fired when |
|-------|-----------|
| `simplex_targets_updated` | A chat was discovered or removed |
| `simplex_activity_updated` | The activity counters changed |
| `simplex_error` | The CLI answered with a `chatCmdError` |

---

## Entities

Entities live on two kinds of devices:

- the **Simplex Chat** device — the integration itself
  (`sensor.simplex_chat_*`, `binary_sensor.simplex_chat_connection`);
- one device **per contact/group**, named after it
  (`sensor.alice_last_message`, `binary_sensor.alice_connected`, …).

| Entity | Description |
|--------|-------------|
| `binary_sensor.simplex_chat_connection` | WebSocket status (+ last CLI error as attributes) |
| `sensor.simplex_chat_last_message` | Last **received** message, with sender/timestamp attributes |
| `sensor.simplex_chat_known_contacts` | Number of chats known (configured + discovered) |
| `sensor.simplex_chat_configured_contacts` | Number of chats configured by hand |
| `sensor.simplex_chat_discovered_contacts` | Number of auto-discovered chats |
| `sensor.simplex_chat_unread_messages` | Total unread messages |
| `sensor.simplex_chat_last_error` | Last CLI error (diagnostic) |
| `sensor.simplex_chat_messages_today` | Messages received today (all chats) |
| `sensor.simplex_chat_messages_week` | Messages received over the last 7 days |
| `sensor.<contact>_last_message` | Last message of one contact/group |
| `sensor.<contact>_unread_messages` | Unread counter of one contact/group |
| `sensor.<contact>_messages_today` | Messages received today on one contact/group |
| `binary_sensor.<contact>_connected` | Connectivity of one contact/group |

> **Entity ids and the 2.0 upgrade** — the integration device used to be
> named *SimpleX Chat*, which Home Assistant slugifies to `simple_x_chat_*`.
> The ids documented above (`simplex_chat_*`) have always been the ones in
> the README and the dashboards, so before 2.0 the shipped dashboards could
> not find their entities. Version 2.0 renames the device and migrates the
> entity ids of existing installs automatically.

---

## Searching across every conversation

The conversation-list card's search box filters the list as you type.
Press **Enter** (or the 🔍 button) to search the *message text* of every
conversation at once — the CLI command behind it is
`/_get items count=<n> search=<text>`, which matches across all chats.

Results are grouped by conversation, with the matching snippets
highlighted; clicking a group opens that conversation. The same search is
available as the `simplex.search` service and the `simplex/search`
websocket command.

---

## Sending images

The chat view and the intercom card have a **picture button** (📷). The
upload endpoint accepts `image` as well as `audio` and `video`, and the
kind is inferred from the file extension when it is not stated.

Pictures are sent as SimpleX `image` content (not as generic file
attachments), so they are displayed inline by the SimpleX clients.

Accepted image extensions: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`,
`.bmp`, `.heic`, `.heif`.

---

## Activity statistics

SimpleX exposes no counters, so the integration derives them from the
chat history: the counters are back-filled from the history at start-up
and then maintained incrementally.

The `daily` attribute of `sensor.simplex_chat_messages_week` holds the
per-day series the dashboards draw as a small bar chart. The
`simplex.activity_stats` service returns the same series plus a per-chat
breakdown.

---

## Assist / LLM

Two tools are registered automatically:

- `send_simplex_message` — *"Send a SimpleX message to Alice: I'll be home in 10 minutes"*
- `search_simplex_messages` — *"When did I tell Alice about the dinner?"*

---

## Home Assistant notifications on SimpleX

Every contact and group has a `notify.simplex_chat_<alias>` entity, so any
automation can notify it:

```yaml
action: notify.send_message
data:
  entity_id: notify.simplex_chat_alice
  title: Front door
  message: Opened at {{ now().strftime('%H:%M') }}
```

**Send everything HA notifies.** *Messenger dashboard → Notifications* tab (since
2.13.0, see "Notification rules" below), then pick the chats. Every new
notification in the sidebar bell (including `notify.persistent_notification`,
repairs and update notices) is also sent there as `🔔 *Title*` + text.
Notifications created by SimpleX itself are never forwarded (no loop when the
bridge is down), and nothing is sent while the bridge is disconnected.

**Mention someone in a group.** Write `@name` (or `@'Jean Dupont'` for a name with
spaces) in the message sent to a group's notify entity: if it matches exactly one
member it becomes a real SimpleX mention; otherwise it stays plain text.


## Next steps

- [Install a dashboard](dashboards.md)
- [Something not working?](troubleshooting.md)


## Pin, mute, archive, quick replies and health (2.12.0)

Open a conversation and use the **⋮** menu in its header:

- **Pin**: the conversation stays at the top of the list.
- **Mute**: grey badge, not counted in the unread total of the *Chats* tab (dashboard only).
- **Archive**: hidden from the list; an *Archived* filter appears when at least one exists.
- **Quick replies**: one reply per line (12 max); they show as buttons above the message field of that conversation and send the text on tap.

These settings are stored in Home Assistant (`.storage/simplex.prefs`) and shared by all devices.

Administrators also get a **Health** section at the bottom of the *Manage* tab (bridge, version, counters, media folders, retention, recorder, last error) with a *Clean up now* button that applies the retention options immediately.

## Mirroring Home Assistant notifications (2.12.1)

*(Superseded in 2.13.0 by the Notifications tab, see below.)* Besides the sidebar bell, the option *Also include notify.\* services* relays `notify.mobile_app_*`, `notify.notify` and the notifications sent by your automations. If nothing arrives, use the **Test** button of the rule and check the log (`custom_components.simplex`): a warning appears when the bridge is not connected.

## Notification rules (2.13.0)

*Messenger dashboard → Notifications* tab (administrators). Press **Send all HA notifications…** to forward everything to a chat in two taps, or **New rule** to choose precisely:

| Source | Sends |
|---|---|
| All Home Assistant notifications | the sidebar bell **and** `notify.*` calls |
| Bell only | `persistent_notification`, repairs, update notices… |
| `notify.*` only | mobile app, automations calling `notify.xxx` |
| An entity changing state | e.g. `binary_sensor.front_door` becoming `on`, with an optional message such as `🚪 {name} : {state}` |

Each rule can have a text filter (case-insensitive), several chats and an on/off switch. **Test** sends a test message and shows the error if it fails. The chats selected in the old *Configure → Notifications* options were migrated into a first rule.

## Threshold alerts and chat commands (2.14.0)

**Alert on a value** — *Notifications → Alert on a value or state*: pick the entity (e.g. `sensor.temperature_exterieure`), *When the value goes below…* `-6`, a message such as `🥶 Attention grand froid : {state}°C`, and the chats. It fires once per crossing.

**Commands** — *Notifications → New command*:

1. name `stop_chauffage`, action *Turn off*, entity `climate.chauffage`;
2. reply `🔥 Chauffage arrêté`;
3. allowed contacts: yours.

Then send `/stop_chauffage` to the bridge from SimpleX; Home Assistant runs `homeassistant.turn_off` and answers. `/aide` lists your commands. For anything else choose *Other service…* and give the service (`climate.set_hvac_mode`) and its data as JSON (`{"hvac_mode": "off"}`).

Only the contacts you tick can use a command, groups never can, and nothing outside your list is executed.

## Recent activity and the command wizard (2.14.1)

*Notifications → Recent activity* lists what Home Assistant handed to the integration and the outcome. If a notification you see in Home Assistant is **not** in this list, it is not a notification the integration can observe (for example a device-discovery card or a Repairs item, which are not persistent notifications): use an *Alert on a value or state* rule on the matching entity (e.g. an `update.*` entity) instead. If it is listed as *no rule matches*, check the rule's source and text filter; if it is listed with an error, the message explains why the delivery failed.

*New command* is now: 1) search the entity, 2) pick the action, 3) confirm the suggested name, tick the contact, save.

## Commands and contacts (2.14.3)

- In the command wizard, pick the entity first: the offered actions follow its type and attributes (e.g. a heating offers *Set mode* with its real modes, so `/chauffage_off` = `climate.set_hvac_mode` with `{"hvac_mode": "off"}`).
- If a command does nothing, open *Notifications → Recent activity*: every `/command` received is listed with the reason it was ignored or the result of the call.
- *Manage → contact*: rename (shown in Home Assistant only), add to / remove from a group, delete the contact. Deleting uses the CLI command `/_delete @id full notify=off`; its result is reported in the sheet.

## Quiet hours and repeats (2.15.0)

In a rule, open *Timing: quiet hours and repeats*. Set a window (e.g. 22:00 → 07:00) and choose *Hold* (one summary at the end) or *Ignore*; tick *Urgent* on the rules that must always get through. *Group identical repeats* sends the same message once per period, then mentions how many were skipped. Notifications held during the night are lost if Home Assistant restarts before the window ends.

## Scheduled summaries (2.16.0)

*Notifications → Scheduled summaries → New summary*: pick a time, optional weekdays, the entities to list and the chats. Example: 08:00 every day, "Bonjour, voici la maison", outside temperature + heating + door sensors. The message looks like `📋 *Title*` followed by `• Name : state unit` lines. The time uses the Home Assistant time zone.

## Screens

| Notifications tab | Rule with quiet hours | Command wizard |
|---|---|---|
| ![](img/notifications.png) | ![](img/rule-editor.png) | ![](img/command-wizard.png) |

| Scheduled summary | Contact sheet | Manage tab |
|---|---|---|
| ![](img/summary-editor.png) | ![](img/contact.png) | ![](img/manage.png) |
