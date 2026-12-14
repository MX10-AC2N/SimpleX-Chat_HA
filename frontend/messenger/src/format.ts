import type { Message } from "./types";

/** The reaction set the SimpleX apps offer (and CLI 7.1.5 accepts). */
export const QUICK_REACTIONS = ["👍", "👎", "😀", "😂", "😢", "❤️", "🚀", "✅"] as const;
export const MAX_REACTIONS_PER_MESSAGE = 3;

export function parseDate(ts: unknown): Date | null {
  if (ts === null || ts === undefined || ts === "") return null;
  const d = typeof ts === "number" ? new Date(ts < 1e12 ? ts * 1000 : ts) : new Date(String(ts));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function epoch(ts: unknown): number {
  return parseDate(ts)?.getTime() ?? 0;
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

export function dayKey(ts: unknown): string {
  const d = parseDate(ts);
  return d ? `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` : "?";
}

export function formatTime(ts: unknown, lang?: string): string {
  const d = parseDate(ts);
  return d ? d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) : "";
}

export function formatDay(ts: unknown, lang: string | undefined, today: string, yesterday: string): string {
  const d = parseDate(ts);
  if (!d) return "";
  const now = new Date();
  if (sameDay(d, now)) return today;
  const y = new Date();
  y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return yesterday;
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString(lang, {
    weekday: sameYear ? "long" : undefined,
    day: "numeric",
    month: "long",
    year: sameYear ? undefined : "numeric",
  });
}

/** Short stamp for the conversation list: time today, weekday this week, else date. */
export function formatListStamp(ts: unknown, lang: string | undefined, yesterday: string): string {
  const d = parseDate(ts);
  if (!d) return "";
  const now = new Date();
  if (sameDay(d, now)) return formatTime(d.getTime(), lang);
  const y = new Date();
  y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return yesterday;
  const days = (now.getTime() - d.getTime()) / 86_400_000;
  if (days < 7) return d.toLocaleDateString(lang, { weekday: "short" });
  return d.toLocaleDateString(lang, { day: "2-digit", month: "2-digit", year: "2-digit" });
}

export function formatDuration(seconds: number | null | undefined): string {
  const s = Math.max(0, Math.round(seconds ?? 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function formatSize(bytes: number | null | undefined): string {
  if (!bytes || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "?";
  const first = Array.from(words[0])[0] ?? "?";
  const second = words.length > 1 ? (Array.from(words[1])[0] ?? "") : "";
  return (first + second).toUpperCase();
}

/** A stable hue (0-359) per name: the same person always has the same colour. */
export function hue(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h % 360;
}

export type Segment =
  | { kind: "text"; value: string }
  | { kind: "mention"; value: string }
  | { kind: "link"; value: string };

const TOKEN = /(@'[^']+'|@[\p{L}\p{N}_.-]+|https?:\/\/[^\s<>"')]+)/gu;

/** Split a message into text / @mention / link segments (never builds HTML). */
export function segments(text: string, mentions: string[] | undefined): Segment[] {
  const known = new Set((mentions ?? []).map((m) => m.toLowerCase()));
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ kind: "text", value: text.slice(last, idx) });
    const tok = m[0];
    if (tok.startsWith("@")) {
      const name = tok.startsWith("@'") ? tok.slice(2, -1) : tok.slice(1);
      // Only highlight what the backend confirmed as a real mention.
      out.push(
        known.has(name.toLowerCase()) ? { kind: "mention", value: tok } : { kind: "text", value: tok },
      );
    } else {
      out.push({ kind: "link", value: tok });
    }
    last = idx + tok.length;
  }
  if (last < text.length) out.push({ kind: "text", value: text.slice(last) });
  return out;
}

export function mentionToken(name: string): string {
  return /^[\p{L}\p{N}_.-]+$/u.test(name) ? `@${name}` : `@'${name}'`;
}

export function previewOf(m: Partial<Message> | null | undefined, t: { voiceMessage: string; photo: string; attachment: string }): string {
  if (!m) return "";
  const file = m.file;
  if (file?.kind === "voice") return `🎤 ${t.voiceMessage}`;
  if (file?.kind === "image") return `📷 ${m.text && m.text !== file.name ? m.text : t.photo}`;
  if (file) return `📎 ${m.text || file.name || t.attachment}`;
  return (m.text ?? "").replace(/\s+/g, " ");
}
