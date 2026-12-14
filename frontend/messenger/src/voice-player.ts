import { LitElement, css, html } from "lit";
import { formatDuration } from "./format";

const BARS = 32;
const SPEEDS = [1, 1.5, 2];

let current: SxVoicePlayer | null = null;

/** Deterministic pseudo waveform: stable for a given file, no audio decoding. */
function waveform(seed: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const bars: number[] = [];
  for (let i = 0; i < BARS; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    bars.push(0.28 + (h % 1000) / 1000 * 0.72);
  }
  return bars;
}

/** WhatsApp/Signal-like voice message player. */
export class SxVoicePlayer extends LitElement {
  static properties = {
    src: {},
    duration: { type: Number },
    labelPlay: { attribute: "label-play" },
    labelPause: { attribute: "label-pause" },
    labelSpeed: { attribute: "label-speed" },
    labelError: { attribute: "label-error" },
    _playing: { state: true },
    _time: { state: true },
    _total: { state: true },
    _rate: { state: true },
    _error: { state: true },
  };

  static styles = css`
    :host {
      display: block;
      min-width: min(260px, 62vw);
    }
    .row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    button {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      display: grid;
      place-items: center;
      flex: none;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--sx-voice-btn, currentColor);
      color: var(--sx-voice-btn-fg, #fff);
    }
    button:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 2px;
    }
    button svg {
      width: 20px;
      height: 20px;
      fill: currentColor;
    }
    .wave {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 2px;
      height: 32px;
      cursor: pointer;
      touch-action: none;
    }
    .bar {
      flex: 1;
      min-width: 2px;
      border-radius: 2px;
      background: currentColor;
      opacity: 0.35;
    }
    .bar.on {
      opacity: 1;
    }
    .meta {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 3px;
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      opacity: 0.85;
    }
    .rate {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      width: auto;
      height: auto;
      padding: 1px 6px;
      border-radius: 999px;
      border: 1px solid currentColor;
      font-size: 10px;
      line-height: 14px;
      background: transparent;
      color: inherit;
    }
    .rate:focus-visible {
      outline: 2px solid currentColor;
    }
    .err {
      font-size: 11px;
      opacity: 0.8;
    }
  `;

  src = "";
  duration = 0;
  labelPlay = "Play";
  labelPause = "Pause";
  labelSpeed = "Speed";
  labelError = "Cannot play this audio";
  private _playing = false;
  private _time = 0;
  private _total = 0;
  private _rate = 1;
  private _error = false;
  private _audio?: HTMLAudioElement;
  private _bars: number[] = [];

  willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("src")) {
      this._bars = waveform(this.src || "x");
      this._teardown();
    }
  }

  disconnectedCallback(): void {
    this._teardown();
    super.disconnectedCallback();
  }

  private _teardown(): void {
    if (this._audio) {
      this._audio.pause();
      this._audio.src = "";
      this._audio = undefined;
    }
    this._playing = false;
    this._time = 0;
    if (current === this) current = null;
  }

  private _ensure(): HTMLAudioElement {
    if (this._audio) return this._audio;
    const a = new Audio();
    a.preload = "metadata";
    a.src = this.src;
    a.playbackRate = this._rate;
    a.addEventListener("timeupdate", () => (this._time = a.currentTime));
    a.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(a.duration) && a.duration > 0) this._total = a.duration;
    });
    a.addEventListener("ended", () => {
      this._playing = false;
      this._time = 0;
    });
    a.addEventListener("pause", () => (this._playing = false));
    a.addEventListener("play", () => (this._playing = true));
    a.addEventListener("error", () => {
      this._error = true;
      this._playing = false;
    });
    this._audio = a;
    return a;
  }

  private async _toggle(): Promise<void> {
    const a = this._ensure();
    if (this._playing) {
      a.pause();
      return;
    }
    if (current && current !== this) current._audio?.pause();
    current = this;
    this._error = false;
    try {
      await a.play();
    } catch {
      this._error = true;
    }
  }

  private _seek(ev: PointerEvent): void {
    const box = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (ev.clientX - box.left) / box.width));
    const a = this._ensure();
    const total = this._total || this.duration || a.duration || 0;
    if (total > 0) {
      a.currentTime = ratio * total;
      this._time = a.currentTime;
    }
  }

  private _cycleRate(): void {
    const next = SPEEDS[(SPEEDS.indexOf(this._rate) + 1) % SPEEDS.length];
    this._rate = next;
    if (this._audio) this._audio.playbackRate = next;
  }

  render() {
    const total = this._total || this.duration || 0;
    const ratio = total > 0 ? Math.min(1, this._time / total) : 0;
    const on = Math.round(ratio * BARS);
    const shown = this._playing || this._time > 0 ? this._time : total;
    return html`
      <div class="row">
        <button
          type="button"
          @click=${this._toggle}
          aria-label=${this._playing ? this.labelPause : this.labelPlay}
        >
          ${this._playing
            ? html`<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>`
            : html`<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>`}
        </button>
        <div
          class="wave"
          role="slider"
          aria-valuemin="0"
          aria-valuemax=${Math.round(total)}
          aria-valuenow=${Math.round(this._time)}
          @pointerdown=${this._seek}
        >
          ${this._bars.map(
            (h, i) => html`<span class="bar ${i < on ? "on" : ""}" style="height:${Math.round(h * 100)}%"></span>`,
          )}
        </div>
        <div class="meta">
          <span>${formatDuration(shown)}</span>
          <button class="rate" type="button" @click=${this._cycleRate} aria-label=${this.labelSpeed}>
            ${this._rate}×
          </button>
        </div>
      </div>
      ${this._error ? html`<div class="err" role="alert">⚠︎ ${this.labelError}</div>` : ""}
    `;
  }
}

if (!customElements.get("sx-voice-player")) customElements.define("sx-voice-player", SxVoicePlayer);
