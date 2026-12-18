import type { Conversation, HomeAssistant, Message, SearchGroup } from "./types";

const UPLOAD_URL = "/api/simplex/upload";

export const EVENTS = {
  message: "simplex_message_received",
  reaction: "simplex_reaction_received",
  targets: "simplex_targets_updated",
  connection: "simplex_connection_changed",
  file: "simplex_file_received",
  group: "simplex_group_member_changed",
} as const;

/** Thin wrapper over the Home Assistant connection used by the card. */
export class SimplexApi {
  constructor(
    private readonly hassFn: () => HomeAssistant | undefined,
    private readonly entryId?: string,
  ) {}

  private get hass(): HomeAssistant {
    const h = this.hassFn();
    if (!h) throw new Error("Home Assistant not ready");
    return h;
  }

  private entry(): Record<string, unknown> {
    return this.entryId ? { entry_id: this.entryId } : {};
  }

  async conversations(): Promise<Conversation[]> {
    const res = await this.hass.connection.sendMessagePromise<{ conversations: Conversation[] }>({
      type: "simplex/conversations",
      ...this.entry(),
    });
    return res.conversations ?? [];
  }

  async history(alias: string, limit: number, beforeItemId?: number) {
    const res = await this.hass.connection.sendMessagePromise<{ messages: Message[]; has_more: boolean }>({
      type: "simplex/history",
      alias,
      limit,
      ...(beforeItemId ? { before_item_id: beforeItemId } : {}),
      ...this.entry(),
    });
    return { messages: res.messages ?? [], hasMore: !!res.has_more };
  }

  async search(query: string): Promise<SearchGroup[]> {
    const res = await this.hass.connection.sendMessagePromise<{ results: SearchGroup[] }>({
      type: "simplex/search",
      query,
      limit: 40,
      ...this.entry(),
    });
    return res.results ?? [];
  }

  markRead(alias: string, itemIds: number[]): Promise<unknown> {
    return this.hass.callService("simplex", "mark_read", {
      alias,
      item_ids: itemIds.slice(0, 50),
      ...this.entry(),
    });
  }

  sendText(alias: string, message: string, mentions: string[]): Promise<unknown> {
    return this.hass.callService("simplex", "send_message", {
      alias,
      message,
      ...(mentions.length ? { mentions } : {}),
      ...this.entry(),
    });
  }

  sendReaction(alias: string, itemId: number, emoji: string, add: boolean): Promise<unknown> {
    return this.hass.callService("simplex", "send_reaction", {
      alias,
      item_id: itemId,
      emoji,
      add,
      ...this.entry(),
    });
  }

  /** Members of a group, best effort: the service may not return a response. */
  async groupMembers(alias: string): Promise<string[]> {
    try {
      const res = await this.hass.callService(
        "simplex",
        "list_group_members",
        { alias, ...this.entry() },
        undefined,
        false,
        true,
      );
      const names = new Set<string>();
      const walk = (node: unknown): void => {
        if (Array.isArray(node)) node.forEach(walk);
        else if (node && typeof node === "object") {
          const o = node as Record<string, unknown>;
          const n = o.name ?? o.display_name ?? o.localDisplayName;
          if (typeof n === "string" && n) names.add(n);
          Object.values(o).forEach((v) => typeof v === "object" && walk(v));
        }
      };
      walk((res as { response?: unknown })?.response ?? res);
      return [...names];
    } catch {
      return [];
    }
  }

  async invitation(kind: "one_time" | "address", entryId?: string): Promise<{ kind: string; link: string }> {
    const msg: Record<string, unknown> = { type: "simplex/invitation", kind };
    if (entryId) msg.entry_id = entryId;
    return this.hass.connection.sendMessagePromise<{ kind: string; link: string }>(msg);
  }

  async recorderLink(alias: string, entryId?: string): Promise<{ port: number; token: string }> {
    const msg: Record<string, unknown> = { type: "simplex/recorder_link", alias };
    if (entryId) msg.entry_id = entryId;
    return this.hass.connection.sendMessagePromise<{ port: number; token: string }>(msg);
  }

  /** The media endpoint needs a bearer token, which <img>/<audio> cannot send: use a signed path. */
  async signPath(path: string): Promise<string> {
    const res = await this.hass.connection.sendMessagePromise<{ path: string }>({ type: "auth/sign_path", path, expires: 3600 });
    return res.path;
  }

  async upload(alias: string, blob: Blob, filename: string, kind?: string, duration?: number) {
    const form = new FormData();
    form.append("alias", alias);
    if (kind) form.append("kind", kind);
    if (duration) form.append("duration", String(duration));
    if (this.entryId) form.append("entry_id", this.entryId);
    form.append("file", blob, filename);
    let resp: Response;
    try {
      if (typeof this.hass.fetchWithAuth === "function") {
        // Home Assistant refreshes an expired token for us.
        resp = await this.hass.fetchWithAuth(UPLOAD_URL, { method: "POST", body: form });
      } else {
        const token = this.hass.auth?.data?.access_token;
        resp = await fetch(UPLOAD_URL, {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: form,
        });
      }
    } catch (err) {
      const detail = String((err as Error)?.message ?? err);
      throw new Error(`Upload: ${detail}`);
    }
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.success) throw new Error(`Upload (HTTP ${resp.status}): ${data.error || resp.statusText || "?"}`);
    return data;
  }

  /** Subscribe to every event the UI cares about; returns one unsubscribe. */
  async subscribe(handlers: Partial<Record<keyof typeof EVENTS, (data: any) => void>>): Promise<() => void> {
    const unsubs: Array<() => void> = [];
    for (const [key, type] of Object.entries(EVENTS)) {
      const cb = handlers[key as keyof typeof EVENTS];
      if (!cb) continue;
      try {
        unsubs.push(await this.hass.connection.subscribeEvents((ev) => cb(ev.data ?? {}), type));
      } catch (err) {
        console.warn(`simplex-messenger: cannot subscribe to ${type}`, err);
      }
    }
    return () => unsubs.forEach((u) => u());
  }
}
