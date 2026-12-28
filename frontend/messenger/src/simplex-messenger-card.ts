import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import qrcode from "qrcode-generator";
import { svg } from "lit";
import { SimplexApi } from "./api";
import type { GroupMember, HealthEntry, HealthFolder, NotifRule, ChatCommand, Summary } from "./types";
import {
  MAX_REACTIONS_PER_MESSAGE,
  QUICK_REACTIONS,
  dayKey,
  epoch,
  formatDay,
  formatDuration,
  formatListStamp,
  formatSize,
  formatTime,
  hue,
  initials,
  mentionToken,
  previewOf,
  segments,
} from "./format";
import { strings, type Strings } from "./i18n";
import { styles } from "./styles";
import type {
  Conversation,
  HomeAssistant,
  Message,
  ReactionCount,
  SearchGroup,
  SimplexMessengerConfig,
  Thread,
} from "./types";
import "./voice-player";

type Layout = "wide" | "medium" | "narrow";
interface LogEntry {
  ts: number;
  kind: string;
  label: string;
  rule: string;
  outcome: string;
  ok: boolean | null;
}

type Filter = "all" | "unread" | "groups" | "archived";

const DEFAULT_CONNECTION = "binary_sensor.simplex_chat_connection";
const VOICE_GUIDE_URL = "https://github.com/MX10-AC2N/SimpleX-Chat_HA/blob/main/docs/voice-https.md";
const MAX_RECORD_SECONDS = 300;
const STORAGE_KEY = "simplex-messenger:last";

const ICONS = {
  chat: html`<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12Z" /></svg>`,
  search: html`<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>`,
  close: html`<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>`,
  back: html`<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg>`,
  attach: html`<svg viewBox="0 0 24 24"><path d="m21 11-8.6 8.6a5 5 0 0 1-7-7l9-9a3.4 3.4 0 0 1 4.8 4.8l-9 9a1.8 1.8 0 0 1-2.6-2.6L15 6.5" /></svg>`,
  link: html`<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" /></svg>`,
  groupAdd: html`<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3" /><path d="M3 19a6 6 0 0 1 12 0M16 5.5a3 3 0 0 1 0 5.5M18 19a5 5 0 0 0-2.5-4.3" /></svg>`,
  chevron: html`<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></svg>`,
  bell: html`<svg viewBox="0 0 24 24"><path d="M6 17h12l-2-3V10a4 4 0 0 0-8 0v4zM10 20a2 2 0 0 0 4 0" /></svg>`,
  plus: html`<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>`,
  pin: html`<svg viewBox="0 0 24 24"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7" /></svg>`,
  bellOff: html`<svg viewBox="0 0 24 24"><path d="M6 17h12l-2-3V10a4 4 0 0 0-6-3.4M8 10v4l-2 3M10 20a2 2 0 0 0 4 0M4 4l16 16" /></svg>`,
  archive: html`<svg viewBox="0 0 24 24"><path d="M4 5h16v4H4zM5 9v10h14V9M10 13h4" /></svg>`,
  more: html`<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="19" r="1.6" /></svg>`,
  reply: html`<svg viewBox="0 0 24 24"><path d="M10 8V4l-7 7 7 7v-4c6 0 9 2 11 6 0-7-4-11-11-12z" /></svg>`,
  invite: html`<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="3.5" /><path d="M3.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6" /></svg>`,
  mic: html`<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>`,
  send: html`<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" /></svg>`,
  trash: html`<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>`,
  image: html`<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="m21 16-5-5-9 9" /></svg>`,
  file: html`<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5" /></svg>`,
  down: html`<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>`,
  check: html`<svg viewBox="0 0 16 12"><path d="m1.5 6.5 3.2 3.2L11 2" /></svg>`,
  check2: html`<svg viewBox="0 0 16 12"><path d="m1 6.5 3.2 3.2L10.5 2M7 8.6l1 1L14.8 2" /></svg>`,
  clock: html`<svg viewBox="0 0 16 12"><circle cx="8" cy="6" r="4.2" /><path d="M8 3.8V6l1.5 1" /></svg>`,
  group: html`<svg viewBox="0 0 24 24"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7 0a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4ZM9 13c-3 0-6 1.5-6 4v2h12v-2c0-2.5-3-4-6-4Zm7 .5c-.5 0-1 0-1.5.2 1.2.9 2 2.1 2 3.800V19h5v-1.800c0-2-2.500-3.700-5.500-3.700Z" /></svg>`,
};

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

type CmdParam = { key: string; kind: "select" | "number"; label: string; options?: { value: string; label: string }[]; min?: number; max?: number; step?: number; def: string | number; unit?: string; scale?: number };
type CmdAction = { service: string; label: string; word: string; param?: CmdParam };

export class SimplexMessengerCard extends LitElement {
  static styles = styles;

  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _convs: { state: true },
    _convsState: { state: true },
    _active: { state: true },
    _layout: { state: true },
    _query: { state: true },
    _hits: { state: true },
    _filter: { state: true },
    _selected: { state: true },
    _menu: { state: true },
    _lightbox: { state: true },
    _voiceHelp: { state: true },
    _invite: { state: true },
    _secRec: { state: true },
    _threadMenu: { state: true },
    _rowMenu: { state: true },
    _contactSheet: { state: true },
    _cstate: { state: true },
    _qrEdit: { state: true },
    _health: { state: true },
    _tab: { state: true },
    _rules: { state: true },
    _rulesError: { state: true },
    _ruleEdit: { state: true },
    _cmds: { state: true },
    _sums: { state: true },
    _sumEdit: { state: true },
    _cmdEdit: { state: true },
    _log: { state: true },
    _groupOpen: { state: true },
    _groupMembers: { state: true },
    _dialog: { state: true },
    _toast: { state: true },
    _rec: { state: true },
    _stick: { state: true },
    _newCount: { state: true },
    _mentionList: { state: true },
    _tick: { state: true },
  };

  hass?: HomeAssistant;
  private _config?: SimplexMessengerConfig;
  private _convs: Conversation[] = [];
  private _convsState: "loading" | "ready" | "error" = "loading";
  private _convsError = "";
  private _active: string | null = null;
  private _layout: Layout = "wide";
  private _query = "";
  private _hits: SearchGroup[] | null = null;
  private _filter: Filter = "all";
  private _selected: string | null = null; // "<alias>:<key>"
  private _menu = false;
  private _threadMenu = false;
  private _rowMenu: Conversation | null = null;
  private _contactSheet: Conversation | null = null;
  private _cstate: { groups: { group_id: number; name: string; member_id: number | null }[] | null; busy: boolean; name: string; confirm: boolean; error: string } = { groups: null, busy: false, name: "", confirm: false, error: "" };
  private _pressTimer?: number;
  private _pressed = false;
  private _qrEdit: { alias: string; text: string; busy: boolean } | null = null;
  private _health: { loading: boolean; error?: string; version?: string; entry?: HealthEntry; cleaning?: boolean } | null = null;
  private _lightbox: string | null = null;
  private _voiceHelp = false;
  private _tab: "chats" | "manage" | "notifs" = "chats";
  private _rules: NotifRule[] | null = null;
  private _rulesError = "";
  private _cmds: ChatCommand[] | null = null;
  private _sums: Summary[] | null = null;
  private _sumEdit: { sum: Summary; q: string; busy: boolean; error: string } | null = null;
  private _cmdEdit: { cmd: ChatCommand; q: string; touched: boolean; advanced: boolean; busy: boolean; error: string } | null = null;
  private _log: LogEntry[] = [];
  private _ruleEdit: { rule: NotifRule; busy: boolean; error: string } | null = null;
  private _groupOpen: string | null = null;
  private _groupMembers: Record<string, { loading: boolean; error?: string; list?: GroupMember[] }> = {};
  private _dialog: {
    kind: "join" | "newgroup" | "rename" | "addmember";
    alias?: string;
    value: string;
    role: string;
    busy: boolean;
    error: string;
  } | null = null;
  private _secRec: { loading?: boolean; url?: string; error?: string } | null = null;
  private _invite: {
    kind: "one_time" | "address";
    link: string;
    loading: boolean;
    error: string;
    known: string[];
    copied: boolean;
  } | null = null;
  private _toast: { text: string; error: boolean } | null = null;
  private _rec: { start: number; elapsed: number } | null = null;
  private _stick = true;
  private _newCount = 0;
  private _mentionList: string[] = [];
  private _tick = 0;

  private _threads = new Map<string, Thread>();
  private _drafts = new Map<string, string>();
  private _draftMentions = new Map<string, Set<string>>();
  private _members = new Map<string, string[]>();
  /** Live reaction state per message: "<alias>:<item_id>" -> emoji -> {count, mine}. */
  private _reacts = new Map<string, Map<string, { count: number; mine: boolean }>>();
  private _api?: SimplexApi;
  private _unsub?: () => void;
  private _subscribing = false;
  private _ro?: ResizeObserver;
  private _cover = 0; // px at the bottom of the viewport hidden by another fixed bar (Dockbar...)
  private _coverTimer?: number;
  private _searchTimer?: number;
  private _toastTimer?: number;
  private _clockTimer?: number;
  private _pendingSeq = 0;
  private _recorder?: MediaRecorder;
  private _recStream?: MediaStream;
  private _recChunks: Blob[] = [];
  private _recCancelled = false;
  private _recTimer?: number;
  private _recMime = "";
  private _mentionAt = -1;
  private _mentionIdx = 0;
  private _loadingOlder = false;
  private _lastHassConnection?: unknown;
  private _readInFlight = new Set<string>();
  private _boundPop = () => this._syncFromLocation();
  private _boundKey = (e: KeyboardEvent) => this._onGlobalKey(e);
  private _boundVis = () => {
    this._fit();
    this._measureCover();
  };

  // ------------------------------------------------------------------
  // Lovelace card contract
  // ------------------------------------------------------------------

  static getStubConfig(): Partial<SimplexMessengerConfig> {
    return { show_search: true, history_limit: 50, auto_mark_read: true };
  }

  static async getConfigElement(): Promise<HTMLElement> {
    return document.createElement("simplex-messenger-card-editor");
  }

  setConfig(config: SimplexMessengerConfig): void {
    this._config = {
      show_search: true,
      show_branding: true,
      history_limit: 50,
      auto_mark_read: true,
      ...config,
    };
    this._api = new SimplexApi(() => this.hass, this._config.entry_id);
    if (this._config.accent_color) this.style.setProperty("--sx-accent", this._config.accent_color);
    else this.style.removeProperty("--sx-accent");
    const off = Number(this._config.bottom_offset);
    if (Number.isFinite(off) && off > 0) this.style.setProperty("--sx-bottom-offset", `${Math.min(off, 300)}px`);
    else this.style.removeProperty("--sx-bottom-offset");
  }

  getCardSize(): number {
    return 10;
  }

  getGridOptions() {
    return { columns: 12, rows: 10, min_columns: 6, min_rows: 6 };
  }

  private get t(): Strings {
    return strings(this.hass?.locale?.language ?? this.hass?.language);
  }

  private get _lang(): string | undefined {
    return this.hass?.locale?.language ?? this.hass?.language;
  }

  // ------------------------------------------------------------------
  // Lifecycle
  // ------------------------------------------------------------------

  connectedCallback(): void {
    super.connectedCallback();
    this._ro = new ResizeObserver(() => this._fit());
    this._ro.observe(this);
    window.addEventListener("popstate", this._boundPop);
    window.addEventListener("hashchange", this._boundPop);
    window.addEventListener("resize", this._boundVis);
    window.visualViewport?.addEventListener("resize", this._boundVis);
    document.addEventListener("keydown", this._boundKey);
    // Relative times ("12:03", "Yesterday") must roll over at midnight.
    this._clockTimer = window.setInterval(() => (this._tick = Date.now()), 60_000);
    // A bar added by another integration (Dockbar...) can appear after the card.
    for (const ms of [300, 1200, 3500]) window.setTimeout(() => this._measureCover(), ms);
    this._coverTimer = window.setInterval(() => this._measureCover(), 4000);
    if (this.hass) this._start();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._ro?.disconnect();
    window.removeEventListener("popstate", this._boundPop);
    window.removeEventListener("hashchange", this._boundPop);
    window.removeEventListener("resize", this._boundVis);
    window.visualViewport?.removeEventListener("resize", this._boundVis);
    document.removeEventListener("keydown", this._boundKey);
    window.clearInterval(this._clockTimer);
    window.clearInterval(this._coverTimer);
    this._unsub?.();
    this._unsub = undefined;
    this._cancelRecording(true);
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("hass") && this.hass) {
      const conn = this.hass.connection;
      if (conn !== this._lastHassConnection) {
        // First hass, or the websocket was re-created after a reconnect.
        this._lastHassConnection = conn;
        if (this.isConnected) this._start();
      }
    }
  }

  protected updated(changed: PropertyValues): void {
    const dark = !!(this.hass?.themes?.darkMode ?? window.matchMedia?.("(prefers-color-scheme: dark)").matches);
    this.toggleAttribute("dark", dark);
    if (changed.has("_active") || changed.has("_layout")) this._fit();
  }

  protected firstUpdated(): void {
    this._fit();
  }

  private async _start(): Promise<void> {
    if (!this._api || this._subscribing) return;
    this._subscribing = true;
    try {
      this._unsub?.();
      this._unsub = await this._api.subscribe({
        message: (d) => this._onMessage(d),
        reaction: (d) => this._onReaction(d),
        targets: () => void this._loadConversations().then(() => this._checkInviteConnected()),
        connection: () => (this._tick = Date.now()),
        file: (d) => this._onFile(d),
        group: (d) => this._onGroupChange(d),
      });
    } finally {
      this._subscribing = false;
    }
    await this._loadConversations();
    this._syncFromLocation();
  }

  private _deepAt(x: number, y: number): Element | null {
    let el = document.elementFromPoint(x, y);
    while (el?.shadowRoot) {
      const inner = el.shadowRoot.elementFromPoint(x, y);
      if (!inner || inner === el) break;
      el = inner;
    }
    return el;
  }

  private static _parent(n: Node): Node | null {
    return n.parentNode ?? (n as ShadowRoot).host ?? null;
  }

  /**
   * Height (px) of a fixed bar covering the bottom of the screen (a Dockbar at
   * the bottom, for instance), so the card can stop above it. Only fixed
   * elements that are not part of the card's own ancestry count, which keeps
   * the measure stable once the card has shrunk.
   */
  private _measureCover(): void {
    const rect = this.getBoundingClientRect();
    if (!rect.width || Number(this._config?.bottom_offset) > 0) return;
    const vv = window.visualViewport;
    const bottom = Math.floor(vv ? vv.offsetTop + vv.height : window.innerHeight) - 1;
    const ours = new Set<Node>();
    for (let n: Node | null = this; n; n = SimplexMessengerCard._parent(n)) ours.add(n);
    const isFixedBar = (el: Element | null): boolean => {
      if (!el) return false;
      for (let n: Node | null = el; n; n = SimplexMessengerCard._parent(n)) {
        if (ours.has(n)) return false;
        if (n instanceof Element && getComputedStyle(n).position === "fixed") return true;
      }
      return false;
    };
    const covers = [0.15, 0.5, 0.85].map((f) => {
      const x = Math.round(rect.left + rect.width * f);
      let y = bottom;
      while (y > bottom - 240 && isFixedBar(this._deepAt(x, y))) y -= 4;
      return bottom - y;
    });
    covers.sort((a, b) => a - b);
    const cover = covers[1] > 8 ? covers[1] + 4 : 0; // median: ignores a small floating button
    if (Math.abs(cover - this._cover) > 2) {
      this._cover = cover;
      this._fit();
    }
  }

  /** Size the card to the viewport (also when the phone keyboard opens). */
  private _fit(): void {
    const w = this.clientWidth || this.getBoundingClientRect().width;
    const layout: Layout = w >= 880 ? "wide" : w >= 560 ? "medium" : "narrow";
    if (layout !== this._layout) this._layout = layout;
    const cfg = this._config as (SimplexMessengerConfig & { height?: string }) | undefined;
    if (cfg?.height) {
      this.style.height = /^\d+$/.test(cfg.height) ? `${cfg.height}px` : cfg.height;
      return;
    }
    const top = this.getBoundingClientRect().top;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const manual = Number(cfg?.bottom_offset) > 0;
    const h = Math.max(480, Math.round(vh - Math.max(0, top) - 8 - (manual ? 0 : this._cover)));
    this.style.height = `${h}px`;
  }

  // ------------------------------------------------------------------
  // Data
  // ------------------------------------------------------------------

  private async _loadConversations(): Promise<void> {
    if (!this._api) return;
    try {
      const list = await this._api.conversations();
      this._convs = list;
      this._convsState = "ready";
    } catch (err) {
      this._convsState = "error";
      this._convsError = (err as Error)?.message ?? String(err);
    }
  }

  private _conv(alias: string | null): Conversation | undefined {
    return alias ? this._convs.find((c) => c.alias === alias) : undefined;
  }

  private _thread(alias: string): Thread {
    let th = this._threads.get(alias);
    if (!th) {
      th = { messages: [], hasMore: false, loaded: false, loading: false };
      this._threads.set(alias, th);
    }
    return th;
  }

  private async _loadThread(alias: string): Promise<void> {
    const th = this._thread(alias);
    if (!this._api || th.loading) return;
    th.loading = true;
    th.error = undefined;
    this.requestUpdate();
    try {
      const { messages, hasMore } = await this._api.history(alias, this._config?.history_limit ?? 50);
      const keep = th.messages.filter((m) => m.pending || m.failed);
      th.messages = [...messages, ...keep];
      th.hasMore = hasMore;
      th.loaded = true;
    } catch (err) {
      th.error = (err as Error)?.message ?? String(err);
    } finally {
      th.loading = false;
      this.requestUpdate();
    }
    if (this._active === alias) {
      this._scrollBottom();
      void this._markRead(alias);
    }
  }

  private async _loadOlder(): Promise<void> {
    const alias = this._active;
    if (!alias || !this._api || this._loadingOlder) return;
    const th = this._thread(alias);
    if (!th.hasMore) return;
    const first = th.messages.find((m) => m.item_id);
    if (!first?.item_id) return;
    this._loadingOlder = true;
    const box = this._box();
    const prev = box?.scrollHeight ?? 0;
    this.requestUpdate();
    try {
      const { messages, hasMore } = await this._api.history(alias, this._config?.history_limit ?? 50, first.item_id);
      const have = new Set(th.messages.map((m) => m.item_id).filter(Boolean));
      th.messages = [...messages.filter((m) => !m.item_id || !have.has(m.item_id)), ...th.messages];
      th.hasMore = hasMore && messages.length > 0;
      this.requestUpdate();
      await this.updateComplete;
      if (box) box.scrollTop += box.scrollHeight - prev;
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
    } finally {
      this._loadingOlder = false;
      this.requestUpdate();
    }
  }

  /** Re-fetch the latest messages and merge them (after a send or an upload). */
  private async _syncTail(alias: string): Promise<void> {
    if (!this._api) return;
    try {
      const { messages } = await this._api.history(alias, 30);
      const th = this._thread(alias);
      const byId = new Map<number, Message>();
      for (const m of th.messages) if (m.item_id) byId.set(m.item_id, m);
      for (const m of messages) if (m.item_id) byId.set(m.item_id, m);
      const settled = [...byId.values()];
      const noId = th.messages.filter((m) => !m.item_id);
      // A confirmed outgoing message replaces its optimistic twin.
      const remaining = noId.filter((p) => {
        if (!p.pending) return true;
        const twin = messages.some(
          (m) => m.direction === "outgoing" && (m.text ?? "") === (p.text ?? "") && !!m.file === !!p.file,
        );
        if (twin) this._revoke(p);
        return !twin;
      });
      th.messages = [...settled, ...remaining].sort((a, b) => epoch(a.timestamp) - epoch(b.timestamp) || (a.item_id ?? 1e15) - (b.item_id ?? 1e15));
      th.loaded = true;
      this.requestUpdate();
      if (this._active === alias && this._stick) this._scrollBottom();
    } catch {
      /* the next event or a manual refresh will catch up */
    }
  }

  private _signed = new Map<string, { url: string; at: number }>();
  private _signing = new Set<string>();

  /** Signed URL for a protected /api/simplex/media path (blob: and data: URLs pass through). */
  private _src(url: string | null | undefined): string | null {
    if (!url) return null;
    if (!url.startsWith("/api/")) return url;
    const hit = this._signed.get(url);
    if (hit && Date.now() - hit.at < 45 * 60_000) return hit.url;
    if (!this._signing.has(url) && this._api) {
      this._signing.add(url);
      this._api
        .signPath(url)
        .then((signed) => this._signed.set(url, { url: signed, at: Date.now() }))
        .catch((err) => console.warn("simplex-messenger: cannot sign", url, err))
        .finally(() => {
          this._signing.delete(url);
          this.requestUpdate();
        });
    }
    return hit?.url ?? null;
  }

  private _revoke(m: Message): void {
    const u = m.file?.media_url;
    if (u?.startsWith("blob:")) URL.revokeObjectURL(u);
  }

  // ------------------------------------------------------------------
  // Live events
  // ------------------------------------------------------------------

  private _onMessage(data: any): void {
    const { raw: _raw, entry_id: _e, ...m } = data ?? {};
    const alias: string | undefined = m.alias;
    if (!alias) return void this._loadConversations();
    const msg = m as Message;
    const conv = this._conv(alias);
    const visible = this._active === alias && !document.hidden;

    if (!conv) void this._loadConversations();
    else {
      conv.last_message = msg;
      if (msg.direction === "incoming" && !visible) conv.unread_count = (conv.unread_count ?? 0) + 1;
      this._convs = [...this._convs];
    }

    const th = this._threads.get(alias);
    if (th?.loaded) {
      const idx = msg.item_id ? th.messages.findIndex((x) => x.item_id === msg.item_id) : -1;
      if (idx >= 0) th.messages[idx] = { ...th.messages[idx], ...msg };
      else {
        if (msg.direction === "outgoing") {
          const p = th.messages.findIndex((x) => x.pending && (x.text ?? "") === (msg.text ?? "") && !!x.file === !!msg.file);
          if (p >= 0) {
            this._revoke(th.messages[p]);
            th.messages.splice(p, 1);
          }
        }
        th.messages.push(msg);
      }
      th.messages = [...th.messages];
      if (this._active === alias) {
        if (this._stick || msg.direction === "outgoing") this._scrollBottom();
        else if (msg.direction === "incoming") this._newCount += 1;
      }
    }
    if (visible && msg.direction === "incoming") void this._markRead(alias, msg.item_id ?? undefined);
  }

  private _onFile(data: any): void {
    const alias = data?.alias;
    if (alias && this._threads.get(alias)?.loaded) void this._syncTail(alias);
  }

  private _onGroupChange(data: any): void {
    const alias = data?.alias;
    if (alias) this._members.delete(alias);
    void this._loadConversations();
  }

  private _onReaction(data: any): void {
    const alias: string | undefined = data?.alias;
    const itemId: number | undefined = data?.item_id;
    const emoji = str(data?.emoji ?? data?.reaction?.emoji);
    if (!alias || !itemId || !emoji) return;
    const added = data?.added !== false;
    const outgoing = data?.direction === "outgoing" || data?.by_self === true;
    this._applyReaction(alias, itemId, emoji, added, outgoing);
  }

  private _reactKey(alias: string, itemId: number): string {
    return `${alias}:${itemId}`;
  }

  private _reactionMap(alias: string, itemId: number): Map<string, { count: number; mine: boolean }> {
    const key = this._reactKey(alias, itemId);
    let map = this._reacts.get(key);
    if (!map) {
      map = new Map();
      const base = this._threads.get(alias)?.messages.find((m) => m.item_id === itemId)?.reactions ?? [];
      for (const r of base) map.set(r.emoji, { count: r.count, mine: r.mine });
      this._reacts.set(key, map);
    }
    return map;
  }

  private _applyReaction(alias: string, itemId: number, emoji: string, added: boolean, mine: boolean): void {
    const map = this._reactionMap(alias, itemId);
    const cur = map.get(emoji) ?? { count: 0, mine: false };
    if (mine) {
      // Idempotent: our own optimistic toggle and the echoed event agree.
      if (cur.mine !== added) cur.count = Math.max(0, cur.count + (added ? 1 : -1));
      cur.mine = added;
    } else {
      cur.count = Math.max(0, cur.count + (added ? 1 : -1));
    }
    if (cur.count <= 0 && !cur.mine) map.delete(emoji);
    else map.set(emoji, cur);
    this._reacts.set(this._reactKey(alias, itemId), new Map(map));
    this.requestUpdate();
  }

  private _reactionsOf(alias: string, m: Message): ReactionCount[] {
    const live = m.item_id ? this._reacts.get(this._reactKey(alias, m.item_id)) : undefined;
    if (live) return [...live.entries()].map(([emoji, v]) => ({ emoji, ...v })).filter((r) => r.count > 0);
    return (m.reactions ?? []).filter((r) => r.count > 0);
  }

  private async _toggleReaction(m: Message, emoji: string): Promise<void> {
    const alias = this._active;
    if (!alias || !m.item_id || !this._api) return;
    const mine = this._reactionsOf(alias, m).filter((r) => r.mine);
    const has = mine.some((r) => r.emoji === emoji);
    if (!has && mine.length >= MAX_REACTIONS_PER_MESSAGE) {
      this._notify(this.t.reactionsLimit, true);
      return;
    }
    this._selected = null;
    this._applyReaction(alias, m.item_id, emoji, !has, true);
    try {
      await this._api.sendReaction(alias, m.item_id, emoji, !has);
    } catch (err) {
      this._applyReaction(alias, m.item_id, emoji, has, true);
      this._notify(String((err as Error)?.message ?? err), true);
    }
  }

  private async _markRead(alias: string, only?: number): Promise<void> {
    if (!this._api || this._config?.auto_mark_read === false) return;
    const conv = this._conv(alias);
    const th = this._threads.get(alias);
    if (!conv || (!only && !(conv.unread_count ?? 0))) return;
    const ids = only
      ? [only]
      : (th?.messages ?? [])
          .filter((m) => m.direction === "incoming" && m.item_id)
          .slice(-Math.max(1, Math.min(50, conv.unread_count ?? 1)))
          .map((m) => m.item_id as number);
    if (!ids.length || this._readInFlight.has(alias)) return;
    this._readInFlight.add(alias);
    conv.unread_count = 0;
    this._convs = [...this._convs];
    try {
      await this._api.markRead(alias, ids);
    } catch {
      /* best effort */
    } finally {
      this._readInFlight.delete(alias);
    }
  }

  // ------------------------------------------------------------------
  // Navigation
  // ------------------------------------------------------------------

  private _syncFromLocation(): void {
    const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (hash && this._conv(hash)) {
      if (this._active !== hash) this._select(hash, false);
    } else if (!hash && this._active && this._layout === "narrow") {
      this._active = null;
    } else if (!hash && !this._active) {
      try {
        const last = sessionStorage.getItem(STORAGE_KEY);
        if (last && this._layout !== "narrow" && this._conv(last)) this._select(last, false);
      } catch {
        /* storage unavailable */
      }
    }
  }

  private _open(alias: string): void {
    this._select(alias, true);
  }

  private _select(alias: string, push: boolean): void {
    this._saveDraft();
    this._cancelRecording(true);
    this._active = alias;
    this._selected = null;
    this._menu = false;
    this._mentionList = [];
    this._newCount = 0;
    this._stick = true;
    try {
      sessionStorage.setItem(STORAGE_KEY, alias);
    } catch {
      /* storage unavailable */
    }
    if (push) {
      const url = `${location.pathname}${location.search}#${encodeURIComponent(alias)}`;
      if (this._layout === "narrow") history.pushState(null, "", url);
      else history.replaceState(null, "", url);
    }
    const th = this._thread(alias);
    if (!th.loaded) void this._loadThread(alias);
    else {
      this._scrollBottom();
      void this._markRead(alias);
      void this._syncTail(alias);
    }
    if (this._conv(alias)?.type === "group") void this._loadMembers(alias);
    this.updateComplete.then(() => {
      this._restoreDraft();
      if (!window.matchMedia("(pointer: coarse)").matches) this._input()?.focus();
    });
  }

  private _close(): void {
    if (this._layout === "narrow" && location.hash) {
      history.back();
      return;
    }
    this._saveDraft();
    this._active = null;
  }

  private _onGlobalKey(e: KeyboardEvent): void {
    if (e.key !== "Escape") return;
    if (this._lightbox) this._lightbox = null;
    else if (this._selected || this._menu || this._mentionList.length) {
      this._selected = null;
      this._menu = false;
      this._mentionList = [];
    } else if (this._rec) this._cancelRecording(false);
    else if (this._query) this._setQuery("");
    else if (this._active && this._layout === "narrow") this._close();
  }

  // ------------------------------------------------------------------
  // Search
  // ------------------------------------------------------------------

  private _setQuery(q: string): void {
    this._query = q;
    window.clearTimeout(this._searchTimer);
    if (q.trim().length < 2) {
      this._hits = null;
      return;
    }
    this._searchTimer = window.setTimeout(async () => {
      try {
        const hits = await this._api?.search(q.trim());
        if (this._query === q) this._hits = hits ?? [];
      } catch {
        if (this._query === q) this._hits = [];
      }
    }, 300);
  }

  private _highlight(text: string, q: string): TemplateResult | string {
    const needle = q.trim().toLowerCase();
    const i = needle ? text.toLowerCase().indexOf(needle) : -1;
    if (i < 0) return text;
    return html`${text.slice(0, i)}<mark>${text.slice(i, i + needle.length)}</mark>${text.slice(i + needle.length)}`;
  }

  // ------------------------------------------------------------------
  // Scrolling
  // ------------------------------------------------------------------

  private _box(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(".messages");
  }

  private _input(): HTMLTextAreaElement | null {
    return this.renderRoot.querySelector<HTMLTextAreaElement>("textarea");
  }

  private _scrollBottom(): void {
    this._newCount = 0;
    this._stick = true;
    this.updateComplete.then(() =>
      requestAnimationFrame(() => {
        const b = this._box();
        if (b) b.scrollTop = b.scrollHeight;
      }),
    );
  }

  private _onScroll(e: Event): void {
    const b = e.currentTarget as HTMLElement;
    const near = b.scrollHeight - b.scrollTop - b.clientHeight < 80;
    if (near !== this._stick) this._stick = near;
    if (near) this._newCount = 0;
    if (b.scrollTop < 60) void this._loadOlder();
  }

  // ------------------------------------------------------------------
  // Composer
  // ------------------------------------------------------------------

  private _saveDraft(): void {
    const a = this._active;
    const el = this._input();
    if (a && el) this._drafts.set(a, el.value);
  }

  private _restoreDraft(): void {
    const el = this._input();
    if (!el || !this._active) return;
    el.value = this._drafts.get(this._active) ?? "";
    this._autoGrow(el);
    this.requestUpdate();
  }

  private _autoGrow(el: HTMLTextAreaElement): void {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }

  private _onInput(e: Event): void {
    const el = e.target as HTMLTextAreaElement;
    this._autoGrow(el);
    this._drafts.set(this._active ?? "", el.value);
    this.requestUpdate();
    this._updateMentionList(el);
  }

  private _onKeydown(e: KeyboardEvent): void {
    if (this._mentionList.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const n = this._mentionList.length;
        this._mentionIdx = (this._mentionIdx + (e.key === "ArrowDown" ? 1 : n - 1)) % n;
        this.requestUpdate();
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        this._pickMention(this._mentionList[this._mentionIdx]);
        return;
      }
    }
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !coarse) {
      e.preventDefault();
      void this._sendText();
    }
  }

  private async _loadMembers(alias: string): Promise<void> {
    if (this._members.has(alias) || !this._api) return;
    this._members.set(alias, []);
    const names = await this._api.groupMembers(alias);
    this._members.set(alias, names);
  }

  private _knownMembers(alias: string): string[] {
    const set = new Set(this._members.get(alias) ?? []);
    for (const m of this._threads.get(alias)?.messages ?? []) if (m.direction === "incoming" && m.sender) set.add(m.sender);
    return [...set].sort((a, b) => a.localeCompare(b));
  }

  private _updateMentionList(el: HTMLTextAreaElement): void {
    const alias = this._active;
    if (!alias || this._conv(alias)?.type !== "group") {
      this._mentionList = [];
      return;
    }
    const before = el.value.slice(0, el.selectionStart ?? el.value.length);
    const m = /(^|\s)@([^\s@']*)$/u.exec(before);
    if (!m) {
      this._mentionList = [];
      return;
    }
    this._mentionAt = before.length - m[2].length - 1;
    const q = m[2].toLowerCase();
    this._mentionList = this._knownMembers(alias)
      .filter((n) => n.toLowerCase().includes(q))
      .slice(0, 6);
    this._mentionIdx = 0;
  }

  private _pickMention(name: string): void {
    const el = this._input();
    const alias = this._active;
    if (!el || !alias) return;
    const caret = el.selectionStart ?? el.value.length;
    const token = `${mentionToken(name)} `;
    el.value = el.value.slice(0, this._mentionAt) + token + el.value.slice(caret);
    const pos = this._mentionAt + token.length;
    el.setSelectionRange(pos, pos);
    let set = this._draftMentions.get(alias);
    if (!set) this._draftMentions.set(alias, (set = new Set()));
    set.add(name);
    this._mentionList = [];
    this._drafts.set(alias, el.value);
    this._autoGrow(el);
    el.focus();
    this.requestUpdate();
  }

  private async _sendText(): Promise<void> {
    const alias = this._active;
    const el = this._input();
    if (!alias || !el || !this._api) return;
    const text = el.value.trim();
    if (!text) return;
    const mentions = [...(this._draftMentions.get(alias) ?? [])].filter((n) => text.includes(mentionToken(n)));
    el.value = "";
    this._drafts.delete(alias);
    this._draftMentions.delete(alias);
    this._autoGrow(el);
    this._mentionList = [];
    const pending = this._addPending(alias, { text, mentions });
    await this._deliver(alias, pending, text, mentions);
  }

  private async _deliver(alias: string, pending: Message, text: string, mentions: string[]): Promise<void> {
    pending.failed = false;
    pending.pending = true;
    this.requestUpdate();
    try {
      await this._api!.sendText(alias, text, mentions);
      window.setTimeout(() => void this._syncTail(alias), 600);
      window.setTimeout(() => void this._syncTail(alias), 2500);
    } catch (err) {
      pending.pending = false;
      pending.failed = true;
      this.requestUpdate();
      this._notify(String((err as Error)?.message ?? err), true);
    }
  }

  private _addPending(alias: string, extra: Partial<Message>): Message {
    const th = this._thread(alias);
    const m: Message = {
      direction: "outgoing",
      status: "sending",
      timestamp: new Date().toISOString(),
      pending: true,
      _key: `p${++this._pendingSeq}`,
      ...extra,
    };
    th.messages = [...th.messages, m];
    th.loaded = true;
    this._scrollBottom();
    return m;
  }

  private _retry(m: Message): void {
    const alias = this._active;
    if (!alias || !m.failed || m.file) return;
    void this._deliver(alias, m, m.text ?? "", m.mentions ?? []);
  }

  // --- attachments ---------------------------------------------------

  private async _onFilePicked(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = "";
    this._menu = false;
    for (const f of files) await this._uploadFile(f);
  }

  private async _onVoicePicked(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const duration = await this._audioDuration(file);
    await this._uploadFile(file, file.name || "voice.m4a", "audio", duration);
  }

  private _audioDuration(file: Blob): Promise<number> {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const audio = new Audio();
      const done = (s: number) => {
        URL.revokeObjectURL(url);
        resolve(Number.isFinite(s) && s >= 1 ? Math.min(Math.round(s), 600) : 1);
      };
      audio.preload = "metadata";
      audio.onloadedmetadata = () => done(audio.duration);
      audio.onerror = () => done(1);
      window.setTimeout(() => done(1), 4000);
      audio.src = url;
    });
  }

  private async _uploadFile(file: File | Blob, name?: string, kind?: string, duration?: number): Promise<void> {
    const alias = this._active;
    if (!alias || !this._api) return;
    const filename = name ?? (file as File).name ?? "file";
    const mime = file.type || "";
    const isImage = mime.startsWith("image/");
    const isVideo = mime.startsWith("video/");
    const isAudio = mime.startsWith("audio/");
    const url = URL.createObjectURL(file);
    const pending = this._addPending(alias, {
      file: {
        name: filename,
        size: file.size,
        kind: kind === "audio" ? "voice" : isImage ? "image" : "file",
        media_url: isImage || kind === "audio" || isAudio ? url : null,
        duration: duration ?? null,
      },
      text: "",
    });
    try {
      await this._api.upload(alias, file, filename, kind ?? (isImage ? "image" : isVideo ? "video" : isAudio ? "audio" : undefined), duration);
      window.setTimeout(() => void this._syncTail(alias), 800);
      window.setTimeout(() => void this._syncTail(alias), 3000);
    } catch (err) {
      pending.pending = false;
      pending.failed = true;
      this.requestUpdate();
      this._notify(String((err as Error)?.message ?? err), true);
    }
  }

  // --- voice recording -----------------------------------------------

  private _pickMime(): { mime: string; ext: string } {
    // AAC in .m4a is what the SimpleX mobile apps play; keep webm/ogg as fallbacks.
    const candidates: Array<[string, string]> = [
      ["audio/mp4;codecs=mp4a.40.2", ".m4a"],
      ["audio/mp4", ".m4a"],
      ["audio/webm;codecs=opus", ".webm"],
      ["audio/webm", ".webm"],
      ["audio/ogg;codecs=opus", ".ogg"],
    ];
    for (const [mime, ext] of candidates) {
      if (window.MediaRecorder?.isTypeSupported?.(mime)) return { mime, ext };
    }
    return { mime: "", ext: ".webm" };
  }

  // ------------------------------------------------------------------
  // Invitation (QR code)
  // ------------------------------------------------------------------

  private get _isAdmin(): boolean {
    return (this.hass as { user?: { is_admin?: boolean } } | undefined)?.user?.is_admin !== false;
  }

  private _openInvite(): void {
    this._invite = { kind: "one_time", link: "", loading: true, error: "", copied: false, known: this._convs.map((c) => c.alias) };
    void this._loadInvite("one_time");
  }

  private async _loadInvite(kind: "one_time" | "address"): Promise<void> {
    if (!this._api) return;
    const known = this._invite?.known ?? this._convs.map((c) => c.alias);
    this._invite = { kind, link: "", loading: true, error: "", copied: false, known };
    try {
      const res = await this._api.invitation(kind, this._config?.entry_id);
      if (this._invite?.kind === kind) this._invite = { ...this._invite, link: res.link, loading: false };
    } catch (err) {
      const msg = String((err as { message?: string })?.message ?? err);
      if (this._invite?.kind === kind) this._invite = { ...this._invite, loading: false, error: msg };
    }
  }

  /** A new conversation appeared while the invitation sheet is open: the contact connected. */
  private _checkInviteConnected(): void {
    if (!this._invite || this._invite.loading) return;
    const known = new Set(this._invite.known);
    const added = this._convs.find((c) => !known.has(c.alias));
    if (!added) return;
    this._invite = null;
    this._notify(this.t.inviteConnected.replace("{name}", added.name || added.alias));
  }

  private async _copyInvite(): Promise<void> {
    const link = this._invite?.link;
    if (!link) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(link);
      ok = true;
    } catch {
      // Not a secure page (http://): fall back to a temporary selection.
      const ta = document.createElement("textarea");
      ta.value = link;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      ta.remove();
    }
    if (ok && this._invite) this._invite = { ...this._invite, copied: true };
    this._notify(ok ? this.t.inviteCopied : this.t.inviteCopyFailed, !ok);
  }

  private async _shareInvite(): Promise<void> {
    const link = this._invite?.link;
    if (!link || !navigator.share) return;
    try {
      await navigator.share({ title: "SimpleX", text: this.t.inviteShareText, url: link });
    } catch {
      /* cancelled */
    }
  }

  private _qr(link: string): TemplateResult {
    // Error correction "L": the SimpleX links are long, a denser level would make the code unreadable.
    const qr = qrcode(0, "L");
    qr.addData(link, "Byte");
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
      }
    }
    const size = n + 8; // 4-module quiet zone
    return html`<svg class="qr" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label=${this.t.inviteQrLabel}>
      <rect width=${size} height=${size} fill="#fff" />
      ${svg`<path d=${d} fill="#000" />`}
    </svg>`;
  }

  private _renderInvite(): TemplateResult | typeof nothing {
    const inv = this._invite;
    if (!inv) return nothing;
    const t = this.t;
    const close = () => (this._invite = null);
    return html`<div class="lightbox" @click=${close}>
      <div class="sheet invite" @click=${(e: Event) => e.stopPropagation()}>
        <h3>${t.inviteTitle}</h3>
        <div class="seg" role="tablist">
          ${(["one_time", "address"] as const).map(
            (k) => html`<button
              role="tab"
              aria-selected=${inv.kind === k}
              class=${classMap({ on: inv.kind === k })}
              @click=${() => inv.kind !== k && void this._loadInvite(k)}
            >
              ${k === "one_time" ? t.inviteOneTime : t.inviteAddress}
            </button>`,
          )}
        </div>
        <p>${inv.kind === "one_time" ? t.inviteOneTimeHint : t.inviteAddressHint}</p>
        ${inv.loading
          ? html`<div class="qr-box"><span class="spinner"></span></div>`
          : inv.error
            ? html`<div class="qr-box err">${inv.error}</div>`
            : html`<div class="qr-box">${this._qr(inv.link)}</div>
                <code class="invite-link" @click=${(e: Event) => {
                  const sel = window.getSelection();
                  sel?.selectAllChildren(e.target as Node);
                }}>${inv.link}</code>
                ${inv.kind === "one_time" ? html`<p class="waiting"><span class="spinner small"></span>${t.inviteWaiting}</p>` : nothing}`}
        <div class="sheet-actions">
          ${inv.kind === "one_time" && !inv.loading
            ? html`<button class="sheet-btn" @click=${() => void this._loadInvite("one_time")}>${t.inviteNew}</button>`
            : nothing}
          ${inv.link && typeof navigator.share === "function"
            ? html`<button class="sheet-btn" @click=${() => void this._shareInvite()}>${t.inviteShare}</button>`
            : nothing}
          ${inv.link ? html`<button class="sheet-btn" @click=${() => void this._copyInvite()}>${inv.copied ? t.inviteCopiedShort : t.inviteCopy}</button>` : nothing}
          <button class="sheet-btn primary" @click=${close}>${t.close}</button>
        </div>
      </div>
    </div>`;
  }

  /** Secure recorder page served by the integration (works when HA itself is on http://). */
  private async _openRecorder(): Promise<void> {
    const alias = this._active;
    if (!alias || !this._api) return;
    this._secRec = { loading: true };
    try {
      const r = await this._api.recorderLink(alias, this._config?.entry_id);
      this._secRec = { url: `https://${location.hostname}:${r.port}/?t=${encodeURIComponent(r.token)}` };
    } catch (err) {
      const e = err as { code?: string; message?: string };
      this._secRec = { error: e.code === "recorder_disabled" ? this.t.recorderDisabled : String(e.message ?? err) };
    }
  }

  // ------------------------------------------------------------------
  // "Manage" tab: contacts, groups, invitations
  // ------------------------------------------------------------------

  private _totalUnread(): number {
    return this._convs.reduce((n, c) => n + (c.muted || c.archived ? 0 : (c.unread_count ?? 0)), 0);
  }

  private _openNotifs(): void {
    this._tab = "notifs";
    void this._loadRules();
    void this._loadCommands();
    void this._loadSummaries();
    void this._loadLog();
    void this._loadConversations();
  }

  private async _loadRules(): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ rules: NotifRule[] }>({
        type: "simplex/rules_list",
        ...(this._config?.entry_id ? { entry_id: this._config.entry_id } : {}),
      });
      this._rules = res.rules;
      this._rulesError = "";
    } catch (err) {
      this._rulesError = String((err as Error)?.message ?? err);
      this._rules ??= [];
    }
  }

  private _newRule(source: NotifRule["source"] = "all"): NotifRule {
    return { name: "", enabled: true, source, contains: "", targets: [], entity_id: "", to_state: "", message: "", mode: "change", threshold: null, quiet_start: "", quiet_end: "", quiet_mode: "hold", urgent: false, cooldown: 0 };
  }

  private async _saveRule(): Promise<void> {
    const e = this._ruleEdit;
    if (!e) return;
    const t = this.t;
    if (!e.rule.targets.length) return void (this._ruleEdit = { ...e, error: t.ruleNeedTarget });
    if (e.rule.source === "state" && !e.rule.entity_id.trim()) return void (this._ruleEdit = { ...e, error: t.ruleNeedEntity });
    if (e.rule.source === "state" && e.rule.mode !== "change" && Number.isNaN(Number(String(e.rule.threshold ?? "").replace(",", "."))))
      return void (this._ruleEdit = { ...e, error: t.needThreshold });
    this._ruleEdit = { ...e, busy: true, error: "" };
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ rules: NotifRule[] }>({
        type: "simplex/rules_save",
        rule: e.rule,
        ...(this._config?.entry_id ? { entry_id: this._config.entry_id } : {}),
      });
      this._rules = res.rules;
      this._ruleEdit = null;
    } catch (err) {
      this._ruleEdit = { ...e, busy: false, error: String((err as Error)?.message ?? err) };
    }
  }

  private async _toggleRule(rule: NotifRule): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ rules: NotifRule[] }>({
        type: "simplex/rules_save",
        rule: { ...rule, enabled: !rule.enabled },
      });
      this._rules = res.rules;
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
    }
  }

  private async _deleteRule(rule: NotifRule): Promise<void> {
    if (!window.confirm(`${this.t.ruleDeleteConfirm}\n${rule.name}`)) return;
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ rules: NotifRule[] }>({
        type: "simplex/rules_delete",
        rule_id: rule.id,
      });
      this._rules = res.rules;
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
    }
  }

  private async _testRule(rule: NotifRule): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ ok: boolean; errors: string[] }>({
        type: "simplex/rules_test",
        targets: rule.targets,
      });
      if (res.ok) this._notify(this.t.ruleTestOk);
      else this._notify(`${this.t.ruleTestFail}: ${res.errors.join(" · ")}`, true);
    } catch (err) {
      this._notify(`${this.t.ruleTestFail}: ${String((err as Error)?.message ?? err)}`, true);
    }
  }

  private _targetName(ref: string): string {
    return this._convs.find((c) => c.chat_ref === ref)?.name ?? ref;
  }

  private _ruleSummary(r: NotifRule): string {
    const t = this.t;
    const what =
      r.source === "state"
        ? r.mode === "below" || r.mode === "above"
          ? `${r.entity_id} ${r.mode === "below" ? "<" : ">"} ${r.threshold}`
          : t.ruleSummaryState.replace("{e}", r.entity_id).replace("{s}", r.to_state || "*")
        : { all: t.srcAll, bell: t.srcBell, notify: t.srcNotify, state: "" }[r.source];
    const filter = r.contains ? ` · « ${r.contains} »` : "";
    return `${what}${filter}`;
  }

  private _renderNotifs(): TemplateResult {
    const t = this.t;
    const rules = this._rules;
    return html`<div class="manage">
      <p class="hint">${t.notifsIntro}</p>
      <div class="manage-actions">
        <button class="act" @click=${() => (this._ruleEdit = { rule: { ...this._newRule("all"), name: t.srcAll }, busy: false, error: "" })}>
          <span class="act-ic">${ICONS.bell}</span><span>${t.notifsAddAll}</span>
        </button>
        <button class="act" @click=${() => (this._ruleEdit = { rule: { ...this._newRule("state"), mode: "below" }, busy: false, error: "" })}>
          <span class="act-ic">${ICONS.plus}</span><span>${t.notifsAlert}</span>
        </button>
        <button class="act" @click=${() => this._newCommand()}>
          <span class="act-ic">${ICONS.reply}</span><span>${t.cmdAdd}</span>
        </button>
      </div>
      ${this._rulesError ? html`<p class="rec-error">${this._rulesError}</p>` : nothing}
      ${rules === null
        ? html`<div class="empty"><span>${t.loading}</span></div>`
        : rules.length === 0
          ? html`<div class="empty"><span>${t.notifsEmpty}</span></div>`
          : rules.map(
              (r) => html`<div class=${classMap({ rule: true, off: !r.enabled })}>
                <div class="rule-main">
                  <div class="rule-name">${r.name}${r.enabled ? nothing : html` <small>(${t.ruleDisabled})</small>`}</div>
                  <div class="rule-sub">${this._ruleSummary(r)}</div>
                  <div class="rule-sub">→ ${r.targets.map((x) => this._targetName(x)).join(", ")}</div>
                </div>
                <label class="switch" title=${r.enabled ? t.ruleDisabled : ""}>
                  <input type="checkbox" .checked=${r.enabled} @change=${() => void this._toggleRule(r)} />
                  <span></span>
                </label>
                <div class="rule-actions">
                  <button class="sheet-btn" @click=${() => void this._testRule(r)}>${t.ruleTest}</button>
                  <button class="sheet-btn" @click=${() => (this._ruleEdit = { rule: { ...r }, busy: false, error: "" })}>${t.ruleEdit}</button>
                  <button class="sheet-btn" @click=${() => void this._deleteRule(r)}>${t.ruleDelete}</button>
                </div>
              </div>`,
            )}
      <div class="section-title">${t.cmdTitle}</div>
      <p class="hint">${t.cmdIntro}</p>
      ${this._cmds === null
        ? nothing
        : this._cmds.length === 0
          ? html`<div class="empty"><span>${t.cmdEmpty}</span></div>`
          : this._cmds.map(
              (cm) => html`<div class=${classMap({ rule: true, off: !cm.enabled })}>
                <div class="rule-main">
                  <div class="rule-name">/${cm.command}${cm.enabled ? nothing : html` <small>(${t.ruleDisabled})</small>`}</div>
                  <div class="rule-sub">${cm.description || cm.service}</div>
                  <div class="rule-sub">${cm.service}${cm.entity_id ? ` · ${cm.entity_id}` : ""} → ${cm.allowed.map((x) => this._targetName(x)).join(", ")}</div>
                </div>
                <label class="switch">
                  <input type="checkbox" .checked=${cm.enabled} @change=${() => void this._saveCommand({ ...cm, enabled: !cm.enabled })} />
                  <span></span>
                </label>
                <div class="rule-actions">
                  <button class="sheet-btn" @click=${() => void this._runCommand(cm)}>${t.cmdRun}</button>
                  <button class="sheet-btn" @click=${() => (this._cmdEdit = { cmd: { ...cm }, q: "", touched: true, advanced: !this._actionsFor(cm.entity_id).some((a) => a.service === cm.service) || !!cm.data, busy: false, error: "" })}>${t.ruleEdit}</button>
                  <button class="sheet-btn" @click=${() => void this._deleteCommand(cm)}>${t.ruleDelete}</button>
                </div>
              </div>`,
            )}
      ${this._renderSummaries()}
      ${this._renderLog()}
    </div>`;
  }

  private _newCommand(): void {
    const contacts = this._convs.filter((x) => x.type === "contact");
    this._cmdEdit = {
      cmd: { command: "", description: "", enabled: true, service: "", entity_id: "", data: "", reply: "", allowed: contacts.length === 1 ? [contacts[0].chat_ref] : [] },
      q: "",
      touched: false,
      advanced: false,
      busy: false,
      error: "",
    };
  }

  private get _fr(): boolean {
    return (this._lang ?? "").startsWith("fr");
  }

  /** Actions offered for an entity, according to its domain. */
  private _actionsFor(entityId: string): CmdAction[] {
    const d = entityId.split(".")[0];
    const fr = this._fr;
    const st = (this.hass?.states as Record<string, { attributes?: Record<string, unknown> }> | undefined)?.[entityId];
    const attrs = st?.attributes ?? {};
    const A = (service: string, f: string, e: string, wf: string, we: string, param?: CmdParam): CmdAction => ({ service, label: fr ? f : e, word: fr ? wf : we, param });
    const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
    const num = (v: unknown, dflt: number): number => (typeof v === "number" && Number.isFinite(v) ? v : dflt);
    const HVAC_FR: Record<string, string> = { off: "Arrêt", heat: "Chauffage", cool: "Climatisation", heat_cool: "Chaud/froid auto", auto: "Auto", dry: "Déshumidification", fan_only: "Ventilation" };
    const opts = (list: string[], map?: Record<string, string>) => list.map((v) => ({ value: v, label: fr && map?.[v] ? map[v] : v }));
    const pct = (key: string, f: string, e: string, def: number): CmdParam => ({ key, kind: "number", label: fr ? f : e, min: 0, max: 100, step: 1, def, unit: "%" });
    const onoff = (dom: string) => [
      A(`${dom}.turn_off`, "Éteindre", "Turn off", "eteindre", "turn_off"),
      A(`${dom}.turn_on`, "Allumer", "Turn on", "allumer", "turn_on"),
      A(`${dom}.toggle`, "Basculer", "Toggle", "basculer", "toggle"),
    ];
    switch (d) {
      case "light":
        return [...onoff(d), A("light.turn_on", "Régler la luminosité", "Set brightness", "luminosite", "brightness", pct("brightness_pct", "Luminosité", "Brightness", 50))];
      case "fan":
        return [...onoff(d), A("fan.set_percentage", "Régler la vitesse", "Set speed", "vitesse", "speed", pct("percentage", "Vitesse", "Speed", 50))];
      case "switch": case "input_boolean": case "humidifier": case "siren":
        return onoff(d);
      case "climate": {
        const modes = strs(attrs.hvac_modes);
        const presets = strs(attrs.preset_modes);
        const out: CmdAction[] = [];
        if (modes.length) out.push(A("climate.set_hvac_mode", "Changer le mode", "Set mode", "mode", "mode", { key: "hvac_mode", kind: "select", label: fr ? "Mode" : "Mode", options: opts(modes, HVAC_FR), def: modes.includes("off") ? "off" : modes[0] }));
        out.push(A("climate.set_temperature", "Régler la température", "Set temperature", "temperature", "temperature", { key: "temperature", kind: "number", label: fr ? "Température" : "Temperature", min: num(attrs.min_temp, 5), max: num(attrs.max_temp, 35), step: num(attrs.target_temp_step, 0.5), def: num(attrs.temperature, 19), unit: "°" }));
        if (presets.length) out.push(A("climate.set_preset_mode", "Changer le préréglage", "Set preset", "preset", "preset", { key: "preset_mode", kind: "select", label: fr ? "Préréglage" : "Preset", options: opts(presets), def: presets[0] }));
        out.push(A("climate.turn_off", "Éteindre", "Turn off", "eteindre", "turn_off"), A("climate.turn_on", "Allumer", "Turn on", "allumer", "turn_on"));
        return out;
      }
      case "select": case "input_select": {
        const o = strs(attrs.options);
        return [A(`${d}.select_option`, "Choisir une option", "Select option", "option", "option", { key: "option", kind: "select", label: fr ? "Option" : "Option", options: opts(o), def: o[0] ?? "" })];
      }
      case "number": case "input_number":
        return [A(`${d}.set_value`, "Régler la valeur", "Set value", "valeur", "value", { key: "value", kind: "number", label: fr ? "Valeur" : "Value", min: num(attrs.min, 0), max: num(attrs.max, 100), step: num(attrs.step, 1), def: num(st && Number((st as { state?: string }).state), 0), unit: String(attrs.unit_of_measurement ?? "") })];
      case "cover":
        return [A("cover.open_cover", "Ouvrir", "Open", "ouvrir", "open"), A("cover.close_cover", "Fermer", "Close", "fermer", "close"), A("cover.set_cover_position", "Régler l'ouverture", "Set position", "position", "position", pct("position", "Ouverture", "Position", 50)), A("cover.stop_cover", "Arrêter", "Stop", "arreter", "stop")];
      case "lock":
        return [A("lock.lock", "Verrouiller", "Lock", "verrouiller", "lock"), A("lock.unlock", "Déverrouiller", "Unlock", "deverrouiller", "unlock")];
      case "script":
        return [A("script.turn_on", "Lancer", "Run", "lancer", "run")];
      case "scene":
        return [A("scene.turn_on", "Activer", "Activate", "activer", "activate")];
      case "automation":
        return [A("automation.trigger", "Déclencher", "Trigger", "declencher", "trigger"), A("automation.turn_off", "Désactiver", "Disable", "desactiver", "disable"), A("automation.turn_on", "Activer", "Enable", "activer", "enable")];
      case "button": case "input_button":
        return [A(`${d}.press`, "Appuyer", "Press", "appuyer", "press")];
      case "media_player":
        return [A("media_player.media_pause", "Pause", "Pause", "pause", "pause"), A("media_player.media_play", "Lecture", "Play", "lecture", "play"), A("media_player.media_stop", "Arrêter", "Stop", "arreter", "stop"), A("media_player.volume_set", "Régler le volume", "Set volume", "volume", "volume", { key: "volume_level", kind: "number", label: fr ? "Volume" : "Volume", min: 0, max: 100, step: 1, def: 30, unit: "%", scale: 0.01 }), A("media_player.turn_off", "Éteindre", "Turn off", "eteindre", "turn_off")];
      case "vacuum":
        return [A("vacuum.start", "Démarrer", "Start", "demarrer", "start"), A("vacuum.return_to_base", "Retour à la base", "Return to base", "retour_base", "return_to_base"), A("vacuum.stop", "Arrêter", "Stop", "arreter", "stop")];
      case "alarm_control_panel":
        return [A("alarm_control_panel.alarm_arm_away", "Armer (absent)", "Arm away", "armer_absent", "arm_away"), A("alarm_control_panel.alarm_arm_home", "Armer (présent)", "Arm home", "armer_present", "arm_home")];
      default:
        return d ? onoff("homeassistant") : [];
    }
  }

  private _slug(text: string): string {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32);
  }

  private _entityName(entityId: string): string {
    const st = (this.hass?.states as Record<string, { attributes?: Record<string, unknown> }> | undefined)?.[entityId];
    return (st?.attributes?.friendly_name as string | undefined) ?? entityId;
  }

  /** Pick an entity: selects the first action and suggests a command name. */
  private _pickEntity(entityId: string): void {
    const e = this._cmdEdit;
    if (!e) return;
    const first = this._actionsFor(entityId)[0];
    const cmd = { ...e.cmd, entity_id: entityId, service: first?.service ?? e.cmd.service, data: "" };
    if (first?.param) cmd.data = this._paramData(first.param, first.param.def);
    if (!e.touched && first) cmd.command = this._commandName(first, entityId, cmd.data);
    this._cmdEdit = { ...e, cmd, q: "" };
  }

  private _pickAction(service: string): void {
    const e = this._cmdEdit;
    if (!e) return;
    const act = this._actionsFor(e.cmd.entity_id).find((a) => a.service === service);
    const cmd = { ...e.cmd, service, data: act?.param ? this._paramData(act.param, act.param.def) : "" };
    if (!e.touched && act) cmd.command = this._commandName(act, e.cmd.entity_id, cmd.data);
    this._cmdEdit = { ...e, cmd };
  }

  /** JSON `data` for one parameter value (numbers are scaled when the service wants 0-1). */
  private _paramData(p: CmdParam, value: string | number): string {
    if (p.kind === "number") {
      const n = Number(value);
      if (!Number.isFinite(n)) return "";
      return JSON.stringify({ [p.key]: p.scale ? Math.round(n * p.scale * 100) / 100 : n });
    }
    return value === "" ? "" : JSON.stringify({ [p.key]: String(value) });
  }

  private _paramValue(p: CmdParam, data: string): string {
    try {
      const v = (JSON.parse(data || "{}") as Record<string, unknown>)[p.key];
      if (v === undefined || v === null) return String(p.def);
      return String(p.scale && typeof v === "number" ? Math.round(v / p.scale) : v);
    } catch {
      return String(p.def);
    }
  }

  private _setParam(value: string): void {
    const e = this._cmdEdit;
    if (!e) return;
    const act = this._actionsFor(e.cmd.entity_id).find((a) => a.service === e.cmd.service);
    if (!act?.param) return;
    const data = this._paramData(act.param, value);
    const cmd = { ...e.cmd, data };
    if (!e.touched) cmd.command = this._commandName(act, e.cmd.entity_id, data);
    this._cmdEdit = { ...e, cmd };
  }

  private _commandName(act: CmdAction, entityId: string, data: string): string {
    const extra = act.param ? this._paramValue(act.param, data) : "";
    return this._slug(`${act.word}_${this._entityName(entityId)}${extra ? `_${extra}` : ""}`);
  }

  private async _loadLog(): Promise<void> {
    try {
      this._log = (await this.hass!.connection.sendMessagePromise<{ log: LogEntry[] }>({ type: "simplex/rules_log" })).log;
    } catch {
      /* the log is only a help */
    }
  }

  private _renderLog(): TemplateResult {
    const t = this.t;
    return html`<div class="section-title">${t.logTitle}</div>
      <p class="hint">${t.logIntro}</p>
      <div class="manage-actions"><button class="act" @click=${() => void this._loadLog()}><span class="act-ic">${ICONS.chevron}</span><span>${t.logRefresh}</span></button></div>
      ${this._log.length === 0
        ? html`<div class="empty"><span>${t.logEmpty}</span></div>`
        : html`<div class="health">
            ${this._log.slice(0, 15).map(
              (l) => html`<div class="health-line">
                <span>${new Date(l.ts * 1000).toLocaleTimeString(this._lang, { hour: "2-digit", minute: "2-digit", second: "2-digit" })} · ${l.label}</span>
                <span class=${classMap({ ok: l.ok === true, bad: l.ok === false })}>${l.rule ? `${l.rule} · ` : ""}${l.outcome === "sent" ? t.logSent : l.outcome === "no rule matches" ? t.logNoRule : l.outcome}</span>
              </div>`,
            )}
          </div>`}`;
  }

  private async _loadSummaries(): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ summaries: Summary[] }>({ type: "simplex/summaries_list" });
      this._sums = res.summaries;
    } catch {
      this._sums ??= [];
    }
  }

  private async _saveSummary(sum: Summary): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ summaries: Summary[] }>({ type: "simplex/summaries_save", summary: sum });
      this._sums = res.summaries;
      this._sumEdit = null;
    } catch (err) {
      const msg = String((err as Error)?.message ?? err);
      if (this._sumEdit) this._sumEdit = { ...this._sumEdit, busy: false, error: msg };
      else this._notify(msg, true);
    }
  }

  private async _deleteSummary(sum: Summary): Promise<void> {
    if (!window.confirm(`${this.t.ruleDeleteConfirm}\n${sum.name}`)) return;
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ summaries: Summary[] }>({ type: "simplex/summaries_delete", summary_id: sum.id });
      this._sums = res.summaries;
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
    }
  }

  private async _runSummary(sum: Summary): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ ok: boolean; outcome: string }>({ type: "simplex/summaries_run", summary_id: sum.id });
      this._notify(res.ok ? this.t.logSent : res.outcome, !res.ok);
      void this._loadLog();
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
    }
  }

  private _newSummary(): void {
    this._sumEdit = { sum: { name: "", enabled: true, time: "08:00", days: [], entities: [], header: "", targets: [] }, q: "", busy: false, error: "" };
  }

  private _daysLabel(days: number[]): string {
    const names = this._fr ? ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return days.length === 0 || days.length === 7 ? this.t.sumEveryDay : days.map((d) => names[d]).join(" ");
  }

  private _renderSummaries(): TemplateResult {
    const t = this.t;
    const sums = this._sums;
    return html`<div class="section-title">${t.sumTitle}</div>
      <p class="hint">${t.sumIntro}</p>
      <div class="manage-actions"><button class="act" @click=${() => this._newSummary()}><span class="act-ic">${ICONS.plus}</span><span>${t.sumAdd}</span></button></div>
      ${sums === null
        ? nothing
        : sums.length === 0
          ? html`<div class="empty"><span>${t.sumEmpty}</span></div>`
          : sums.map(
              (x) => html`<div class=${classMap({ rule: true, off: !x.enabled })}>
                <div class="rule-main">
                  <div class="rule-name">${x.name}${x.enabled ? nothing : html` <small>(${t.ruleDisabled})</small>`}</div>
                  <div class="rule-sub">${x.time} · ${this._daysLabel(x.days)} · ${x.entities.length} ${t.sumEntities}</div>
                  <div class="rule-sub">→ ${x.targets.map((r) => this._targetName(r)).join(", ")}</div>
                </div>
                <label class="switch"><input type="checkbox" .checked=${x.enabled} @change=${() => void this._saveSummary({ ...x, enabled: !x.enabled })} /><span></span></label>
                <div class="rule-actions">
                  <button class="sheet-btn" @click=${() => void this._runSummary(x)}>${t.cmdRun}</button>
                  <button class="sheet-btn" @click=${() => (this._sumEdit = { sum: { ...x }, q: "", busy: false, error: "" })}>${t.ruleEdit}</button>
                  <button class="sheet-btn" @click=${() => void this._deleteSummary(x)}>${t.ruleDelete}</button>
                </div>
              </div>`,
            )}`;
  }

  private _renderSumEdit(): TemplateResult | typeof nothing {
    const e = this._sumEdit;
    if (!e) return nothing;
    const t = this.t;
    const x = e.sum;
    const set = (patch: Partial<Summary>) => (this._sumEdit = { ...e, sum: { ...x, ...patch } });
    const close = () => (this._sumEdit = null);
    const states = (this.hass?.states ?? {}) as Record<string, unknown>;
    const q = e.q.trim().toLowerCase();
    const matches = q
      ? Object.keys(states)
          .filter((id) => !x.entities.includes(id) && (id.toLowerCase().includes(q) || this._entityName(id).toLowerCase().includes(q)))
          .sort((a, b) => this._entityName(a).localeCompare(this._entityName(b)))
          .slice(0, 8)
      : [];
    const dayNames = this._fr ? ["L", "M", "M", "J", "V", "S", "D"] : ["M", "T", "W", "T", "F", "S", "S"];
    const toggleDay = (d: number) => set({ days: x.days.includes(d) ? x.days.filter((v) => v !== d) : [...x.days, d].sort() });
    const toggleTarget = (ref: string) => set({ targets: x.targets.includes(ref) ? x.targets.filter((v) => v !== ref) : [...x.targets, ref] });
    return html`<div class="lightbox" @click=${close}>
      <form class="sheet" @click=${(ev: Event) => ev.stopPropagation()} @submit=${(ev: Event) => { ev.preventDefault(); if (!x.targets.length) return void (this._sumEdit = { ...e, error: t.ruleNeedTarget }); this._sumEdit = { ...e, busy: true, error: "" }; void this._saveSummary(x); }}>
        <h3>${x.id ? t.ruleEdit : t.sumAdd}</h3>
        <label class="lbl">${t.ruleName}
          <input class="field" type="text" .value=${x.name} @input=${(ev: Event) => set({ name: (ev.target as HTMLInputElement).value })} />
        </label>
        <div class="lbl">${t.sumWhen}
          <div class="inline-row">
            <input class="field" type="time" required .value=${x.time} @change=${(ev: Event) => set({ time: (ev.target as HTMLInputElement).value })} />
          </div>
          <div class="inline-row">${dayNames.map((n, d) => html`<button type="button" class=${classMap({ "sheet-btn": true, primary: x.days.includes(d) })} @click=${() => toggleDay(d)}>${n}</button>`)}</div>
          <small>${t.sumDaysHint}</small>
        </div>
        <label class="lbl">${t.sumHeader}
          <input class="field" type="text" placeholder=${t.sumHeaderPh} .value=${x.header} @input=${(ev: Event) => set({ header: (ev.target as HTMLInputElement).value })} />
        </label>
        <div class="lbl">${t.sumEntitiesLbl}
          ${x.entities.map((id) => html`<div class="picked"><span><strong>${this._entityName(id)}</strong><small>${id}</small></span><button type="button" class="sheet-btn" @click=${() => set({ entities: x.entities.filter((v) => v !== id) })}>✕</button></div>`)}
          <input class="field" type="search" autocapitalize="none" placeholder=${t.cmdSearch} .value=${e.q} @input=${(ev: Event) => (this._sumEdit = { ...e, q: (ev.target as HTMLInputElement).value })} />
          <div class="picker">${matches.map((id) => html`<button type="button" class="pick" @click=${() => (this._sumEdit = { ...e, q: "", sum: { ...x, entities: [...x.entities, id] } })}><strong>${this._entityName(id)}</strong><small>${id}</small></button>`)}</div>
        </div>
        <div class="lbl">${t.ruleTargets}
          <div class="targets">${this._convs.map((c) => html`<label class="target"><input type="checkbox" .checked=${x.targets.includes(c.chat_ref)} @change=${() => toggleTarget(c.chat_ref)} /><span>${c.type === "group" ? "👥 " : ""}${c.name}</span></label>`)}</div>
        </div>
        ${e.error ? html`<p class="rec-error">${e.error}</p>` : nothing}
        <div class="sheet-actions">
          <button type="button" class="sheet-btn" @click=${close}>${t.cancel}</button>
          <button type="submit" class="sheet-btn primary" ?disabled=${e.busy}>${e.busy ? "…" : t.save}</button>
        </div>
      </form>
    </div>`;
  }

  private async _loadCommands(): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ commands: ChatCommand[] }>({ type: "simplex/commands_list" });
      this._cmds = res.commands;
    } catch {
      this._cmds ??= [];
    }
  }

  private async _saveCommand(cmd: ChatCommand): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ commands: ChatCommand[] }>({ type: "simplex/commands_save", command: cmd });
      this._cmds = res.commands;
      this._cmdEdit = null;
    } catch (err) {
      const msg = String((err as Error)?.message ?? err);
      if (this._cmdEdit) this._cmdEdit = { ...this._cmdEdit, busy: false, error: msg };
      else this._notify(msg, true);
    }
  }

  private async _submitCommand(): Promise<void> {
    const e = this._cmdEdit;
    if (!e) return;
    if (!e.cmd.service.includes(".")) return void (this._cmdEdit = { ...e, error: this.t.cmdNeedService });
    if (!e.cmd.command.trim()) return void (this._cmdEdit = { ...e, error: this.t.cmdNeedName });
    if (!e.cmd.allowed.length) return void (this._cmdEdit = { ...e, error: this.t.cmdNeedAllowed });
    this._cmdEdit = { ...e, busy: true, error: "" };
    await this._saveCommand(e.cmd);
  }

  private async _deleteCommand(cmd: ChatCommand): Promise<void> {
    if (!window.confirm(`${this.t.ruleDeleteConfirm}\n/${cmd.command}`)) return;
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ commands: ChatCommand[] }>({ type: "simplex/commands_delete", command_id: cmd.id });
      this._cmds = res.commands;
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
    }
  }

  private async _runCommand(cmd: ChatCommand): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ ok: boolean; text: string }>({ type: "simplex/commands_run", command_id: cmd.id });
      this._notify(res.text, !res.ok);
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
    }
  }

  private _renderCmdEdit(): TemplateResult | typeof nothing {
    const e = this._cmdEdit;
    if (!e) return nothing;
    const t = this.t;
    const cmd = e.cmd;
    const set = (patch: Partial<ChatCommand>) => (this._cmdEdit = { ...e, cmd: { ...cmd, ...patch } });
    const close = () => (this._cmdEdit = null);
    const states = this.hass?.states ?? {};
    const q = e.q.trim().toLowerCase();
    const matches = q
      ? Object.keys(states)
          .filter((id) => this._actionsFor(id).length > 0 && (id.toLowerCase().includes(q) || this._entityName(id).toLowerCase().includes(q)))
          .sort((x, y) => this._entityName(x).localeCompare(this._entityName(y)))
          .slice(0, 8)
      : [];
    const actions = this._actionsFor(cmd.entity_id);
    const services = Object.entries((this.hass as unknown as { services?: Record<string, Record<string, unknown>> })?.services ?? {})
      .flatMap(([d, s]) => Object.keys(s).map((n) => `${d}.${n}`))
      .sort();
    const contacts = this._convs.filter((c) => c.type === "contact");
    const toggle = (ref: string) => set({ allowed: cmd.allowed.includes(ref) ? cmd.allowed.filter((x) => x !== ref) : [...cmd.allowed, ref] });
    return html`<div class="lightbox" @click=${close}>
      <form class="sheet" @click=${(ev: Event) => ev.stopPropagation()} @submit=${(ev: Event) => { ev.preventDefault(); void this._submitCommand(); }}>
        <h3>${cmd.id ? t.ruleEdit : t.cmdAdd}</h3>
        <div class="lbl">${t.cmdStep1}
          ${cmd.entity_id
            ? html`<div class="picked">
                <span><strong>${this._entityName(cmd.entity_id)}</strong><small>${cmd.entity_id}</small></span>
                <button type="button" class="sheet-btn" @click=${() => (this._cmdEdit = { ...e, cmd: { ...cmd, entity_id: "" }, q: "" })}>${t.cmdChange}</button>
              </div>`
            : html`<input class="field" type="search" autocapitalize="none" placeholder=${t.cmdSearch} .value=${e.q} @input=${(ev: Event) => (this._cmdEdit = { ...e, q: (ev.target as HTMLInputElement).value })} />
                <div class="picker">
                  ${matches.map((id) => html`<button type="button" class="pick" @click=${() => this._pickEntity(id)}><strong>${this._entityName(id)}</strong><small>${id}</small></button>`)}
                  ${q && !matches.length ? html`<small>${t.cmdNoMatch}</small>` : nothing}
                </div>`}
        </div>
        ${cmd.entity_id && actions.length
          ? html`<label class="lbl">${t.cmdStep2}
              <select class="field" .value=${cmd.service} @change=${(ev: Event) => this._pickAction((ev.target as HTMLSelectElement).value)}>
                ${actions.map((a) => html`<option value=${a.service} ?selected=${cmd.service === a.service}>${a.label}</option>`)}
                ${actions.some((a) => a.service === cmd.service) ? nothing : html`<option value=${cmd.service} selected>${cmd.service}</option>`}
              </select>
            </label>`
          : nothing}
        ${(() => {
          const act = actions.find((a) => a.service === cmd.service);
          const p = act?.param;
          if (!p) return nothing;
          const val = this._paramValue(p, cmd.data);
          return p.kind === "select"
            ? html`<label class="lbl">${p.label}
                <select class="field" .value=${val} @change=${(ev: Event) => this._setParam((ev.target as HTMLSelectElement).value)}>
                  ${(p.options ?? []).map((o) => html`<option value=${o.value} ?selected=${o.value === val}>${o.label}</option>`)}
                </select>
              </label>`
            : html`<label class="lbl">${p.label}${p.unit ? ` (${p.unit})` : ""}
                <input class="field" type="number" min=${p.min ?? 0} max=${p.max ?? 100} step=${p.step ?? 1} .value=${val} @change=${(ev: Event) => this._setParam((ev.target as HTMLInputElement).value)} />
              </label>`;
        })()}
        <label class="lbl">${t.cmdStep3}
          <input class="field" type="text" autocapitalize="none" placeholder="stop_chauffage" .value=${cmd.command} @input=${(ev: Event) => (this._cmdEdit = { ...e, touched: true, cmd: { ...cmd, command: (ev.target as HTMLInputElement).value } })} />
          <small>${t.cmdNameHint.replace("{c}", cmd.command || "…")}</small>
        </label>
        <div class="lbl">${t.cmdAllowed}
          <div class="targets">
            ${contacts.map(
              (c) => html`<label class="target">
                <input type="checkbox" .checked=${cmd.allowed.includes(c.chat_ref)} @change=${() => toggle(c.chat_ref)} />
                <span>${c.name}</span>
              </label>`,
            )}
          </div>
        </div>
        <details class="qr-more" ?open=${e.advanced}>
          <summary>${t.cmdAdvanced}</summary>
          <label class="lbl">${t.cmdDesc}
            <input class="field" type="text" .value=${cmd.description} @input=${(ev: Event) => set({ description: (ev.target as HTMLInputElement).value })} />
          </label>
          <label class="lbl">${t.cmdReply}
            <input class="field" type="text" placeholder="✅ /${cmd.command || "…"}" .value=${cmd.reply} @input=${(ev: Event) => set({ reply: (ev.target as HTMLInputElement).value })} />
          </label>
          <label class="lbl">${t.cmdService}
            <input class="field" type="text" list="sx-services" autocapitalize="none" placeholder="climate.set_hvac_mode" .value=${cmd.service} @input=${(ev: Event) => set({ service: (ev.target as HTMLInputElement).value })} />
            <datalist id="sx-services">${services.map((x) => html`<option value=${x}></option>`)}</datalist>
          </label>
          <label class="lbl">${t.cmdData}
            <input class="field" type="text" autocapitalize="none" placeholder='{"hvac_mode": "off"}' .value=${cmd.data} @input=${(ev: Event) => set({ data: (ev.target as HTMLInputElement).value })} />
          </label>
        </details>
        ${e.error ? html`<p class="rec-error">${e.error}</p>` : nothing}
        <div class="sheet-actions">
          <button type="button" class="sheet-btn" @click=${close}>${t.cancel}</button>
          <button type="submit" class="sheet-btn primary" ?disabled=${e.busy}>${e.busy ? "…" : t.save}</button>
        </div>
      </form>
    </div>`;
  }

  private _renderRuleEdit(): TemplateResult | typeof nothing {
    const e = this._ruleEdit;
    if (!e) return nothing;
    const t = this.t;
    const r = e.rule;
    const set = (patch: Partial<NotifRule>) => (this._ruleEdit = { ...e, rule: { ...r, ...patch } });
    const close = () => (this._ruleEdit = null);
    const entities = Object.keys(this.hass?.states ?? {}).sort().slice(0, 4000);
    const toggleTarget = (ref: string) =>
      set({ targets: r.targets.includes(ref) ? r.targets.filter((x) => x !== ref) : [...r.targets, ref] });
    return html`<div class="lightbox" @click=${close}>
      <form class="sheet" @click=${(ev: Event) => ev.stopPropagation()} @submit=${(ev: Event) => { ev.preventDefault(); void this._saveRule(); }}>
        <h3>${r.id ? t.ruleEdit : t.notifsAdd}</h3>
        <label class="lbl">${t.ruleName}
          <input class="field" type="text" .value=${r.name} @input=${(ev: Event) => set({ name: (ev.target as HTMLInputElement).value })} />
        </label>
        <label class="lbl">${t.ruleSource}
          <select class="field" .value=${r.source} @change=${(ev: Event) => set({ source: (ev.target as HTMLSelectElement).value as NotifRule["source"] })}>
            <option value="all" ?selected=${r.source === "all"}>${t.srcAll}</option>
            <option value="bell" ?selected=${r.source === "bell"}>${t.srcBell}</option>
            <option value="notify" ?selected=${r.source === "notify"}>${t.srcNotify}</option>
            <option value="state" ?selected=${r.source === "state"}>${t.srcState}</option>
          </select>
        </label>
        ${r.source === "state"
          ? html`<label class="lbl">${t.modeLabel}
                <select class="field" .value=${r.mode} @change=${(ev: Event) => set({ mode: (ev.target as HTMLSelectElement).value as NotifRule["mode"], message: r.message })}>
                  <option value="change" ?selected=${r.mode === "change"}>${t.modeChange}</option>
                  <option value="below" ?selected=${r.mode === "below"}>${t.modeBelow}</option>
                  <option value="above" ?selected=${r.mode === "above"}>${t.modeAbove}</option>
                </select>
              </label>
              <label class="lbl">${t.ruleEntity}
                <input class="field" type="text" list="sx-entities" autocapitalize="none" placeholder=${t.ruleEntityPlaceholder} .value=${r.entity_id} @input=${(ev: Event) => set({ entity_id: (ev.target as HTMLInputElement).value })} />
                <datalist id="sx-entities">${entities.map((x) => html`<option value=${x}></option>`)}</datalist>
              </label>
              ${r.mode === "change"
                ? html`<label class="lbl">${t.ruleToState}
                    <input class="field" type="text" autocapitalize="none" placeholder=${t.ruleToStatePlaceholder} .value=${r.to_state} @input=${(ev: Event) => set({ to_state: (ev.target as HTMLInputElement).value })} />
                  </label>`
                : html`<label class="lbl">${t.threshold}
                    <input class="field" type="text" inputmode="decimal" placeholder="-6" .value=${String(r.threshold ?? "")} @input=${(ev: Event) => set({ threshold: (ev.target as HTMLInputElement).value })} />
                  </label>`}
              <label class="lbl">${t.ruleMessage}
                <input class="field" type="text" placeholder=${r.mode === "below" ? t.alertTemplateBelow : r.mode === "above" ? t.alertTemplateAbove : "🏠 {name}: {state}"} .value=${r.message} @input=${(ev: Event) => set({ message: (ev.target as HTMLInputElement).value })} />
                <small>${t.ruleMessageHint} {threshold}</small>
              </label>`
          : nothing}
        <label class="lbl">${t.ruleContains}
          <input class="field" type="text" .value=${r.contains} @input=${(ev: Event) => set({ contains: (ev.target as HTMLInputElement).value })} />
        </label>
        <div class="lbl">${t.ruleTargets}
          <div class="targets">
            ${this._convs.map(
              (c) => html`<label class="target">
                <input type="checkbox" .checked=${r.targets.includes(c.chat_ref)} @change=${() => toggleTarget(c.chat_ref)} />
                <span>${c.type === "group" ? "👥 " : ""}${c.name}</span>
              </label>`,
            )}
          </div>
        </div>
        <details class="qr-more" ?open=${!!(r.quiet_start || r.cooldown || r.urgent)}>
          <summary>${t.ruleTiming}</summary>
          <div class="lbl">${t.quietHours}
            <div class="inline-row">
              <input class="field" type="time" .value=${r.quiet_start ?? ""} @change=${(ev: Event) => set({ quiet_start: (ev.target as HTMLInputElement).value })} />
              <span>→</span>
              <input class="field" type="time" .value=${r.quiet_end ?? ""} @change=${(ev: Event) => set({ quiet_end: (ev.target as HTMLInputElement).value })} />
            </div>
            <small>${t.quietHint}</small>
          </div>
          ${r.quiet_start && r.quiet_end
            ? html`<label class="lbl">${t.quietMode}
                  <select class="field" .value=${r.quiet_mode ?? "hold"} @change=${(ev: Event) => set({ quiet_mode: (ev.target as HTMLSelectElement).value as NotifRule["quiet_mode"] })}>
                    <option value="hold" ?selected=${(r.quiet_mode ?? "hold") === "hold"}>${t.quietHold}</option>
                    <option value="drop" ?selected=${r.quiet_mode === "drop"}>${t.quietDrop}</option>
                  </select>
                </label>
                <label class="target"><input type="checkbox" .checked=${!!r.urgent} @change=${() => set({ urgent: !r.urgent })} /><span>${t.urgentRule}</span></label>`
            : nothing}
          <label class="lbl">${t.cooldownLabel}
            <input class="field" type="number" min="0" max="1440" step="1" .value=${String(r.cooldown ?? 0)} @change=${(ev: Event) => set({ cooldown: Number((ev.target as HTMLInputElement).value) || 0 })} />
            <small>${t.cooldownHint}</small>
          </label>
        </details>
        ${e.error ? html`<p class="rec-error">${e.error}</p>` : nothing}
        <div class="sheet-actions">
          <button type="button" class="sheet-btn" @click=${close}>${t.cancel}</button>
          <button type="submit" class="sheet-btn primary" ?disabled=${e.busy}>${e.busy ? "…" : t.save}</button>
        </div>
      </form>
    </div>`;
  }

  private _openManage(): void {
    this._tab = "manage";
    void this._loadConversations();
    if (this._isAdmin) void this._loadHealth();
  }

  private async _setPref(conv: Conversation, patch: { pinned?: boolean; muted?: boolean; archived?: boolean; replies?: string[] }): Promise<void> {
    this._threadMenu = false;
    Object.assign(conv, patch); // optimistic
    this.requestUpdate();
    try {
      await this.hass!.connection.sendMessagePromise({ type: "simplex/prefs_set", chat_ref: conv.chat_ref, ...patch });
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
      void this._loadConversations();
    }
  }

  private async _saveReplies(): Promise<void> {
    const q = this._qrEdit;
    const conv = q ? this._conv(q.alias) : undefined;
    if (!q || !conv) return;
    this._qrEdit = { ...q, busy: true };
    const replies = q.text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 12);
    await this._setPref(conv, { replies });
    this._qrEdit = null;
  }

  private async _quickSend(alias: string, text: string): Promise<void> {
    if (!this._api) return;
    const pending = this._addPending(alias, { text, mentions: [] });
    await this._deliver(alias, pending, text, []);
  }

  private async _loadHealth(): Promise<void> {
    this._health = { ...(this._health ?? {}), loading: true };
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ version: string; entries: HealthEntry[] }>({
        type: "simplex/health",
        ...(this._config?.entry_id ? { entry_id: this._config.entry_id } : {}),
      });
      this._health = { loading: false, version: res.version, entry: res.entries[0] };
    } catch (err) {
      this._health = { loading: false, error: String((err as Error)?.message ?? err) };
    }
  }

  private async _cleanNow(): Promise<void> {
    const h = this._health;
    if (!h?.entry) return;
    if (h.entry.retention_days <= 0 && h.entry.max_storage_mb <= 0) {
      this._notify(this.t.cleanDisabled, true);
      return;
    }
    this._health = { ...h, cleaning: true };
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ lines: string[] }>({
        type: "simplex/cleanup",
        ...(this._config?.entry_id ? { entry_id: this._config.entry_id } : {}),
      });
      this._notify(res.lines.length ? `${this.t.cleanDone}: ${res.lines.join(" · ")}` : this.t.cleanNothing);
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
    }
    await this._loadHealth();
  }

  private _renderHealth(): TemplateResult | typeof nothing {
    const t = this.t;
    const h = this._health;
    if (!this._isAdmin || !h) return nothing;
    const e = h.entry;
    const size = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} ${this._lang === "fr" ? "Mo" : "MB"}` : `${Math.round(b / 1024)} ${this._lang === "fr" ? "Ko" : "KB"}`);
    const folder = (f: HealthFolder) =>
      !f.exists ? t.healthMissing : `${t.healthFiles.replace("{n}", String(f.files)).replace("{s}", size(f.bytes))}${f.writable ? "" : ` · ${t.healthReadonly}`}`;
    const line = (label: string, value: string, ok?: boolean) =>
      html`<div class="health-line"><span>${label}</span><span class=${classMap({ ok: ok === true, bad: ok === false })}>${value}</span></div>`;
    return html`<div class="section-title">${t.healthTitle}</div>
      <div class="health">
        ${h.error
          ? html`<p class="rec-error">${h.error}</p>`
          : !e
            ? html`<div class="empty"><span>${t.loading}</span></div>`
            : html`
                ${line(t.healthBridge, e.connected ? t.healthConnected : t.healthDisconnected, e.connected)}
                ${h.version ? line(t.healthVersion, `v${h.version}`) : nothing}
                ${line(t.healthCounts, `${e.contacts} / ${e.groups}`)}
                ${line(t.healthUnread, String(e.unread))}
                ${line(t.healthReceived, folder(e.inbox))}
                ${line(t.healthSent, folder(e.outbox))}
                ${line(
                  t.healthRetention,
                  e.retention_days > 0 || e.max_storage_mb > 0
                    ? t.healthRetentionValue.replace("{d}", String(e.retention_days)).replace("{m}", String(e.max_storage_mb))
                    : t.healthRetentionOff,
                )}
                ${line(t.healthRecorder, e.recorder_running ? t.healthRecorderOn.replace("{p}", String(e.recorder_port)) : t.healthRecorderOff, e.recorder_running ? true : undefined)}
                ${e.last_error ? line(t.healthLastError, e.last_error, false) : nothing}
                <div class="manage-actions">
                  <button class="act" ?disabled=${h.cleaning} @click=${() => void this._cleanNow()}><span class="act-ic">${ICONS.trash}</span><span>${h.cleaning ? "…" : t.cleanNow}</span></button>
                </div>`}
      </div>`;
  }

  private _openContact(c: Conversation): void {
    this._contactSheet = c;
    this._cstate = { groups: null, busy: false, name: c.name, confirm: false, error: "" };
    if (this._isAdmin) {
      void this._loadRules();
      void this._loadCommands();
      void this._loadContactGroups(c);
    }
  }

  private async _loadContactGroups(c: Conversation): Promise<void> {
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ groups: { group_id: number; name: string; member_id: number | null }[] }>({ type: "simplex/contact_groups", contact_ref: c.chat_ref });
      if (this._contactSheet === c) this._cstate = { ...this._cstate, groups: res.groups };
    } catch (err) {
      if (this._contactSheet === c) this._cstate = { ...this._cstate, groups: [], error: String((err as Error)?.message ?? err) };
    }
  }

  private async _contactAction(c: Conversation, action: "group_add" | "group_remove" | "delete", groupId?: number): Promise<void> {
    this._cstate = { ...this._cstate, busy: true, error: "" };
    try {
      const res = await this.hass!.connection.sendMessagePromise<{ groups?: { group_id: number; name: string; member_id: number | null }[]; deleted?: boolean }>({ type: "simplex/contact_manage", action, contact_ref: c.chat_ref, ...(groupId ? { group_id: groupId } : {}) });
      if (res.deleted) {
        this._contactSheet = null;
        void this._loadConversations();
        return;
      }
      this._cstate = { ...this._cstate, busy: false, groups: res.groups ?? this._cstate.groups };
    } catch (err) {
      this._cstate = { ...this._cstate, busy: false, confirm: false, error: String((err as Error)?.message ?? err) };
    }
  }

  private async _renameContact(c: Conversation): Promise<void> {
    const name = this._cstate.name.trim();
    if (name === c.name) return;
    const fallback = c.original_name ?? c.name;
    const patch = { display_name: name === fallback ? "" : name };
    Object.assign(c, { name: name || fallback, display_name: patch.display_name });
    await this._setPref(c, patch as never);
    this._cstate = { ...this._cstate, name: c.name };
  }

  private _renderContactSheet(): TemplateResult | typeof nothing {
    const c = this._contactSheet;
    if (!c) return nothing;
    const t = this.t;
    const close = () => (this._contactSheet = null);
    const rules = (this._rules ?? []).filter((r) => r.targets.includes(c.chat_ref));
    const cmds = (this._cmds ?? []).filter((x) => x.allowed.includes(c.chat_ref));
    const act = (patch: { pinned?: boolean; muted?: boolean; archived?: boolean }) => void this._setPref(c, patch);
    return html`<div class="lightbox" @click=${close}>
      <div class="sheet" @click=${(e: Event) => e.stopPropagation()}>
        <div class="contact-head">
          ${this._avatar(c.name, false)}
          <div><h3>${c.name}</h3><small>@${c.alias} · ${c.connected === false ? t.disconnected : t.contactOk}</small></div>
        </div>
        <div class="sheet-list">
          <button class="sheet-btn primary" @click=${() => { this._contactSheet = null; this._tab = "chats"; this._open(c.alias); }}>${ICONS.chat} ${t.openChat}</button>
          <button class="sheet-btn" @click=${() => act({ pinned: !c.pinned })}>${ICONS.pin} ${c.pinned ? t.unpin : t.pin}</button>
          <button class="sheet-btn" @click=${() => act({ muted: !c.muted })}>${ICONS.bellOff} ${c.muted ? t.unmute : t.mute}</button>
          <button class="sheet-btn" @click=${() => act({ archived: !c.archived })}>${ICONS.archive} ${c.archived ? t.unarchive : t.archive}</button>
          <button class="sheet-btn" @click=${() => { this._contactSheet = null; this._qrEdit = { alias: c.alias, text: (c.replies ?? []).join("\n"), busy: false }; }}>${ICONS.reply} ${t.quickReplies}</button>
        </div>
        ${this._isAdmin
          ? html`<label class="lbl">${t.contactRename}
                <div class="inline-row">
                  <input class="field" type="text" maxlength="40" .value=${this._cstate.name} @input=${(ev: Event) => (this._cstate = { ...this._cstate, name: (ev.target as HTMLInputElement).value })} />
                  <button class="sheet-btn" ?disabled=${!this._cstate.name.trim() || this._cstate.name.trim() === c.name} @click=${() => void this._renameContact(c)}>${t.save}</button>
                </div>
                <small>${t.contactRenameHint}</small>
              </label>
              <div class="lbl">${t.contactGroups}
                ${this._cstate.groups === null
                  ? html`<span class="spinner"></span>`
                  : this._cstate.groups.length
                    ? this._cstate.groups.map(
                        (g) => html`<div class="inline-row">
                          <span class="grow">${g.member_id ? "✓ " : ""}${g.name}</span>
                          <button class="sheet-btn" ?disabled=${this._cstate.busy} @click=${() => void this._contactAction(c, g.member_id ? "group_remove" : "group_add", g.group_id)}>${g.member_id ? t.contactRemoveGroup : t.contactAddGroup}</button>
                        </div>`,
                      )
                    : html`<div class="rule-sub">${t.contactNoGroups}</div>`}
              </div>
              ${this._cstate.error ? html`<p class="rec-error">${this._cstate.error}</p>` : nothing}
              <div class="lbl">${t.contactNotifs}
                ${rules.length ? rules.map((r) => html`<div class="rule-sub">• ${r.name}${r.enabled ? "" : ` (${t.ruleDisabled})`}</div>`) : html`<div class="rule-sub">${t.contactNone}</div>`}
              </div>
              <div class="lbl">${t.contactCmds}
                ${cmds.length ? cmds.map((x) => html`<div class="rule-sub">• /${x.command}${x.enabled ? "" : ` (${t.ruleDisabled})`}</div>`) : html`<div class="rule-sub">${t.contactNone}</div>`}
              </div>
              <button class="sheet-btn" @click=${() => { this._contactSheet = null; this._openNotifs(); }}>${t.contactEdit}</button>
              ${this._cstate.confirm
                ? html`<div class="lbl"><p class="rec-error">${t.contactDeleteConfirm.replace("{n}", c.name)}</p>
                    <div class="inline-row">
                      <button class="sheet-btn" @click=${() => (this._cstate = { ...this._cstate, confirm: false })}>${t.cancel}</button>
                      <button class="sheet-btn danger" ?disabled=${this._cstate.busy} @click=${() => void this._contactAction(c, "delete")}>${t.contactDelete}</button>
                    </div></div>`
                : html`<button class="sheet-btn danger" @click=${() => (this._cstate = { ...this._cstate, confirm: true })}>${t.contactDelete}</button>`}`
          : nothing}
        <div class="sheet-actions"><button class="sheet-btn" @click=${close}>${t.close}</button></div>
      </div>
    </div>`;
  }

  private _renderRowMenu(): TemplateResult | typeof nothing {
    const c = this._rowMenu;
    if (!c) return nothing;
    const t = this.t;
    const close = () => (this._rowMenu = null);
    const act = (patch: { pinned?: boolean; muted?: boolean; archived?: boolean }) => {
      this._rowMenu = null;
      void this._setPref(c, patch);
    };
    return html`<div class="lightbox" @click=${close}>
      <div class="sheet" role="menu" @click=${(e: Event) => e.stopPropagation()}>
        <h3>${c.name}</h3>
        <div class="sheet-list">
          <button role="menuitem" class="sheet-btn" @click=${() => act({ pinned: !c.pinned })}>${ICONS.pin} ${c.pinned ? t.unpin : t.pin}</button>
          <button role="menuitem" class="sheet-btn" @click=${() => act({ muted: !c.muted })}>${ICONS.bellOff} ${c.muted ? t.unmute : t.mute}</button>
          <button role="menuitem" class="sheet-btn" @click=${() => act({ archived: !c.archived })}>${ICONS.archive} ${c.archived ? t.unarchive : t.archive}</button>
          <button role="menuitem" class="sheet-btn" @click=${() => { this._rowMenu = null; this._open(c.alias); this._qrEdit = { alias: c.alias, text: (c.replies ?? []).join("\n"), busy: false }; }}>${ICONS.reply} ${t.quickReplies}</button>
        </div>
        <div class="sheet-actions"><button class="sheet-btn" @click=${close}>${t.cancel}</button></div>
      </div>
    </div>`;
  }

  private _renderQrEdit(): TemplateResult | typeof nothing {
    const q = this._qrEdit;
    if (!q) return nothing;
    const t = this.t;
    const close = () => (this._qrEdit = null);
    return html`<div class="lightbox" @click=${close}>
      <form class="sheet" @click=${(e: Event) => e.stopPropagation()} @submit=${(e: Event) => { e.preventDefault(); void this._saveReplies(); }}>
        <h3>${t.quickReplies}</h3>
        <p>${t.quickRepliesHint}</p>
        <textarea class="field" rows="6" placeholder=${t.quickRepliesPlaceholder} .value=${q.text} @input=${(e: Event) => (this._qrEdit = { ...q, text: (e.target as HTMLTextAreaElement).value })}></textarea>
        <div class="sheet-actions">
          <button type="button" class="sheet-btn" @click=${close}>${t.cancel}</button>
          <button type="submit" class="sheet-btn primary" ?disabled=${q.busy}>${q.busy ? "…" : t.save}</button>
        </div>
      </form>
    </div>`;
  }

  private async _service<T = unknown>(service: string, data: Record<string, unknown>, response = false): Promise<T> {
    const payload: Record<string, unknown> = { ...data };
    if (this._config?.entry_id && !("entry_id" in payload)) payload.entry_id = this._config.entry_id;
    const msg: Record<string, unknown> = { type: "call_service", domain: "simplex", service, service_data: payload };
    if (response) msg.return_response = true;
    const res = await this.hass!.connection.sendMessagePromise<{ response?: T }>(msg);
    return (response ? res.response : undefined) as T;
  }

  private async _toggleGroup(alias: string): Promise<void> {
    if (this._groupOpen === alias) {
      this._groupOpen = null;
      return;
    }
    this._groupOpen = alias;
    await this._loadGroupMembers(alias);
  }

  private async _loadGroupMembers(alias: string): Promise<void> {
    this._groupMembers = { ...this._groupMembers, [alias]: { loading: true } };
    try {
      const res = await this._service<{ members: GroupMember[] }>("list_group_members", { alias }, true);
      const list = (res?.members ?? []).filter((m) => !["left", "removed"].includes(String(m.memberStatus)));
      this._groupMembers = { ...this._groupMembers, [alias]: { loading: false, list } };
    } catch (err) {
      this._groupMembers = { ...this._groupMembers, [alias]: { loading: false, error: String((err as Error)?.message ?? err) } };
    }
  }

  private async _run(action: () => Promise<unknown>, okText?: string, reloadGroup?: string): Promise<boolean> {
    try {
      await action();
      if (okText) this._notify(okText);
      await this._loadConversations();
      if (reloadGroup) await this._loadGroupMembers(reloadGroup);
      return true;
    } catch (err) {
      this._notify(String((err as Error)?.message ?? err), true);
      return false;
    }
  }

  private _memberName(m: GroupMember): string {
    return m.memberProfile?.displayName || m.localDisplayName || `#${m.groupMemberId}`;
  }

  private async _setRole(alias: string, m: GroupMember, role: string): Promise<void> {
    await this._run(() => this._service("set_group_member_role", { alias, member: m.groupMemberId, role }), this.t.roleChanged, alias);
  }

  private async _removeMember(alias: string, m: GroupMember): Promise<void> {
    if (!window.confirm(this.t.confirmRemove.replace("{name}", this._memberName(m)))) return;
    await this._run(() => this._service("remove_group_member", { alias, member: m.groupMemberId }), this.t.memberRemoved, alias);
  }

  private async _leaveGroup(alias: string, name: string): Promise<void> {
    if (!window.confirm(this.t.confirmLeave.replace("{name}", name))) return;
    if (await this._run(() => this._service("leave_group", { alias }), this.t.groupLeft)) this._groupOpen = null;
  }

  private _openDialog(kind: "join" | "newgroup" | "rename" | "addmember", alias?: string, value = ""): void {
    this._dialog = { kind, alias, value, role: "member", busy: false, error: "" };
  }

  private async _submitDialog(): Promise<void> {
    const d = this._dialog;
    if (!d || d.busy) return;
    const value = d.value.trim();
    if (!value) {
      this._dialog = { ...d, error: this.t.required };
      return;
    }
    if ((d.kind === "newgroup" || d.kind === "rename") && /\s/.test(value)) {
      this._dialog = { ...d, error: this.t.oneWord };
      return;
    }
    this._dialog = { ...d, busy: true, error: "" };
    const t = this.t;
    let ok = false;
    if (d.kind === "newgroup") ok = await this._run(() => this._service("create_group", { name: value }), t.groupCreated);
    else if (d.kind === "join") ok = await this._run(() => this._service("accept_invite", { invite_link: value }), t.linkSent);
    else if (d.kind === "rename" && d.alias) ok = await this._run(() => this._service("rename_group", { alias: d.alias, name: value }), t.groupRenamed);
    else if (d.kind === "addmember" && d.alias)
      ok = await this._run(() => this._service("add_group_member", { alias: d.alias, contact_alias: value, role: d.role }), t.memberAdded, d.alias);
    if (ok) this._dialog = null;
    else if (this._dialog) this._dialog = { ...this._dialog, busy: false };
  }

  private _renderDialog(): TemplateResult | typeof nothing {
    const d = this._dialog;
    if (!d) return nothing;
    const t = this.t;
    const close = () => (this._dialog = null);
    const set = (patch: Partial<NonNullable<typeof d>>) => (this._dialog = { ...d, ...patch });
    const title = { join: t.dlgJoin, newgroup: t.dlgNewGroup, rename: t.dlgRename, addmember: t.dlgAddMember }[d.kind];
    const contacts = this._convs.filter((c) => c.type === "contact");
    return html`<div class="lightbox" @click=${close}>
      <form class="sheet" @click=${(e: Event) => e.stopPropagation()} @submit=${(e: Event) => { e.preventDefault(); void this._submitDialog(); }}>
        <h3>${title}</h3>
        ${d.kind === "join" ? html`<p>${t.dlgJoinHint}</p>` : nothing}
        ${d.kind === "addmember"
          ? html`<select class="field" .value=${d.value} @change=${(e: Event) => set({ value: (e.target as HTMLSelectElement).value })}>
                <option value="">${t.pickContact}</option>
                ${contacts.map((c) => html`<option value=${c.alias} ?selected=${d.value === c.alias}>${c.name}</option>`)}
              </select>
              <select class="field" .value=${d.role} @change=${(e: Event) => set({ role: (e.target as HTMLSelectElement).value })}>
                ${["member", "moderator", "admin", "observer"].map((r) => html`<option value=${r} ?selected=${d.role === r}>${t.roles[r] ?? r}</option>`)}
              </select>`
          : d.kind === "join"
            ? html`<textarea class="field" rows="3" placeholder="https://simplex.chat/…" .value=${d.value} @input=${(e: Event) => set({ value: (e.target as HTMLTextAreaElement).value })}></textarea>`
            : html`<input class="field" type="text" autocapitalize="none" placeholder=${d.kind === "rename" ? t.newName : t.groupName} .value=${d.value} @input=${(e: Event) => set({ value: (e.target as HTMLInputElement).value })} />`}
        ${d.error ? html`<p class="rec-error">${d.error}</p>` : nothing}
        <div class="sheet-actions">
          <button type="button" class="sheet-btn" @click=${close}>${t.cancel}</button>
          <button type="submit" class="sheet-btn primary" ?disabled=${d.busy}>${d.busy ? "…" : t.confirm}</button>
        </div>
      </form>
    </div>`;
  }

  private _renderManage(): TemplateResult {
    const t = this.t;
    const admin = this._isAdmin;
    const contacts = this._convs.filter((c) => c.type === "contact");
    const groups = this._convs.filter((c) => c.type === "group");
    const act = (icon: TemplateResult, label: string, fn: () => void) =>
      html`<button class="act" @click=${fn}><span class="act-ic">${icon}</span><span>${label}</span></button>`;
    return html`<div class="manage">
      ${admin
        ? html`<div class="manage-actions">
            ${act(ICONS.invite, t.actInvite, () => this._openInvite())}
            ${act(ICONS.link, t.actJoin, () => this._openDialog("join"))}
            ${act(ICONS.groupAdd, t.actNewGroup, () => this._openDialog("newgroup"))}
          </div>`
        : nothing}
      <div class="section-title">${t.contacts} · ${contacts.length}</div>
      ${contacts.length
        ? contacts.map(
            (c) => html`<button class="row" @click=${() => this._openContact(c)}>
              ${this._avatar(c.name, false)}
              <div class="row-main">
                <div class="row-top"><span class="row-name">${c.name}</span></div>
                <div class="row-preview">@${c.alias} · ${c.connected === false ? t.disconnected : t.contactOk}</div>
              </div>
              <div class="row-end">${(c.unread_count ?? 0) > 0 ? html`<span class="badge">${c.unread_count}</span>` : nothing}</div>
            </button>`,
          )
        : html`<div class="empty"><span>${t.noContacts}</span></div>`}
      <div class="section-title">${t.groups} · ${groups.length}</div>
      ${groups.length
        ? groups.map((g) => this._renderGroupCard(g, admin))
        : html`<div class="empty"><span>${t.noGroups}</span></div>`}
      ${this._renderHealth()}
    </div>`;
  }

  private _renderGroupCard(g: Conversation, admin: boolean): TemplateResult {
    const t = this.t;
    const open = this._groupOpen === g.alias;
    const st = this._groupMembers[g.alias];
    return html`<div class=${classMap({ "group-card": true, open })}>
      <button class="row" aria-expanded=${open} @click=${() => void this._toggleGroup(g.alias)}>
        ${this._avatar(g.name, true)}
        <div class="row-main">
          <div class="row-top"><span class="row-name">${g.name}</span></div>
          <div class="row-preview">#${g.alias}${st?.list ? ` · ${t.membersCount.replace("{n}", String(st.list.length))}` : ""}</div>
        </div>
        <div class="row-end"><span class=${classMap({ chev: true, open })}>${ICONS.chevron}</span></div>
      </button>
      ${open
        ? html`<div class="group-body">
            <div class="group-actions">
              <button class="chip" @click=${() => this._open(g.alias)}>${t.openChat}</button>
              ${admin
                ? html`<button class="chip" @click=${() => this._openDialog("addmember", g.alias)}>${t.addMember}</button>
                    <button class="chip" @click=${() => this._openDialog("rename", g.alias, g.name)}>${t.rename}</button>
                    <button class="chip danger" @click=${() => void this._leaveGroup(g.alias, g.name)}>${t.leave}</button>`
                : nothing}
            </div>
            ${st?.loading
              ? html`<div class="qr-box" style="min-height:60px"><span class="spinner"></span></div>`
              : st?.error
                ? html`<p class="rec-error">${st.error}</p>`
                : (st?.list ?? []).map((m) => {
                    const me = m.memberCategory === "user";
                    const role = String(m.memberRole ?? "member");
                    return html`<div class="member">
                      ${this._avatar(this._memberName(m), false, true)}
                      <span class="member-name">${this._memberName(m)}${me ? html` <em>(${t.youMember})</em>` : nothing}</span>
                      ${admin && !me && role !== "owner"
                        ? html`<select class="role-select" aria-label=${t.role} .value=${role} @change=${(e: Event) => void this._setRole(g.alias, m, (e.target as HTMLSelectElement).value)}>
                              ${["observer", "member", "moderator", "admin"].map((r) => html`<option value=${r} ?selected=${role === r}>${t.roles[r] ?? r}</option>`)}
                            </select>
                            <button class="icon-btn" aria-label=${t.removeMember} title=${t.removeMember} @click=${() => void this._removeMember(g.alias, m)}>${ICONS.close}</button>`
                        : html`<span class="role-chip">${t.roles[role] ?? role}</span>`}
                    </div>`;
                  })}
          </div>`
        : nothing}
    </div>`;
  }

  private async _startRecording(): Promise<void> {
    if (!this._active) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      if (location.protocol === "http:") {
        // Browsers only open a microphone in a secure context (HTTPS).
        this._voiceHelp = true;
        void this._openRecorder();
      } else {
        this._notify(this.t.micUnsupported, true);
      }
      return;
    }
    if (!window.MediaRecorder) {
      this._notify(this.t.micUnsupported, true);
      return;
    }
    try {
      this._recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = (err as DOMException)?.name;
      const text =
        name === "NotFoundError" ? this.t.micUnsupported : name === "NotReadableError" ? this.t.micBusy : this.t.micDenied;
      this._notify(text, true);
      return;
    }
    const { mime, ext } = this._pickMime();
    this._recMime = ext;
    this._recChunks = [];
    this._recCancelled = false;
    const rec = new MediaRecorder(this._recStream, mime ? { mimeType: mime } : undefined);
    this._recorder = rec;
    rec.ondataavailable = (ev) => ev.data.size > 0 && this._recChunks.push(ev.data);
    const alias = this._active;
    rec.onstop = () => void this._finishRecording(alias, rec.mimeType || mime || "audio/webm");
    rec.start();
    const start = Date.now();
    this._rec = { start, elapsed: 0 };
    this._recTimer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      this._rec = { start, elapsed };
      if (elapsed >= MAX_RECORD_SECONDS) this._stopRecording();
    }, 250);
  }

  private _stopRecording(): void {
    if (this._recorder?.state === "recording") this._recorder.stop();
  }

  private _cancelRecording(silent: boolean): void {
    this._recCancelled = true;
    if (this._recorder?.state === "recording") this._recorder.stop();
    else this._releaseMic();
    if (!silent) this.requestUpdate();
  }

  private _releaseMic(): void {
    window.clearInterval(this._recTimer);
    this._recStream?.getTracks().forEach((t) => t.stop());
    this._recStream = undefined;
    this._recorder = undefined;
    this._rec = null;
  }

  private async _finishRecording(alias: string | null, mime: string): Promise<void> {
    const seconds = this._rec ? Math.max(1, Math.round((Date.now() - this._rec.start) / 1000)) : 1;
    const cancelled = this._recCancelled;
    const chunks = this._recChunks;
    this._recChunks = [];
    this._releaseMic();
    if (cancelled || !alias || !chunks.length) return;
    const blob = new Blob(chunks, { type: mime.split(";")[0] });
    if (this._active !== alias) this._active = alias;
    await this._uploadFile(blob, `voice${this._recMime}`, "audio", seconds);
  }

  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------

  private _notify(text: string, error = false): void {
    this._toast = { text, error };
    window.clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => (this._toast = null), error ? 5000 : 2200);
  }

  private async _copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this._notify(this.t.copied);
    } catch {
      this._notify(text, false);
    }
    this._selected = null;
  }

  private _bridgeDown(): boolean {
    const id = this._config?.connection_entity ?? DEFAULT_CONNECTION;
    return this.hass?.states?.[id]?.state === "off";
  }

  private _filtered(): Conversation[] {
    const q = this._query.trim().toLowerCase();
    let list = [...this._convs];
    list = this._filter === "archived" ? list.filter((c) => c.archived) : list.filter((c) => !c.archived);
    if (this._filter === "unread") list = list.filter((c) => (c.unread_count ?? 0) > 0 && !c.muted);
    if (this._filter === "groups") list = list.filter((c) => c.type === "group");
    if (q) list = list.filter((c) => c.name.toLowerCase().includes(q));
    return list.sort(
      (a, b) =>
        Number(!!b.pinned) - Number(!!a.pinned) ||
        epoch(b.last_message?.timestamp) - epoch(a.last_message?.timestamp) ||
        a.name.localeCompare(b.name),
    );
  }

  // ------------------------------------------------------------------
  // Rendering — list
  // ------------------------------------------------------------------

  private _avatar(name: string, group: boolean, small = false): TemplateResult {
    const h = hue(name);
    return html`<div
      class=${classMap({ avatar: true, sm: small })}
      style=${styleMap({ background: `hsl(${h} 42% 40%)` })}
      aria-hidden="true"
    >
      ${initials(name)}${group && !small ? html`<span class="gbadge">${ICONS.group}</span>` : nothing}
    </div>`;
  }

  private _renderRow(c: Conversation): TemplateResult {
    const t = this.t;
    const last = c.last_message;
    const unread = c.unread_count ?? 0;
    const mine = last?.direction === "outgoing";
    const who = c.type === "group" && last?.sender && !mine ? `${last.sender}: ` : mine ? `${t.you}: ` : "";
    return html`<button
      class=${classMap({ row: true, unread: unread > 0 && !c.muted })}
      aria-current=${this._active === c.alias ? "true" : "false"}
      @click=${() => {
        if (this._pressed) return void (this._pressed = false);
        this._open(c.alias);
      }}
      @contextmenu=${(e: Event) => {
        e.preventDefault();
        this._rowMenu = c;
      }}
      @touchstart=${() => {
        this._pressed = false;
        window.clearTimeout(this._pressTimer);
        this._pressTimer = window.setTimeout(() => {
          this._pressed = true;
          this._rowMenu = c;
          navigator.vibrate?.(15);
        }, 520);
      }}
      @touchmove=${() => window.clearTimeout(this._pressTimer)}
      @touchend=${() => window.clearTimeout(this._pressTimer)}
      @touchcancel=${() => window.clearTimeout(this._pressTimer)}
    >
      ${this._avatar(c.name, c.type === "group")}
      <div class="row-main">
        <div class="row-top">
          <span class="row-name">${c.name}</span>
          ${c.pinned ? html`<span class="flag" aria-label=${t.pin}>${ICONS.pin}</span>` : nothing}
          ${c.muted ? html`<span class="flag" aria-label=${t.mute}>${ICONS.bellOff}</span>` : nothing}
        </div>
        <div class="row-bottom">
          <span class="row-preview">${last ? html`${who}${previewOf(last, t)}` : html`<i>${c.type === "group" ? t.group : t.contact}</i>`}</span>
        </div>
      </div>
      <div class="row-end">
        <span class="row-time">${formatListStamp(last?.timestamp, this._lang, t.yesterday)}</span>
        ${unread > 0 ? html`<span class=${classMap({ badge: true, quiet: !!c.muted })} aria-label="${unread}">${unread > 99 ? "99+" : unread}</span>` : nothing}
      </div>
    </button>`;
  }

  private _renderList(): TemplateResult {
    const t = this.t;
    const cfg = this._config!;
    const down = this._bridgeDown();
    const rows = this._filtered();
    const searching = this._query.trim().length >= 2;
    return html`<aside class="list" data-tab=${this._tab} aria-label=${t.conversations}>
      <div class="list-head">
        <div class="head-row">
        ${cfg.show_branding !== false
          ? html`<div class="brand">
              <div class="brand-mark">${ICONS.chat}</div>
              <div class="brand-text">
                <div class="brand-name">${cfg.title ?? t.title}</div>
                <div class="brand-sub">
                  <span class=${classMap({ dot: true, on: !down, off: down })}></span>${down ? t.offline : t.brand}
                </div>
              </div>
            </div>`
          : html`<span></span>`}
        ${this._isAdmin
          ? html`<button class="icon-btn invite-btn" aria-label=${t.invite} title=${t.invite} @click=${() => this._openInvite()}>${ICONS.invite}</button>`
          : nothing}
        </div>
        <div class="tabs" role="tablist">
          <button role="tab" aria-selected=${this._tab === "chats"} class=${classMap({ on: this._tab === "chats" })} @click=${() => (this._tab = "chats")}>
            ${t.tabChats}${this._totalUnread() ? html`<span class="tab-badge">${this._totalUnread()}</span>` : nothing}
          </button>
          <button role="tab" aria-selected=${this._tab === "manage"} class=${classMap({ on: this._tab === "manage" })} @click=${() => this._openManage()}>
            ${t.tabManage}
          </button>
          ${this._isAdmin
            ? html`<button role="tab" aria-selected=${this._tab === "notifs"} class=${classMap({ on: this._tab === "notifs" })} @click=${() => this._openNotifs()}>
                ${t.tabNotifs}
              </button>`
            : nothing}
        </div>
        ${cfg.show_search !== false
          ? html`<label class="search">
              ${ICONS.search}
              <input
                type="search"
                enterkeyhint="search"
                .value=${this._query}
                placeholder=${t.searchPlaceholder}
                aria-label=${t.search}
                @input=${(e: Event) => this._setQuery((e.target as HTMLInputElement).value)}
              />
              ${this._query
                ? html`<button class="icon-btn" aria-label=${t.clearSearch} @click=${() => this._setQuery("")}>${ICONS.close}</button>`
                : nothing}
            </label>`
          : nothing}
        <div class="chips" role="group">
          ${(["all", "unread", "groups", ...(this._convs.some((x) => x.archived) || this._filter === "archived" ? ["archived"] : [])] as Filter[]).map(
            (f) => html`<button
              class="chip"
              aria-pressed=${this._filter === f}
              @click=${() => (this._filter = f)}
            >
              ${f === "all" ? t.filterAll : f === "unread" ? t.filterUnread : f === "groups" ? t.filterGroups : t.filterArchived}
            </button>`,
          )}
        </div>
      </div>
      <div class="rows">
        ${this._tab === "notifs" ? this._renderNotifs() : this._tab === "manage" ? this._renderManage() : this._convsState === "loading"
          ? html`<div class="skeleton" aria-label=${t.loading}>
              ${[0, 1, 2, 3, 4].map(
                () => html`<div class="sk-row"><div class="sk-circle"></div><div><div class="sk-line" style="width:55%"></div><div class="sk-line" style="width:85%"></div></div></div>`,
              )}
            </div>`
          : this._convsState === "error"
            ? html`<div class="empty">
                <strong>${/not.*config|entry/i.test(this._convsError) ? t.notConfigured : this._convsError}</strong>
                <button class="chip" @click=${() => void this._loadConversations()}>${t.retry}</button>
              </div>`
            : !this._convs.length
              ? html`<div class="empty">
                  <div class="big">${ICONS.chat}</div>
                  <strong>${t.emptyListTitle}</strong>
                  <span>${t.emptyListText}</span>
                </div>`
              : html`
                  ${rows.length
                    ? repeat(rows, (c) => c.alias, (c) => this._renderRow(c))
                    : searching && this._hits?.length
                      ? nothing
                      : html`<div class="empty"><span>${t.noResults}</span></div>`}
                  ${searching && this._hits?.length
                    ? html`<div class="section-title">${t.messagesFound}</div>
                      ${this._hits.flatMap((g) =>
                        g.messages.slice(0, 5).map((m) => {
                          const alias = g.alias ?? this._convs.find((c) => c.chat_ref === g.chat_ref)?.alias;
                          return html`<button class="row" @click=${() => alias && this._open(alias)}>
                            ${this._avatar(g.name ?? alias ?? "?", g.type === "group")}
                            <div class="row-main">
                              <div class="row-top"><span class="row-name">${g.name ?? alias}</span></div>
                              <div class="row-preview">${this._highlight(previewOf(m, t), this._query)}</div>
                            </div>
                            <div class="row-end"><span class="row-time">${formatListStamp(m.timestamp, this._lang, t.yesterday)}</span></div>
                          </button>`;
                        }),
                      )}`
                    : nothing}
                `}
      </div>
    </aside>`;
  }

  // ------------------------------------------------------------------
  // Rendering — thread
  // ------------------------------------------------------------------

  private _ticks(m: Message): TemplateResult | typeof nothing {
    if (m.direction !== "outgoing") return nothing;
    if (m.pending) return html`<span class="ticks" aria-label=${this.t.sending}>${ICONS.clock}</span>`;
    if (m.failed) return html`<span aria-label=${this.t.sendFailed}>⚠︎</span>`;
    const done = m.status === "delivered" || m.status === "read";
    return html`<span class=${classMap({ ticks: true, read: m.status === "read" })}>${done ? ICONS.check2 : ICONS.check}</span>`;
  }

  private _renderFile(m: Message): TemplateResult | typeof nothing {
    const f = m.file;
    if (!f) return nothing;
    const t = this.t;
    const url = this._src(f.media_url);
    const name = f.name || t.attachment;
    if (f.kind === "voice" && url) {
      return html`<sx-voice-player
        .src=${url}
        .duration=${f.duration ?? 0}
        label-play=${t.play}
        label-pause=${t.pause}
        label-speed=${t.speed}
        label-error=${t.audioError}
      ></sx-voice-player>`;
    }
    if (f.kind === "image" && !url && f.preview) {
      return html`<img class="media" src=${f.preview} alt=${name} @click=${() => (this._lightbox = f.preview ?? null)} />`;
    }
    if (f.kind === "image" && url) {
      return html`<img class="media" loading="lazy" src=${url} alt=${name} @load=${() => this._stick && this._scrollBottom()} @click=${() => (this._lightbox = url)} />`;
    }
    if (url && /\.(mp4|webm|mov|m4v)$/i.test(name)) {
      return html`<video class="media" controls preload="metadata" src=${url}></video>`;
    }
    const meta = url ? formatSize(f.size) : t.transferring;
    const inner = html`<span class="ficon">${f.kind === "image" ? ICONS.image : ICONS.file}</span>
      <span><div class="fname">${name}</div><div class="fmeta">${meta}${url && f.size ? " · " + t.download : ""}</div></span>`;
    return url
      ? html`<a class="filechip" href=${url} target="_blank" rel="noopener" download=${name}>${inner}</a>`
      : html`<div class="filechip">${inner}</div>`;
  }

  private _renderText(m: Message): TemplateResult | typeof nothing {
    if (!m.text || (m.file && m.text === m.file.name)) return nothing;
    return html`<span class="text">${segments(m.text, m.mentions).map((s) =>
      s.kind === "mention"
        ? html`<span class="mention">${s.value}</span>`
        : s.kind === "link"
          ? html`<a href=${s.value} target="_blank" rel="noopener noreferrer">${s.value}</a>`
          : s.value,
    )}</span>`;
  }

  private _renderMessage(m: Message, i: number, all: Message[], conv: Conversation): TemplateResult {
    const t = this.t;
    const prev = all[i - 1];
    const next = all[i + 1];
    const out = m.direction === "outgoing";
    const isGroup = conv.type === "group";
    const sameRun = (a?: Message, b?: Message) =>
      !!a && !!b && a.direction === b.direction && (a.sender ?? "") === (b.sender ?? "") && dayKey(a.timestamp) === dayKey(b.timestamp) && Math.abs(epoch(a.timestamp) - epoch(b.timestamp)) < 5 * 60_000;
    const first = !sameRun(prev, m);
    const last = !sameRun(m, next);
    const key = `${conv.alias}:${m._key ?? m.item_id ?? i}`;
    const reactions = this._reactionsOf(conv.alias, m);
    const selected = this._selected === key;
    const hasMedia = !!m.file && (m.file.kind === "image" || m.file.kind === "voice");
    const mineSet = new Set(reactions.filter((r) => r.mine).map((r) => r.emoji));
    const foot = html`<span class=${classMap({ foot: true, block: hasMedia && !m.text })}>
      ${m.edited ? html`<i>${t.edited}</i>` : nothing}${m.pending ? t.sending : formatTime(m.timestamp, this._lang)}${this._ticks(m)}
    </span>`;
    return html`<div
      class=${classMap({ msg: true, out, in: !out, first, last, "has-reactions": reactions.length > 0 })}
    >
      ${!out && isGroup
        ? last
          ? html`<div class="gutter">${this._avatar(m.sender ?? "?", false, true)}</div>`
          : html`<div class="gutter"></div>`
        : nothing}
      <div class="stack">
        ${selected && m.item_id
          ? html`<div class="actions" role="toolbar" aria-label=${t.react}>
              ${QUICK_REACTIONS.map(
                (e) => html`<button class=${classMap({ on: mineSet.has(e) })} aria-label=${e} aria-pressed=${mineSet.has(e)} @click=${(ev: Event) => { ev.stopPropagation(); void this._toggleReaction(m, e); }}>${e}</button>`,
              )}
              ${m.text ? html`<span class="sep"></span><button class="copy" @click=${(ev: Event) => { ev.stopPropagation(); void this._copy(m.text ?? ""); }}>${t.copy}</button>` : nothing}
            </div>`
          : nothing}
        <div
          class=${classMap({ bubble: true, mentioned: !!m.mentioned && !out, failed: !!m.failed })}
          tabindex="0"
          role="button"
          aria-label=${m.text ?? m.file?.name ?? ""}
          @click=${() => (m.failed ? this._retry(m) : (this._selected = selected ? null : key))}
          @keydown=${(e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this._selected = selected ? null : key; } }}
        >
          ${!out && isGroup && first ? html`<div class="sender" style=${styleMap({ color: `hsl(${hue(m.sender ?? "")} 60% ${this.hasAttribute("dark") ? 72 : 36}%)` })}>${m.sender}</div>` : nothing}
          ${this._renderFile(m)}${this._renderText(m)}${foot}
          ${m.failed ? html`<div class="foot block">${t.sendFailed} · ${t.retry}</div>` : nothing}
        </div>
        ${reactions.length
          ? html`<div class="reactions">
              ${reactions.map(
                (r) => html`<button class=${classMap({ reaction: true, mine: r.mine })} aria-pressed=${r.mine} aria-label="${r.emoji} ${r.count}" @click=${(ev: Event) => { ev.stopPropagation(); void this._toggleReaction(m, r.emoji); }}>
                  ${r.emoji}${r.count > 1 ? html`<small>${r.count}</small>` : nothing}
                </button>`,
              )}
            </div>`
          : nothing}
      </div>
    </div>`;
  }

  private _renderThread(): TemplateResult {
    const t = this.t;
    const conv = this._conv(this._active);
    if (!conv) {
      return html`<section class="thread"><div class="placeholder">
        <div class="big">${ICONS.chat}</div><strong>${t.pickTitle}</strong><span>${t.pickText}</span></div></section>`;
    }
    const th = this._thread(conv.alias);
    const all = th.messages;
    const items: TemplateResult[] = [];
    let lastDay = "";
    all.forEach((m, i) => {
      const dk = dayKey(m.timestamp);
      if (dk !== lastDay) {
        lastDay = dk;
        items.push(html`<div class="day" role="separator">${formatDay(m.timestamp, this._lang, t.today, t.yesterday)}</div>`);
      }
      items.push(this._renderMessage(m, i, all, conv));
    });
    const hasText = (this._input()?.value ?? this._drafts.get(conv.alias) ?? "").trim().length > 0;
    const down = this._bridgeDown();
    return html`<section class="thread" aria-label=${conv.name}>
      <header class="thread-head">
        <button class="icon-btn back" aria-label=${t.back} @click=${() => this._close()}>${ICONS.back}</button>
        ${this._avatar(conv.name, conv.type === "group")}
        <div class="head-main">
          <div class="head-name">${conv.name}</div>
          <div class="head-sub">
            <span class=${classMap({ dot: true, on: !down && conv.connected !== false, off: down })}></span>
            ${conv.type === "group" ? t.group : t.contact} · ${down ? t.offline : t.online}
          </div>
        </div>
        <button class="icon-btn" aria-label=${t.moreActions} aria-expanded=${this._threadMenu} @click=${() => (this._threadMenu = !this._threadMenu)}>${ICONS.more}</button>
        ${this._threadMenu
          ? html`<div class="menu head-menu" role="menu">
              <button role="menuitem" @click=${() => void this._setPref(conv, { pinned: !conv.pinned })}>${ICONS.pin}${conv.pinned ? t.unpin : t.pin}</button>
              <button role="menuitem" @click=${() => void this._setPref(conv, { muted: !conv.muted })}>${ICONS.bellOff}${conv.muted ? t.unmute : t.mute}</button>
              <button role="menuitem" @click=${() => void this._setPref(conv, { archived: !conv.archived })}>${ICONS.archive}${conv.archived ? t.unarchive : t.archive}</button>
              <button role="menuitem" @click=${() => { this._threadMenu = false; this._qrEdit = { alias: conv.alias, text: (conv.replies ?? []).join("\n"), busy: false }; }}>${ICONS.reply}${t.quickReplies}</button>
            </div>`
          : nothing}
      </header>
      ${down ? html`<div class="banner" role="alert">${t.bridgeDown}</div>` : nothing}
      <div class="messages" role="log" aria-live="polite" @scroll=${this._onScroll}>
        ${th.hasMore || this._loadingOlder ? html`<div class="loader">${t.loadOlder}</div>` : nothing}
        ${th.error
          ? html`<div class="thread-empty">${th.error}<br /><button class="chip" @click=${() => void this._loadThread(conv.alias)}>${t.retry}</button></div>`
          : !th.loaded
            ? html`<div class="thread-empty">${t.loading}</div>`
            : !all.length
              ? html`<div class="thread-empty">${t.emptyThread}</div>`
              : items}
      </div>
      ${!this._stick || this._newCount
        ? html`<button class="fab" aria-label=${t.scrollDown} @click=${() => this._scrollBottom()}>
            ${this._newCount ? html`<span class="badge">${this._newCount}</span>` : nothing}${ICONS.down}
          </button>`
        : nothing}
      ${this._renderComposer(conv, hasText)}
    </section>`;
  }

  private _renderComposer(conv: Conversation, hasText: boolean): TemplateResult {
    const t = this.t;
    if (this._rec) {
      return html`<div class="composer">
        <button class="icon-btn" aria-label=${t.cancelRecording} @click=${() => this._cancelRecording(false)}>${ICONS.trash}</button>
        <div class="rec" role="status">
          <span class="pulse"></span><span class="timer">${formatDuration(this._rec.elapsed)}</span>
          <span class="hint">${t.recording}</span>
        </div>
        <button class="send" aria-label=${t.sendVoice} @click=${() => this._stopRecording()}>${ICONS.send}</button>
      </div>`;
    }
    const quick = conv.replies?.length
      ? html`<div class="quick" role="group" aria-label=${t.quickReplies}>
          ${conv.replies.map((r) => html`<button class="chip" @click=${() => void this._quickSend(conv.alias, r)}>${r}</button>`)}
        </div>`
      : nothing;
    return html`${quick}<div class="composer">
      ${this._menu
        ? html`<div class="menu" role="menu">
            <button role="menuitem" @click=${() => this.renderRoot.querySelector<HTMLInputElement>("#pick-media")?.click()}>${ICONS.image}${t.photoVideo}</button>
            <button role="menuitem" @click=${() => this.renderRoot.querySelector<HTMLInputElement>("#pick-file")?.click()}>${ICONS.file}${t.file}</button>
          </div>`
        : nothing}
      ${this._mentionList.length
        ? html`<div class="mentions" role="listbox" aria-label=${t.members}>
            ${this._mentionList.map(
              (n, i) => html`<button role="option" aria-selected=${i === this._mentionIdx} @mousedown=${(e: Event) => e.preventDefault()} @click=${() => this._pickMention(n)}>
                ${this._avatar(n, false, true)}<span>${n}</span>
              </button>`,
            )}
          </div>`
        : nothing}
      <input id="pick-media" type="file" accept="image/*,video/*" multiple hidden @change=${this._onFilePicked} />
      <input id="pick-voice" type="file" accept="audio/*" capture hidden @change=${this._onVoicePicked} />
      <input id="pick-file" type="file" accept="image/*,video/*,audio/*" multiple hidden @change=${this._onFilePicked} />
      <button class="icon-btn" aria-label=${t.attach} aria-expanded=${this._menu} @click=${() => (this._menu = !this._menu)}>${ICONS.attach}</button>
      <div class="field">
        <textarea
          rows="1"
          enterkeyhint="send"
          autocomplete="off"
          autocapitalize="sentences"
          placeholder=${conv.type === "group" ? `${t.typeMessage} · @` : t.typeMessage}
          aria-label=${t.typeMessage}
          @input=${this._onInput}
          @keydown=${this._onKeydown}
          @focus=${() => (this._menu = false)}
        ></textarea>
      </div>
      ${hasText
        ? html`<button class="send" aria-label=${t.send} @click=${() => void this._sendText()}>${ICONS.send}</button>`
        : html`<button class="send" aria-label=${t.record} @click=${() => void this._startRecording()}>${ICONS.mic}</button>`}
    </div>`;
  }

  protected render(): TemplateResult {
    if (!this._config) return html``;
    const view = this._active ? "thread" : "list";
    return html`<div
        class="app"
        data-layout=${this._layout}
        data-view=${view}
        @click=${(e: Event) => {
          const path = e.composedPath() as HTMLElement[];
          if (this._selected && !path.some((n) => n.classList?.contains("stack"))) this._selected = null;
          if (this._menu && !path.some((n) => n.classList?.contains("menu") || n.classList?.contains("icon-btn"))) this._menu = false;
          if (this._threadMenu && !path.some((n) => n.classList?.contains("menu") || n.classList?.contains("icon-btn"))) this._threadMenu = false;
        }}
      >
        ${this._renderList()}${this._renderThread()}
        ${this._lightbox
          ? html`<div class="lightbox" @click=${() => (this._lightbox = null)}>
              <button class="icon-btn" aria-label=${this.t.close}>${ICONS.close}</button>
              <img src=${this._lightbox} alt="" />
            </div>`
          : nothing}
        ${this._renderInvite()}
        ${this._renderDialog()}
        ${this._renderQrEdit()}
        ${this._renderRowMenu()}
        ${this._renderContactSheet()}
        ${this._renderRuleEdit()}
        ${this._renderCmdEdit()}
        ${this._renderSumEdit()}
        ${this._voiceHelp
          ? html`<div class="lightbox" @click=${() => (this._voiceHelp = false)}>
              <div class="sheet" @click=${(e: Event) => e.stopPropagation()}>
                <h3>${this.t.voiceHelpTitle}</h3>
                ${this._secRec?.loading ? html`<div class="qr-box"><span class="spinner"></span></div>` : nothing}
                ${this._secRec?.error
                  ? html`<p><strong>${this.t.recEnableTitle}</strong></p>
                      <ol class="steps">
                        <li>${this.t.recEnable1}</li>
                        <li>${this.t.recEnable2}</li>
                        <li>${this.t.recEnable3}</li>
                      </ol>
                      ${this._secRec.error === this.t.recorderDisabled ? nothing : html`<p class="rec-error">${this._secRec.error}</p>`}`
                  : nothing}
                ${this._secRec?.url
                  ? html`<p>${this.t.voiceHelpBody}</p>
                      <ol class="steps">
                        <li>${this.t.recStep1}</li>
                        <li>${this.t.recStep2}</li>
                        <li>${this.t.recStep3}</li>
                      </ol>
                      <details class="qr-more">
                        <summary>${this.t.recQr}</summary>
                        <div class="qr-box">${this._qr(this._secRec.url)}</div>
                      </details>`
                  : nothing}
                <div class="sheet-actions">
                  ${this._secRec?.url
                    ? html`<a class="sheet-btn primary" href=${this._secRec.url} target="_blank" rel="noopener">${this.t.recorderOpen}</a>`
                    : nothing}
                  ${this._secRec?.error
                    ? html`<button class="sheet-btn primary" @click=${() => void this._openRecorder()}>${this.t.retry}</button>`
                    : nothing}
                  <button
                    class="sheet-btn"
                    @click=${() => {
                      this._voiceHelp = false;
                      this.renderRoot.querySelector<HTMLInputElement>("#pick-voice")?.click();
                    }}
                  >
                    ${this.t.voiceHelpPick}
                  </button>
                  <a class="sheet-btn" href=${VOICE_GUIDE_URL} target="_blank" rel="noopener">${this.t.voiceHelpGuide}</a>
                  <button class="sheet-btn" @click=${() => (this._voiceHelp = false)}>${this.t.close}</button>
                </div>
              </div>
            </div>`
          : nothing}
        ${this._toast ? html`<div class=${classMap({ toast: true, error: this._toast.error })} role="status">${this._toast.text}</div>` : nothing}
      </div>`;
  }
}

if (!customElements.get("simplex-messenger-card")) customElements.define("simplex-messenger-card", SimplexMessengerCard);

declare global {
  interface Window {
    customCards?: Array<Record<string, unknown>>;
  }
}
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "simplex-messenger-card")) {
  window.customCards.push({
    type: "simplex-messenger-card",
    name: "SimpleX Messenger",
    description: "Messagerie complète façon appli : conversations, groupes, réactions, vocaux, mentions. PC, tablette, téléphone.",
    preview: false,
  });
}
