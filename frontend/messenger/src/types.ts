export interface HassConnection {
  sendMessagePromise<T = any>(msg: Record<string, unknown>): Promise<T>;
  subscribeEvents(cb: (ev: { data?: any }) => void, type: string): Promise<() => void>;
}

export interface HomeAssistant {
  language?: string;
  locale?: { language?: string };
  states?: Record<string, { state: string } | undefined>;
  themes?: { darkMode?: boolean };
  selectedTheme?: { dark?: boolean } | null;
  auth?: { data?: { access_token?: string } };
  fetchWithAuth?: (path: string, init?: RequestInit) => Promise<Response>;
  connection: HassConnection;
  callService(
    domain: string,
    service: string,
    data?: Record<string, unknown>,
    target?: unknown,
    notifyOnError?: boolean,
    returnResponse?: boolean,
  ): Promise<any>;
}

/** Options of `custom:simplex-messenger-card`. */
export interface SimplexMessengerConfig {
  type: string;
  /** Header title of the conversation list (default: "SimpleX"). */
  title?: string;
  /** Accent colour (any CSS colour). Default: SimpleX teal. */
  accent_color?: string;
  show_search?: boolean;
  /** Fixed height (px or CSS length). Default: fills the viewport. */
  height?: string;
  /** Hide the "private messenger" brand header of the list. */
  show_branding?: boolean;
  /** Extra space (px) under the message field, e.g. to clear a floating dock bar. */
  bottom_offset?: number;
  history_limit?: number;
  auto_mark_read?: boolean;
  entry_id?: string;
  connection_entity?: string;
  /** Kept for compatibility with the 2.6 "Glass" configuration; ignored. */
  glass_intensity?: string;
  navigate_prefix?: string;
  navigate_mode?: string;
}

export interface FileInfo {
  file_id?: number | null;
  name?: string | null;
  size?: number | null;
  kind?: "image" | "voice" | "file";
  media_url?: string | null;
  /** Small data-URI thumbnail carried by image/video messages. */
  preview?: string | null;
  duration?: number | null;
}

export interface ReactionCount {
  emoji: string;
  count: number;
  mine: boolean;
}

/** A normalised chat item (see mapping.normalize_chat_item). */
export interface Message {
  item_id?: number | null;
  alias?: string | null;
  chat_ref?: string | null;
  type?: "contact" | "group";
  direction: "incoming" | "outgoing";
  sender?: string | null;
  text?: string;
  file?: FileInfo | null;
  status?: "sending" | "sent" | "delivered" | "read";
  edited?: boolean;
  timestamp?: string | number | null;
  mentions?: string[];
  mentioned?: boolean;
  reactions?: ReactionCount[];
  /** Client side only: an optimistic bubble not yet confirmed by the bridge. */
  pending?: boolean;
  failed?: boolean;
  _key?: string;
}

export interface Conversation {
  alias: string;
  chat_ref: string;
  name: string;
  type: "contact" | "group";
  connected?: boolean;
  discovered?: boolean;
  last_message?: Partial<Message> | null;
  unread_count?: number | null;
  pinned?: boolean;
  muted?: boolean;
  archived?: boolean;
  replies?: string[];
  display_name?: string;
  original_name?: string;
}

export interface HealthEntry {
  connected: boolean;
  last_error: string | null;
  contacts: number;
  groups: number;
  unread: number;
  inbox: HealthFolder;
  outbox: HealthFolder;
  retention_days: number;
  max_storage_mb: number;
  recorder_port: number;
  recorder_running: boolean;
}

export interface HealthFolder {
  path: string;
  exists: boolean;
  writable: boolean;
  files: number;
  bytes: number;
}

export interface SearchGroup {
  chat_ref: string;
  alias?: string | null;
  name?: string | null;
  type?: string;
  messages: Message[];
}

export interface Thread {
  messages: Message[];
  hasMore: boolean;
  loaded: boolean;
  loading: boolean;
  error?: string;
}

export interface GroupMember {
  groupMemberId: number;
  localDisplayName?: string;
  memberProfile?: { displayName?: string };
  memberRole?: string;
  memberStatus?: string;
  memberCategory?: string;
}

export interface NotifRule {
  id?: string;
  name: string;
  enabled: boolean;
  source: "all" | "bell" | "notify" | "state";
  contains: string;
  targets: string[];
  entity_id: string;
  to_state: string;
  message: string;
  mode: "change" | "below" | "above";
  threshold: number | string | null;
  quiet_start?: string;
  quiet_end?: string;
  quiet_mode?: "hold" | "drop";
  urgent?: boolean;
  cooldown?: number;
}

export interface ChatCommand {
  id?: string;
  command: string;
  description: string;
  enabled: boolean;
  service: string;
  entity_id: string;
  data: string;
  reply: string;
  allowed: string[];
}

export interface Summary {
  id?: string;
  name: string;
  enabled: boolean;
  time: string;
  days: number[];
  entities: string[];
  header: string;
  targets: string[];
}
