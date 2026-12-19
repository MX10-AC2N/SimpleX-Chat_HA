"""Constants for the SimpleX Chat integration."""

from homeassistant.const import Platform

DOMAIN = "simplex"

CONF_WS_URL = "ws_url"
CONF_TARGETS = "targets"  # dict: alias -> {"chat_ref": "@id|#id", "name": "...", "type": "contact|group"}
CONF_OUTBOX_DIR = "outbox_dir"  # dossier partagé avec le conteneur simplex-ws (clips audio/vidéo)
CONF_INBOX_DIR = "inbox_dir"  # dossier (lecture seule) où le CLI dépose les fichiers REÇUS
CONF_AUTO_ACCEPT_FILES = "auto_accept_files"
CONF_AUTO_DISCOVER = "auto_discover"
CONF_RETENTION_DAYS = "retention_days"  # delete media files older than N days (0 = never)
CONF_RECORDER_PORT = "recorder_port"  # HTTPS voice recorder port (0 = disabled)
CONF_MAX_STORAGE_MB = "max_storage_mb"  # per-folder size cap in MB, oldest first (0 = none)
CONF_MIRROR_SERVICES = "mirror_services"  # also mirror notify.* service calls (mobile_app, ...)
CONF_MIRROR_TARGETS = "mirror_targets"  # aliases that receive HA's own notifications
DEFAULT_WS_URL = "ws://127.0.0.1:5225"
DEFAULT_OUTBOX_DIR = "/config/simplex_outbox"
# Doit correspondre au sous-dossier où ton fork simplex-bridge écrit les
# fichiers reçus (flag CLI --files-folder) — voir DOCKER.md. On ne peut pas
# déduire ce chemin automatiquement : il dépend de la version/configuration
# du CLI dans le bridge.
DEFAULT_INBOX_DIR = "/config/simplex_inbox/received_files"
DEFAULT_AUTO_ACCEPT_FILES = True
# Auto-discovery of the CLI's contacts/groups on startup and on connection
# events. When off, only manually configured targets are exposed.
DEFAULT_AUTO_DISCOVER = True
DEFAULT_RETENTION_DAYS = 30
DEFAULT_RECORDER_PORT = 0
DEFAULT_MAX_STORAGE_MB = 0

# Taille max d'un clip envoyé depuis la tablette (octets) — garde-fou upload
MAX_UPLOAD_BYTES = 50 * 1024 * 1024  # 50 Mo

# Extensions autorisées selon le type de clip
UPLOAD_EXTENSIONS = {
    "audio": (".ogg", ".opus", ".m4a", ".mp3", ".wav", ".webm", ".aac", ".3gp", ".amr"),
    "video": (".webm", ".mp4", ".mov", ".mkv"),
    "image": (".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".heic", ".heif"),
}

# Extension de repli quand le nom d'origine n'en fournit pas d'utile.
DEFAULT_UPLOAD_EXTENSION = {
    "audio": ".ogg",
    "video": ".webm",
    "image": ".jpg",
}

PLATFORMS: list[Platform] = [
    Platform.NOTIFY,
    Platform.BINARY_SENSOR,
    Platform.SENSOR,
]

# Events
EVENT_MESSAGE_RECEIVED = f"{DOMAIN}_message_received"
EVENT_CONNECTION_CHANGED = f"{DOMAIN}_connection_changed"
# Fired when the set of known chats changed (a contact/group was discovered
# or removed) so the entity platforms can create/destroy their entities.
EVENT_TARGETS_UPDATED = f"{DOMAIN}_targets_updated"
# Fired when the CLI answered with a chatCmdError, so the last error can be
# surfaced as an entity attribute and in the logbook.
EVENT_ERROR = f"{DOMAIN}_error"
# Fired when the activity counters changed (a message, or a history
# back-fill) so the statistics sensors can refresh.
EVENT_ACTIVITY_UPDATED = f"{DOMAIN}_activity_updated"
# Fired when a contact or a group member added / removed a reaction on a
# message (CLI event `chatItemReaction`).
EVENT_REACTION_RECEIVED = f"{DOMAIN}_reaction_received"
# Fired when the membership of a group changed: a member joined, left, was
# removed, or had their role changed (CLI events `joinedGroupMember`,
# `leftMember`, `deletedMember`, `memberRole`).
EVENT_GROUP_MEMBER_CHANGED = f"{DOMAIN}_group_member_changed"

# Services
SERVICE_SEND_MESSAGE = "send_message"
SERVICE_INSTALL_DASHBOARD = "install_dashboard"
SERVICE_SEND_FILE = "send_file"
SERVICE_ACCEPT_INVITE = "accept_invite"
SERVICE_CREATE_INVITE = "create_invite"
SERVICE_LIST_CONTACTS = "list_contacts"
SERVICE_LIST_GROUPS = "list_groups"
SERVICE_REFRESH_CONTACTS = "refresh_contacts"
SERVICE_MARK_READ = "mark_read"
SERVICE_SEARCH = "search"
SERVICE_ACTIVITY_STATS = "activity_stats"
SERVICE_SEND_REACTION = "send_reaction"
SERVICE_SEND_VOICE = "send_voice"
SERVICE_CREATE_GROUP = "create_group"
SERVICE_ADD_GROUP_MEMBER = "add_group_member"
SERVICE_LIST_GROUP_MEMBERS = "list_group_members"
SERVICE_SET_GROUP_MEMBER_ROLE = "set_group_member_role"
SERVICE_REMOVE_GROUP_MEMBER = "remove_group_member"
SERVICE_LEAVE_GROUP = "leave_group"
SERVICE_JOIN_GROUP = "join_group"
SERVICE_RENAME_GROUP = "rename_group"

# HTTP upload view (tablette → HA) and read-only media view (fichiers reçus)
UPLOAD_URL_PATH = "/api/simplex/upload"
MEDIA_URL_PATH = "/api/simplex/media"

EVENT_FILE_RECEIVED = f"{DOMAIN}_file_received"

# Errors
ERROR_CANNOT_CONNECT = "cannot_connect"
ERROR_INVITE_FAILED = "invite_failed"
ERROR_ALIAS_EXISTS = "alias_exists"
ERROR_INVALID_LINK = "invite_invalid"
ERROR_TIMEOUT = "invite_timeout"
ERROR_WS_NOT_CONNECTED = "ws_not_connected"
ERROR_FILE_TOO_LARGE = "file_too_large"
ERROR_UNKNOWN_ALIAS = "unknown_alias"