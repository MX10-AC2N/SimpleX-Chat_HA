/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const F = globalThis, J = F.ShadowRoot && (F.ShadyCSS === void 0 || F.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, tt = Symbol(), at = /* @__PURE__ */ new WeakMap();
let Ct = class {
  constructor(t, e, i) {
    if (this._$cssResult$ = !0, i !== tt) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = e;
  }
  get styleSheet() {
    let t = this.o;
    const e = this.t;
    if (J && t === void 0) {
      const i = e !== void 0 && e.length === 1;
      i && (t = at.get(e)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), i && at.set(e, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const Bt = (r) => new Ct(typeof r == "string" ? r : r + "", void 0, tt), Et = (r, ...t) => {
  const e = r.length === 1 ? r[0] : t.reduce((i, s, o) => i + ((n) => {
    if (n._$cssResult$ === !0) return n.cssText;
    if (typeof n == "number") return n;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + n + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + r[o + 1], r[0]);
  return new Ct(e, r, tt);
}, It = (r, t) => {
  if (J) r.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
  else for (const e of t) {
    const i = document.createElement("style"), s = F.litNonce;
    s !== void 0 && i.setAttribute("nonce", s), i.textContent = e.cssText, r.appendChild(i);
  }
}, lt = J ? (r) => r : (r) => r instanceof CSSStyleSheet ? ((t) => {
  let e = "";
  for (const i of t.cssRules) e += i.cssText;
  return Bt(e);
})(r) : r;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: jt, defineProperty: Ft, getOwnPropertyDescriptor: qt, getOwnPropertyNames: Vt, getOwnPropertySymbols: Gt, getPrototypeOf: Wt } = Object, G = globalThis, ct = G.trustedTypes, Kt = ct ? ct.emptyScript : "", Xt = G.reactiveElementPolyfillSupport, N = (r, t) => r, Q = { toAttribute(r, t) {
  switch (t) {
    case Boolean:
      r = r ? Kt : null;
      break;
    case Object:
    case Array:
      r = r == null ? r : JSON.stringify(r);
  }
  return r;
}, fromAttribute(r, t) {
  let e = r;
  switch (t) {
    case Boolean:
      e = r !== null;
      break;
    case Number:
      e = r === null ? null : Number(r);
      break;
    case Object:
    case Array:
      try {
        e = JSON.parse(r);
      } catch {
        e = null;
      }
  }
  return e;
} }, Tt = (r, t) => !jt(r, t), dt = { attribute: !0, type: String, converter: Q, reflect: !1, useDefault: !1, hasChanged: Tt };
Symbol.metadata ??= Symbol("metadata"), G.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let T = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, e = dt) {
    if (e.state && (e.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((e = Object.create(e)).wrapped = !0), this.elementProperties.set(t, e), !e.noAccessor) {
      const i = Symbol(), s = this.getPropertyDescriptor(t, i, e);
      s !== void 0 && Ft(this.prototype, t, s);
    }
  }
  static getPropertyDescriptor(t, e, i) {
    const { get: s, set: o } = qt(this.prototype, t) ?? { get() {
      return this[e];
    }, set(n) {
      this[e] = n;
    } };
    return { get: s, set(n) {
      const l = s?.call(this);
      o?.call(this, n), this.requestUpdate(t, l, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? dt;
  }
  static _$Ei() {
    if (this.hasOwnProperty(N("elementProperties"))) return;
    const t = Wt(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(N("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(N("properties"))) {
      const e = this.properties, i = [...Vt(e), ...Gt(e)];
      for (const s of i) this.createProperty(s, e[s]);
    }
    const t = this[Symbol.metadata];
    if (t !== null) {
      const e = litPropertyMetadata.get(t);
      if (e !== void 0) for (const [i, s] of e) this.elementProperties.set(i, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [e, i] of this.elementProperties) {
      const s = this._$Eu(e, i);
      s !== void 0 && this._$Eh.set(s, e);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(t) {
    const e = [];
    if (Array.isArray(t)) {
      const i = new Set(t.flat(1 / 0).reverse());
      for (const s of i) e.unshift(lt(s));
    } else t !== void 0 && e.push(lt(t));
    return e;
  }
  static _$Eu(t, e) {
    const i = e.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof t == "string" ? t.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t) => this.enableUpdating = t), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t) => t(this));
  }
  addController(t) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t), this.renderRoot !== void 0 && this.isConnected && t.hostConnected?.();
  }
  removeController(t) {
    this._$EO?.delete(t);
  }
  _$E_() {
    const t = /* @__PURE__ */ new Map(), e = this.constructor.elementProperties;
    for (const i of e.keys()) this.hasOwnProperty(i) && (t.set(i, this[i]), delete this[i]);
    t.size > 0 && (this._$Ep = t);
  }
  createRenderRoot() {
    const t = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return It(t, this.constructor.elementStyles), t;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((t) => t.hostConnected?.());
  }
  enableUpdating(t) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t) => t.hostDisconnected?.());
  }
  attributeChangedCallback(t, e, i) {
    this._$AK(t, i);
  }
  _$ET(t, e) {
    const i = this.constructor.elementProperties.get(t), s = this.constructor._$Eu(t, i);
    if (s !== void 0 && i.reflect === !0) {
      const o = (i.converter?.toAttribute !== void 0 ? i.converter : Q).toAttribute(e, i.type);
      this._$Em = t, o == null ? this.removeAttribute(s) : this.setAttribute(s, o), this._$Em = null;
    }
  }
  _$AK(t, e) {
    const i = this.constructor, s = i._$Eh.get(t);
    if (s !== void 0 && this._$Em !== s) {
      const o = i.getPropertyOptions(s), n = typeof o.converter == "function" ? { fromAttribute: o.converter } : o.converter?.fromAttribute !== void 0 ? o.converter : Q;
      this._$Em = s;
      const l = n.fromAttribute(e, o.type);
      this[s] = l ?? this._$Ej?.get(s) ?? l, this._$Em = null;
    }
  }
  requestUpdate(t, e, i, s = !1, o) {
    if (t !== void 0) {
      const n = this.constructor;
      if (s === !1 && (o = this[t]), i ??= n.getPropertyOptions(t), !((i.hasChanged ?? Tt)(o, e) || i.useDefault && i.reflect && o === this._$Ej?.get(t) && !this.hasAttribute(n._$Eu(t, i)))) return;
      this.C(t, e, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, e, { useDefault: i, reflect: s, wrapped: o }, n) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, n ?? e ?? this[t]), o !== !0 || n !== void 0) || (this._$AL.has(t) || (this.hasUpdated || i || (e = void 0), this._$AL.set(t, e)), s === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (e) {
      Promise.reject(e);
    }
    const t = this.scheduleUpdate();
    return t != null && await t, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [s, o] of this._$Ep) this[s] = o;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [s, o] of i) {
        const { wrapped: n } = o, l = this[s];
        n !== !0 || this._$AL.has(s) || l === void 0 || this.C(s, void 0, o, l);
      }
    }
    let t = !1;
    const e = this._$AL;
    try {
      t = this.shouldUpdate(e), t ? (this.willUpdate(e), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(e)) : this._$EM();
    } catch (i) {
      throw t = !1, this._$EM(), i;
    }
    t && this._$AE(e);
  }
  willUpdate(t) {
  }
  _$AE(t) {
    this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(t)), this.updated(t);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(t) {
    return !0;
  }
  update(t) {
    this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
  }
  updated(t) {
  }
  firstUpdated(t) {
  }
};
T.elementStyles = [], T.shadowRootOptions = { mode: "open" }, T[N("elementProperties")] = /* @__PURE__ */ new Map(), T[N("finalized")] = /* @__PURE__ */ new Map(), Xt?.({ ReactiveElement: T }), (G.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const et = globalThis, ht = (r) => r, q = et.trustedTypes, pt = q ? q.createPolicy("lit-html", { createHTML: (r) => r }) : void 0, Rt = "$lit$", $ = `lit$${Math.random().toFixed(9).slice(2)}$`, Pt = "?" + $, Yt = `<${Pt}>`, M = document, H = () => M.createComment(""), B = (r) => r === null || typeof r != "object" && typeof r != "function", it = Array.isArray, Zt = (r) => it(r) || typeof r?.[Symbol.iterator] == "function", K = `[ 	
\f\r]`, D = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ut = /-->/g, gt = />/g, k = RegExp(`>|${K}(?:([^\\s"'>=/]+)(${K}*=${K}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), mt = /'/g, ft = /"/g, Lt = /^(?:script|style|textarea|title)$/i, Qt = (r) => (t, ...e) => ({ _$litType$: r, strings: t, values: e }), c = Qt(1), w = Symbol.for("lit-noChange"), p = Symbol.for("lit-nothing"), _t = /* @__PURE__ */ new WeakMap(), S = M.createTreeWalker(M, 129);
function Ut(r, t) {
  if (!it(r) || !r.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return pt !== void 0 ? pt.createHTML(t) : t;
}
const Jt = (r, t) => {
  const e = r.length - 1, i = [];
  let s, o = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", n = D;
  for (let l = 0; l < e; l++) {
    const a = r[l];
    let d, u, h = -1, g = 0;
    for (; g < a.length && (n.lastIndex = g, u = n.exec(a), u !== null); ) g = n.lastIndex, n === D ? u[1] === "!--" ? n = ut : u[1] !== void 0 ? n = gt : u[2] !== void 0 ? (Lt.test(u[2]) && (s = RegExp("</" + u[2], "g")), n = k) : u[3] !== void 0 && (n = k) : n === k ? u[0] === ">" ? (n = s ?? D, h = -1) : u[1] === void 0 ? h = -2 : (h = n.lastIndex - u[2].length, d = u[1], n = u[3] === void 0 ? k : u[3] === '"' ? ft : mt) : n === ft || n === mt ? n = k : n === ut || n === gt ? n = D : (n = k, s = void 0);
    const m = n === k && r[l + 1].startsWith("/>") ? " " : "";
    o += n === D ? a + Yt : h >= 0 ? (i.push(d), a.slice(0, h) + Rt + a.slice(h) + $ + m) : a + $ + (h === -2 ? l : m);
  }
  return [Ut(r, o + (r[e] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), i];
};
class I {
  constructor({ strings: t, _$litType$: e }, i) {
    let s;
    this.parts = [];
    let o = 0, n = 0;
    const l = t.length - 1, a = this.parts, [d, u] = Jt(t, e);
    if (this.el = I.createElement(d, i), S.currentNode = this.el.content, e === 2 || e === 3) {
      const h = this.el.content.firstChild;
      h.replaceWith(...h.childNodes);
    }
    for (; (s = S.nextNode()) !== null && a.length < l; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const h of s.getAttributeNames()) if (h.endsWith(Rt)) {
          const g = u[n++], m = s.getAttribute(h).split($), _ = /([.?@])?(.*)/.exec(g);
          a.push({ type: 1, index: o, name: _[2], strings: m, ctor: _[1] === "." ? ee : _[1] === "?" ? ie : _[1] === "@" ? se : W }), s.removeAttribute(h);
        } else h.startsWith($) && (a.push({ type: 6, index: o }), s.removeAttribute(h));
        if (Lt.test(s.tagName)) {
          const h = s.textContent.split($), g = h.length - 1;
          if (g > 0) {
            s.textContent = q ? q.emptyScript : "";
            for (let m = 0; m < g; m++) s.append(h[m], H()), S.nextNode(), a.push({ type: 2, index: ++o });
            s.append(h[g], H());
          }
        }
      } else if (s.nodeType === 8) if (s.data === Pt) a.push({ type: 2, index: o });
      else {
        let h = -1;
        for (; (h = s.data.indexOf($, h + 1)) !== -1; ) a.push({ type: 7, index: o }), h += $.length - 1;
      }
      o++;
    }
  }
  static createElement(t, e) {
    const i = M.createElement("template");
    return i.innerHTML = t, i;
  }
}
function P(r, t, e = r, i) {
  if (t === w) return t;
  let s = i !== void 0 ? e._$Co?.[i] : e._$Cl;
  const o = B(t) ? void 0 : t._$litDirective$;
  return s?.constructor !== o && (s?._$AO?.(!1), o === void 0 ? s = void 0 : (s = new o(r), s._$AT(r, e, i)), i !== void 0 ? (e._$Co ??= [])[i] = s : e._$Cl = s), s !== void 0 && (t = P(r, s._$AS(r, t.values), s, i)), t;
}
class te {
  constructor(t, e) {
    this._$AV = [], this._$AN = void 0, this._$AD = t, this._$AM = e;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t) {
    const { el: { content: e }, parts: i } = this._$AD, s = (t?.creationScope ?? M).importNode(e, !0);
    S.currentNode = s;
    let o = S.nextNode(), n = 0, l = 0, a = i[0];
    for (; a !== void 0; ) {
      if (n === a.index) {
        let d;
        a.type === 2 ? d = new L(o, o.nextSibling, this, t) : a.type === 1 ? d = new a.ctor(o, a.name, a.strings, this, t) : a.type === 6 && (d = new ne(o, this, t)), this._$AV.push(d), a = i[++l];
      }
      n !== a?.index && (o = S.nextNode(), n++);
    }
    return S.currentNode = M, s;
  }
  p(t) {
    let e = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(t, i, e), e += i.strings.length - 2) : i._$AI(t[e])), e++;
  }
}
class L {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, e, i, s) {
    this.type = 2, this._$AH = p, this._$AN = void 0, this._$AA = t, this._$AB = e, this._$AM = i, this.options = s, this._$Cv = s?.isConnected ?? !0;
  }
  get parentNode() {
    let t = this._$AA.parentNode;
    const e = this._$AM;
    return e !== void 0 && t?.nodeType === 11 && (t = e.parentNode), t;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t, e = this) {
    t = P(this, t, e), B(t) ? t === p || t == null || t === "" ? (this._$AH !== p && this._$AR(), this._$AH = p) : t !== this._$AH && t !== w && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : Zt(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== p && B(this._$AH) ? this._$AA.nextSibling.data = t : this.T(M.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: e, _$litType$: i } = t, s = typeof i == "number" ? this._$AC(t) : (i.el === void 0 && (i.el = I.createElement(Ut(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === s) this._$AH.p(e);
    else {
      const o = new te(s, this), n = o.u(this.options);
      o.p(e), this.T(n), this._$AH = o;
    }
  }
  _$AC(t) {
    let e = _t.get(t.strings);
    return e === void 0 && _t.set(t.strings, e = new I(t)), e;
  }
  k(t) {
    it(this._$AH) || (this._$AH = [], this._$AR());
    const e = this._$AH;
    let i, s = 0;
    for (const o of t) s === e.length ? e.push(i = new L(this.O(H()), this.O(H()), this, this.options)) : i = e[s], i._$AI(o), s++;
    s < e.length && (this._$AR(i && i._$AB.nextSibling, s), e.length = s);
  }
  _$AR(t = this._$AA.nextSibling, e) {
    for (this._$AP?.(!1, !0, e); t !== this._$AB; ) {
      const i = ht(t).nextSibling;
      ht(t).remove(), t = i;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class W {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, e, i, s, o) {
    this.type = 1, this._$AH = p, this._$AN = void 0, this.element = t, this.name = e, this._$AM = s, this.options = o, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = p;
  }
  _$AI(t, e = this, i, s) {
    const o = this.strings;
    let n = !1;
    if (o === void 0) t = P(this, t, e, 0), n = !B(t) || t !== this._$AH && t !== w, n && (this._$AH = t);
    else {
      const l = t;
      let a, d;
      for (t = o[0], a = 0; a < o.length - 1; a++) d = P(this, l[i + a], e, a), d === w && (d = this._$AH[a]), n ||= !B(d) || d !== this._$AH[a], d === p ? t = p : t !== p && (t += (d ?? "") + o[a + 1]), this._$AH[a] = d;
    }
    n && !s && this.j(t);
  }
  j(t) {
    t === p ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class ee extends W {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === p ? void 0 : t;
  }
}
class ie extends W {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== p);
  }
}
class se extends W {
  constructor(t, e, i, s, o) {
    super(t, e, i, s, o), this.type = 5;
  }
  _$AI(t, e = this) {
    if ((t = P(this, t, e, 0) ?? p) === w) return;
    const i = this._$AH, s = t === p && i !== p || t.capture !== i.capture || t.once !== i.once || t.passive !== i.passive, o = t !== p && (i === p || s);
    s && this.element.removeEventListener(this.name, this, i), o && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class ne {
  constructor(t, e, i) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = e, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    P(this, t);
  }
}
const re = { I: L }, oe = et.litHtmlPolyfillSupport;
oe?.(I, L), (et.litHtmlVersions ??= []).push("3.3.3");
const ae = (r, t, e) => {
  const i = e?.renderBefore ?? t;
  let s = i._$litPart$;
  if (s === void 0) {
    const o = e?.renderBefore ?? null;
    i._$litPart$ = s = new L(t.insertBefore(H(), o), o, void 0, e ?? {});
  }
  return s._$AI(r), s;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const st = globalThis;
let R = class extends T {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t.firstChild, t;
  }
  update(t) {
    const e = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = ae(e, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return w;
  }
};
R._$litElement$ = !0, R.finalized = !0, st.litElementHydrateSupport?.({ LitElement: R });
const le = st.litElementPolyfillSupport;
le?.({ LitElement: R });
(st.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const nt = { ATTRIBUTE: 1, CHILD: 2 }, rt = (r) => (...t) => ({ _$litDirective$: r, values: t });
let ot = class {
  constructor(t) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(t, e, i) {
    this._$Ct = t, this._$AM = e, this._$Ci = i;
  }
  _$AS(t, e) {
    return this.update(t, e);
  }
  update(t, e) {
    return this.render(...e);
  }
};
/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const b = rt(class extends ot {
  constructor(r) {
    if (super(r), r.type !== nt.ATTRIBUTE || r.name !== "class" || r.strings?.length > 2) throw Error("`classMap()` can only be used in the `class` attribute and must be the only part in the attribute.");
  }
  render(r) {
    return " " + Object.keys(r).filter((t) => r[t]).join(" ") + " ";
  }
  update(r, [t]) {
    if (this.st === void 0) {
      this.st = /* @__PURE__ */ new Set(), r.strings !== void 0 && (this.nt = new Set(r.strings.join(" ").split(/\s/).filter((i) => i !== "")));
      for (const i in t) t[i] && !this.nt?.has(i) && this.st.add(i);
      return this.render(t);
    }
    const e = r.element.classList;
    for (const i of this.st) i in t || (e.remove(i), this.st.delete(i));
    for (const i in t) {
      const s = !!t[i];
      s === this.st.has(i) || this.nt?.has(i) || (s ? (e.add(i), this.st.add(i)) : (e.remove(i), this.st.delete(i)));
    }
    return w;
  }
});
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { I: ce } = re, xt = (r) => r, vt = () => document.createComment(""), O = (r, t, e) => {
  const i = r._$AA.parentNode, s = t === void 0 ? r._$AB : t._$AA;
  if (e === void 0) {
    const o = i.insertBefore(vt(), s), n = i.insertBefore(vt(), s);
    e = new ce(o, n, r, r.options);
  } else {
    const o = e._$AB.nextSibling, n = e._$AM, l = n !== r;
    if (l) {
      let a;
      e._$AQ?.(r), e._$AM = r, e._$AP !== void 0 && (a = r._$AU) !== n._$AU && e._$AP(a);
    }
    if (o !== s || l) {
      let a = e._$AA;
      for (; a !== o; ) {
        const d = xt(a).nextSibling;
        xt(i).insertBefore(a, s), a = d;
      }
    }
  }
  return e;
}, A = (r, t, e = r) => (r._$AI(t, e), r), de = {}, he = (r, t = de) => r._$AH = t, pe = (r) => r._$AH, X = (r) => {
  r._$AR(), r._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const bt = (r, t, e) => {
  const i = /* @__PURE__ */ new Map();
  for (let s = t; s <= e; s++) i.set(r[s], s);
  return i;
}, ue = rt(class extends ot {
  constructor(r) {
    if (super(r), r.type !== nt.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(r, t, e) {
    let i;
    e === void 0 ? e = t : t !== void 0 && (i = t);
    const s = [], o = [];
    let n = 0;
    for (const l of r) s[n] = i ? i(l, n) : n, o[n] = e(l, n), n++;
    return { values: o, keys: s };
  }
  render(r, t, e) {
    return this.dt(r, t, e).values;
  }
  update(r, [t, e, i]) {
    const s = pe(r), { values: o, keys: n } = this.dt(t, e, i);
    if (!Array.isArray(s)) return this.ut = n, o;
    const l = this.ut ??= [], a = [];
    let d, u, h = 0, g = s.length - 1, m = 0, _ = o.length - 1;
    for (; h <= g && m <= _; ) if (s[h] === null) h++;
    else if (s[g] === null) g--;
    else if (l[h] === n[m]) a[m] = A(s[h], o[m]), h++, m++;
    else if (l[g] === n[_]) a[_] = A(s[g], o[_]), g--, _--;
    else if (l[h] === n[_]) a[_] = A(s[h], o[_]), O(r, a[_ + 1], s[h]), h++, _--;
    else if (l[g] === n[m]) a[m] = A(s[g], o[m]), O(r, s[h], s[g]), g--, m++;
    else if (d === void 0 && (d = bt(n, m, _), u = bt(l, h, g)), d.has(l[h])) if (d.has(l[g])) {
      const v = u.get(n[m]), U = v !== void 0 ? s[v] : null;
      if (U === null) {
        const z = O(r, s[h]);
        A(z, o[m]), a[m] = z;
      } else a[m] = A(U, o[m]), O(r, s[h], U), s[v] = null;
      m++;
    } else X(s[g]), g--;
    else X(s[h]), h++;
    for (; m <= _; ) {
      const v = O(r, a[_ + 1]);
      A(v, o[m]), a[m++] = v;
    }
    for (; h <= g; ) {
      const v = s[h++];
      v !== null && X(v);
    }
    return this.ut = n, he(r, a), w;
  }
});
/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const zt = "important", ge = " !" + zt, yt = rt(class extends ot {
  constructor(r) {
    if (super(r), r.type !== nt.ATTRIBUTE || r.name !== "style" || r.strings?.length > 2) throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.");
  }
  render(r) {
    return Object.keys(r).reduce((t, e) => {
      const i = r[e];
      return i == null ? t : t + `${e = e.includes("-") ? e : e.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g, "-$&").toLowerCase()}:${i};`;
    }, "");
  }
  update(r, [t]) {
    const { style: e } = r.element;
    if (this.ft === void 0) return this.ft = new Set(Object.keys(t)), this.render(t);
    for (const i of this.ft) t[i] == null && (this.ft.delete(i), i.includes("-") ? e.removeProperty(i) : e[i] = null);
    for (const i in t) {
      const s = t[i];
      if (s != null) {
        this.ft.add(i);
        const o = typeof s == "string" && s.endsWith(ge);
        i.includes("-") || o ? e.setProperty(i, o ? s.slice(0, -11) : s, o ? zt : "") : e[i] = s;
      }
    }
    return w;
  }
}), wt = "/api/simplex/upload", me = {
  message: "simplex_message_received",
  reaction: "simplex_reaction_received",
  targets: "simplex_targets_updated",
  connection: "simplex_connection_changed",
  file: "simplex_file_received",
  group: "simplex_group_member_changed"
};
class fe {
  constructor(t, e) {
    this.hassFn = t, this.entryId = e;
  }
  get hass() {
    const t = this.hassFn();
    if (!t) throw new Error("Home Assistant not ready");
    return t;
  }
  entry() {
    return this.entryId ? { entry_id: this.entryId } : {};
  }
  async conversations() {
    return (await this.hass.connection.sendMessagePromise({
      type: "simplex/conversations",
      ...this.entry()
    })).conversations ?? [];
  }
  async history(t, e, i) {
    const s = await this.hass.connection.sendMessagePromise({
      type: "simplex/history",
      alias: t,
      limit: e,
      ...i ? { before_item_id: i } : {},
      ...this.entry()
    });
    return { messages: s.messages ?? [], hasMore: !!s.has_more };
  }
  async search(t) {
    return (await this.hass.connection.sendMessagePromise({
      type: "simplex/search",
      query: t,
      limit: 40,
      ...this.entry()
    })).results ?? [];
  }
  markRead(t, e) {
    return this.hass.callService("simplex", "mark_read", {
      alias: t,
      item_ids: e.slice(0, 50),
      ...this.entry()
    });
  }
  sendText(t, e, i) {
    return this.hass.callService("simplex", "send_message", {
      alias: t,
      message: e,
      ...i.length ? { mentions: i } : {},
      ...this.entry()
    });
  }
  sendReaction(t, e, i, s) {
    return this.hass.callService("simplex", "send_reaction", {
      alias: t,
      item_id: e,
      emoji: i,
      add: s,
      ...this.entry()
    });
  }
  /** Members of a group, best effort: the service may not return a response. */
  async groupMembers(t) {
    try {
      const e = await this.hass.callService(
        "simplex",
        "list_group_members",
        { alias: t, ...this.entry() },
        void 0,
        !1,
        !0
      ), i = /* @__PURE__ */ new Set(), s = (o) => {
        if (Array.isArray(o)) o.forEach(s);
        else if (o && typeof o == "object") {
          const n = o, l = n.name ?? n.display_name ?? n.localDisplayName;
          typeof l == "string" && l && i.add(l), Object.values(n).forEach((a) => typeof a == "object" && s(a));
        }
      };
      return s(e?.response ?? e), [...i];
    } catch {
      return [];
    }
  }
  /** The media endpoint needs a bearer token, which <img>/<audio> cannot send: use a signed path. */
  async signPath(t) {
    return (await this.hass.connection.sendMessagePromise({ type: "auth/sign_path", path: t, expires: 3600 })).path;
  }
  async upload(t, e, i, s, o) {
    const n = new FormData();
    n.append("alias", t), s && n.append("kind", s), o && n.append("duration", String(o)), this.entryId && n.append("entry_id", this.entryId), n.append("file", e, i);
    let l;
    try {
      if (typeof this.hass.fetchWithAuth == "function")
        l = await this.hass.fetchWithAuth(wt, { method: "POST", body: n });
      else {
        const d = this.hass.auth?.data?.access_token;
        l = await fetch(wt, {
          method: "POST",
          headers: d ? { Authorization: `Bearer ${d}` } : {},
          body: n
        });
      }
    } catch (d) {
      const u = String(d?.message ?? d);
      throw new Error(`Upload: ${u}`);
    }
    const a = await l.json().catch(() => ({}));
    if (!l.ok || !a.success) throw new Error(`Upload (HTTP ${l.status}): ${a.error || l.statusText || "?"}`);
    return a;
  }
  /** Subscribe to every event the UI cares about; returns one unsubscribe. */
  async subscribe(t) {
    const e = [];
    for (const [i, s] of Object.entries(me)) {
      const o = t[i];
      if (o)
        try {
          e.push(await this.hass.connection.subscribeEvents((n) => o(n.data ?? {}), s));
        } catch (n) {
          console.warn(`simplex-messenger: cannot subscribe to ${s}`, n);
        }
    }
    return () => e.forEach((i) => i());
  }
}
const _e = ["👍", "👎", "😀", "😂", "😢", "❤️", "🚀", "✅"], xe = 3;
function j(r) {
  if (r == null || r === "") return null;
  const t = typeof r == "number" ? new Date(r < 1e12 ? r * 1e3 : r) : new Date(String(r));
  return Number.isNaN(t.getTime()) ? null : t;
}
function C(r) {
  return j(r)?.getTime() ?? 0;
}
function V(r, t) {
  return r.getFullYear() === t.getFullYear() && r.getMonth() === t.getMonth() && r.getDate() === t.getDate();
}
function Y(r) {
  const t = j(r);
  return t ? `${t.getFullYear()}-${t.getMonth()}-${t.getDate()}` : "?";
}
function Dt(r, t) {
  const e = j(r);
  return e ? e.toLocaleTimeString(t, { hour: "2-digit", minute: "2-digit" }) : "";
}
function ve(r, t, e, i) {
  const s = j(r);
  if (!s) return "";
  const o = /* @__PURE__ */ new Date();
  if (V(s, o)) return e;
  const n = /* @__PURE__ */ new Date();
  if (n.setDate(o.getDate() - 1), V(s, n)) return i;
  const l = s.getFullYear() === o.getFullYear();
  return s.toLocaleDateString(t, {
    weekday: l ? "long" : void 0,
    day: "numeric",
    month: "long",
    year: l ? void 0 : "numeric"
  });
}
function $t(r, t, e) {
  const i = j(r);
  if (!i) return "";
  const s = /* @__PURE__ */ new Date();
  if (V(i, s)) return Dt(i.getTime(), t);
  const o = /* @__PURE__ */ new Date();
  return o.setDate(s.getDate() - 1), V(i, o) ? e : (s.getTime() - i.getTime()) / 864e5 < 7 ? i.toLocaleDateString(t, { weekday: "short" }) : i.toLocaleDateString(t, { day: "2-digit", month: "2-digit", year: "2-digit" });
}
function Ot(r) {
  const t = Math.max(0, Math.round(r ?? 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
function be(r) {
  return !r || r < 0 ? "" : r < 1024 ? `${r} B` : r < 1024 * 1024 ? `${(r / 1024).toFixed(0)} KB` : `${(r / 1024 / 1024).toFixed(1)} MB`;
}
function ye(r) {
  const t = r.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (!t.length) return "?";
  const e = Array.from(t[0])[0] ?? "?", i = t.length > 1 ? Array.from(t[1])[0] ?? "" : "";
  return (e + i).toUpperCase();
}
function kt(r) {
  let t = 0;
  for (let e = 0; e < r.length; e++) t = t * 31 + r.charCodeAt(e) >>> 0;
  return t % 360;
}
const we = /(@'[^']+'|@[\p{L}\p{N}_.-]+|https?:\/\/[^\s<>"')]+)/gu;
function $e(r, t) {
  const e = new Set((t ?? []).map((o) => o.toLowerCase())), i = [];
  let s = 0;
  for (const o of r.matchAll(we)) {
    const n = o.index ?? 0;
    n > s && i.push({ kind: "text", value: r.slice(s, n) });
    const l = o[0];
    if (l.startsWith("@")) {
      const a = l.startsWith("@'") ? l.slice(2, -1) : l.slice(1);
      i.push(
        e.has(a.toLowerCase()) ? { kind: "mention", value: l } : { kind: "text", value: l }
      );
    } else
      i.push({ kind: "link", value: l });
    s = n + l.length;
  }
  return s < r.length && i.push({ kind: "text", value: r.slice(s) }), i;
}
function At(r) {
  return /^[\p{L}\p{N}_.-]+$/u.test(r) ? `@${r}` : `@'${r}'`;
}
function St(r, t) {
  if (!r) return "";
  const e = r.file;
  return e?.kind === "voice" ? `🎤 ${t.voiceMessage}` : e?.kind === "image" ? `📷 ${r.text && r.text !== e.name ? r.text : t.photo}` : e ? `📎 ${r.text || e.name || t.attachment}` : (r.text ?? "").replace(/\s+/g, " ");
}
const ke = {
  title: "SimpleX",
  brand: "Private messenger",
  conversations: "Conversations",
  search: "Search",
  searchPlaceholder: "Search conversations and messages",
  filterAll: "All",
  filterUnread: "Unread",
  filterGroups: "Groups",
  noResults: "Nothing found",
  messagesFound: "Messages",
  pickTitle: "Your private conversations",
  pickText: "Select a conversation to start chatting.",
  back: "Back",
  group: "Group",
  contact: "Contact",
  online: "Bridge connected",
  offline: "Bridge disconnected",
  bridgeDown: "SimpleX bridge disconnected. Messages will not arrive until it is back.",
  loading: "Loading…",
  loadOlder: "Loading earlier messages…",
  retry: "Retry",
  emptyThread: "No message yet. Say hello 👋",
  emptyListTitle: "No conversation yet",
  emptyListText: "Add a contact from the SimpleX app on your phone (a link or QR code), then it appears here automatically.",
  notConfigured: "The SimpleX integration is not set up. Go to Settings → Devices & services → SimpleX Chat.",
  you: "You",
  today: "Today",
  yesterday: "Yesterday",
  typeMessage: "Message",
  send: "Send",
  attach: "Attach",
  photoVideo: "Photo or video",
  file: "Audio, video or image file",
  record: "Voice message",
  recording: "Recording…",
  cancelRecording: "Cancel",
  sendVoice: "Send voice message",
  micDenied: "Microphone blocked. Allow it for Home Assistant (Android: Settings › Apps › Home Assistant › Permissions › Microphone).",
  micFallback: "Live recording needs HTTPS. Pick a voice recording from your phone instead.",
  micUnsupported: "No usable microphone or recording not supported by this browser.",
  voiceMessage: "Voice message",
  photo: "Photo",
  attachment: "Attachment",
  transferring: "Transfer in progress…",
  download: "Download",
  react: "React",
  copy: "Copy",
  copied: "Copied",
  edited: "edited",
  newMessages: "New messages",
  scrollDown: "Latest messages",
  sendFailed: "Not sent",
  sending: "Sending…",
  uploading: "Sending…",
  mention: "Mention",
  members: "Members",
  close: "Close",
  speed: "Playback speed",
  audioError: "This browser cannot play this audio.",
  play: "Play",
  pause: "Pause",
  reactionsLimit: "Reactions are limited to 3 per message.",
  mentionedYou: "mentioned you",
  clearSearch: "Clear",
  settings: "Status",
  connected: "Connected",
  contactsCount: "{n} conversations"
}, Ae = {
  title: "SimpleX",
  brand: "Messagerie privée",
  conversations: "Conversations",
  search: "Rechercher",
  searchPlaceholder: "Rechercher une conversation ou un message",
  filterAll: "Toutes",
  filterUnread: "Non lues",
  filterGroups: "Groupes",
  noResults: "Aucun résultat",
  messagesFound: "Messages",
  pickTitle: "Vos conversations privées",
  pickText: "Sélectionnez une conversation pour commencer à discuter.",
  back: "Retour",
  group: "Groupe",
  contact: "Contact",
  online: "Pont connecté",
  offline: "Pont déconnecté",
  bridgeDown: "Le pont SimpleX est déconnecté. Les messages n'arriveront pas tant qu'il ne sera pas revenu.",
  loading: "Chargement…",
  loadOlder: "Chargement des messages précédents…",
  retry: "Réessayer",
  emptyThread: "Aucun message pour l'instant. Dites bonjour 👋",
  emptyListTitle: "Aucune conversation",
  emptyListText: "Ajoutez un contact depuis l'application SimpleX de votre téléphone (lien ou QR code) : il apparaîtra ici automatiquement.",
  notConfigured: "L'intégration SimpleX n'est pas configurée. Allez dans Paramètres → Appareils et services → SimpleX Chat.",
  you: "Vous",
  today: "Aujourd'hui",
  yesterday: "Hier",
  typeMessage: "Message",
  send: "Envoyer",
  attach: "Joindre",
  photoVideo: "Photo ou vidéo",
  file: "Fichier audio, vidéo ou image",
  record: "Message vocal",
  recording: "Enregistrement…",
  cancelRecording: "Annuler",
  sendVoice: "Envoyer le message vocal",
  micDenied: "Micro bloqué. Autorisez-le pour Home Assistant (Android : Paramètres › Applications › Home Assistant › Autorisations › Micro).",
  micFallback: "L'enregistrement direct exige HTTPS. Choisissez à la place un enregistrement vocal de votre téléphone.",
  micUnsupported: "Aucun micro utilisable ou enregistrement non pris en charge par ce navigateur.",
  voiceMessage: "Message vocal",
  photo: "Photo",
  attachment: "Pièce jointe",
  transferring: "Transfert en cours…",
  download: "Télécharger",
  react: "Réagir",
  copy: "Copier",
  copied: "Copié",
  edited: "modifié",
  newMessages: "Nouveaux messages",
  scrollDown: "Derniers messages",
  sendFailed: "Non envoyé",
  sending: "Envoi…",
  uploading: "Envoi…",
  mention: "Mentionner",
  members: "Membres",
  close: "Fermer",
  speed: "Vitesse de lecture",
  audioError: "Ce navigateur ne peut pas lire cet audio.",
  play: "Lecture",
  pause: "Pause",
  reactionsLimit: "Les réactions sont limitées à 3 par message.",
  mentionedYou: "vous a mentionné",
  clearSearch: "Effacer",
  settings: "État",
  connected: "Connecté",
  contactsCount: "{n} conversations"
};
function Se(r) {
  return (r ?? "en").toLowerCase().startsWith("fr") ? Ae : ke;
}
const Me = Et`
  :host {
    /* Design tokens: they follow the Home Assistant theme (light or dark). */
    --sx-accent: #1f8f6b;
    --sx-bg: var(--card-background-color, #ffffff);
    --sx-surface: var(--secondary-background-color, #f2f4f6);
    --sx-text: var(--primary-text-color, #1b2733);
    --sx-muted: var(--secondary-text-color, #5d6b78);
    --sx-line: var(--divider-color, rgba(0, 0, 0, 0.12));
    --sx-chat-bg: color-mix(in srgb, var(--sx-surface) 78%, var(--sx-bg));
    --sx-in-bg: var(--sx-bg);
    --sx-in-text: var(--sx-text);
    --sx-out-bg: color-mix(in srgb, var(--sx-accent) 80%, #000);
    --sx-out-text: #ffffff;
    --sx-danger: #d23f3f;
    --sx-radius: 18px;
    --sx-list-w: 360px;

    display: block;
    height: 100%;
    min-height: 480px;
    color: var(--sx-text);
    font-family: var(--paper-font-body1_-_font-family, Roboto, "Segoe UI", system-ui, sans-serif);
    font-size: 15px;
    line-height: 1.35;
    -webkit-tap-highlight-color: transparent;
  }
  :host([dark]) {
    --sx-in-bg: color-mix(in srgb, var(--sx-surface) 85%, #fff);
    --sx-chat-bg: color-mix(in srgb, var(--sx-bg) 88%, #000);
    --sx-out-bg: color-mix(in srgb, var(--sx-accent) 62%, #000);
  }

  * {
    box-sizing: border-box;
  }
  button {
    font: inherit;
    color: inherit;
  }
  button:focus-visible,
  input:focus-visible,
  textarea:focus-visible,
  [tabindex]:focus-visible {
    outline: 2px solid var(--sx-accent);
    outline-offset: 2px;
  }
  .icon-btn {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: var(--sx-muted);
    transition: background 0.15s, color 0.15s;
  }
  .icon-btn:hover {
    background: color-mix(in srgb, var(--sx-text) 8%, transparent);
    color: var(--sx-text);
  }
  .icon-btn:focus-visible {
    outline: 2px solid var(--sx-accent);
  }
  .icon-btn svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .icon-btn.fill svg {
    fill: currentColor;
    stroke: none;
  }

  /* ---------- shell & responsive panes ---------- */
  .app {
    position: relative;
    display: grid;
    grid-template-columns: var(--sx-list-w) minmax(0, 1fr);
    height: 100%;
    overflow: hidden;
    background: var(--sx-bg);
    border-radius: var(--ha-card-border-radius, 14px);
    border: 1px solid var(--sx-line);
  }
  .app[data-layout="medium"] {
    --sx-list-w: 300px;
  }
  .app[data-layout="narrow"] {
    display: block;
    border-radius: 12px;
  }
  .list,
  .thread {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--sx-bg);
  }
  .list {
    border-right: 1px solid var(--sx-line);
  }
  .thread {
    position: relative;
    background: var(--sx-chat-bg);
  }
  .app[data-layout="narrow"] .list,
  .app[data-layout="narrow"] .thread {
    position: absolute;
    inset: 0;
    border: 0;
    transition: transform 0.24s ease, visibility 0.24s;
  }
  .app[data-layout="narrow"] .thread {
    transform: translateX(100%);
    visibility: hidden;
  }
  .app[data-layout="narrow"][data-view="thread"] .thread {
    transform: none;
    visibility: visible;
  }
  .app[data-layout="narrow"][data-view="thread"] .list {
    transform: translateX(-24%);
    visibility: hidden;
  }

  /* ---------- conversation list ---------- */
  .list-head {
    flex: none;
    padding: 14px 16px 8px;
    display: grid;
    gap: 10px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .brand-mark {
    width: 34px;
    height: 34px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    color: #fff;
    background: linear-gradient(145deg, var(--sx-accent), color-mix(in srgb, var(--sx-accent) 60%, #000));
  }
  .brand-mark svg {
    width: 19px;
    height: 19px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .brand-text {
    flex: 1;
    min-width: 0;
  }
  .brand-name {
    font-size: 19px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.1;
  }
  .brand-sub {
    font-size: 12px;
    color: var(--sx-muted);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--sx-muted);
    flex: none;
  }
  .dot.on {
    background: #2fb872;
  }
  .dot.off {
    background: var(--sx-danger);
  }
  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 6px 0 12px;
    border-radius: 999px;
    background: var(--sx-surface);
    border: 1px solid transparent;
  }
  .search:focus-within {
    border-color: var(--sx-accent);
  }
  .search svg {
    width: 18px;
    height: 18px;
    flex: none;
    fill: none;
    stroke: var(--sx-muted);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .search input {
    all: unset;
    flex: 1;
    min-width: 0;
    font-size: 16px;
    color: var(--sx-text);
  }
  .search input::placeholder {
    color: var(--sx-muted);
  }
  .search .icon-btn {
    width: 30px;
    height: 30px;
  }
  .search .icon-btn svg {
    width: 16px;
    height: 16px;
    stroke: currentColor;
  }
  .chips {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    scrollbar-width: none;
    padding-bottom: 2px;
  }
  .chips::-webkit-scrollbar {
    display: none;
  }
  .chip {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    flex: none;
    padding: 6px 14px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
    color: var(--sx-muted);
    background: var(--sx-surface);
  }
  .chip[aria-pressed="true"] {
    color: #fff;
    background: var(--sx-out-bg);
  }
  .chip:focus-visible {
    outline: 2px solid var(--sx-accent);
    outline-offset: 2px;
  }
  .rows {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    padding: 4px 0 8px;
  }
  .section-title {
    padding: 10px 16px 4px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--sx-muted);
  }
  .row {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr) auto;
    column-gap: 12px;
    align-items: center;
    width: 100%;
    padding: 9px 16px;
    min-height: 66px;
    transition: background 0.12s;
  }
  .row:hover {
    background: color-mix(in srgb, var(--sx-text) 5%, transparent);
  }
  .row[aria-current="true"] {
    background: color-mix(in srgb, var(--sx-accent) 14%, transparent);
  }
  .row:focus-visible {
    outline: 2px solid var(--sx-accent);
    outline-offset: -2px;
  }
  .avatar {
    position: relative;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #fff;
    font-weight: 600;
    font-size: 17px;
    letter-spacing: 0.02em;
    flex: none;
    user-select: none;
  }
  .avatar.sm {
    width: 32px;
    height: 32px;
    font-size: 12px;
  }
  .avatar .gbadge {
    position: absolute;
    right: -3px;
    bottom: -3px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--sx-bg);
    color: var(--sx-muted);
  }
  .avatar .gbadge svg {
    width: 12px;
    height: 12px;
    fill: currentColor;
  }
  .row-main {
    min-width: 0;
    display: grid;
    gap: 2px;
  }
  .row-top {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }
  .row-name {
    flex: 1;
    min-width: 0;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .row-time {
    flex: none;
    font-size: 12px;
    color: var(--sx-muted);
  }
  .row.unread .row-time {
    color: var(--sx-accent);
    font-weight: 600;
  }
  .row-bottom {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .row-preview {
    flex: 1;
    min-width: 0;
    font-size: 14px;
    color: var(--sx-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .row.unread .row-preview {
    color: var(--sx-text);
    font-weight: 500;
  }
  .badge {
    flex: none;
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    background: var(--sx-out-bg);
    color: #fff;
    font-size: 12px;
    font-weight: 700;
  }
  .row-end {
    display: grid;
    justify-items: end;
    gap: 4px;
    align-self: stretch;
    padding: 2px 0;
  }
  .hit {
    display: block;
    padding-top: 2px;
  }
  mark {
    background: color-mix(in srgb, var(--sx-accent) 30%, transparent);
    color: inherit;
    border-radius: 3px;
    padding: 0 1px;
  }
  .empty {
    display: grid;
    justify-items: center;
    gap: 8px;
    padding: 40px 28px;
    text-align: center;
    color: var(--sx-muted);
  }
  .empty strong {
    color: var(--sx-text);
    font-size: 16px;
  }
  .empty .big {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--sx-surface);
    color: var(--sx-accent);
  }
  .empty .big svg {
    width: 32px;
    height: 32px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .skeleton {
    display: grid;
    gap: 14px;
    padding: 14px 16px;
  }
  .sk-row {
    display: grid;
    grid-template-columns: 48px 1fr;
    gap: 12px;
    align-items: center;
  }
  .sk-circle,
  .sk-line {
    background: linear-gradient(90deg, var(--sx-surface), color-mix(in srgb, var(--sx-surface) 55%, var(--sx-bg)), var(--sx-surface));
    background-size: 200% 100%;
    animation: shimmer 1.4s linear infinite;
  }
  .sk-circle {
    width: 48px;
    height: 48px;
    border-radius: 50%;
  }
  .sk-line {
    height: 12px;
    border-radius: 6px;
    margin: 4px 0;
  }
  @keyframes shimmer {
    to {
      background-position: -200% 0;
    }
  }

  /* ---------- thread ---------- */
  .thread-head {
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 60px;
    padding: 8px 12px 8px 8px;
    background: var(--sx-bg);
    border-bottom: 1px solid var(--sx-line);
  }
  .app:not([data-layout="narrow"]) .thread-head .back {
    display: none;
  }
  .thread-head .avatar {
    width: 40px;
    height: 40px;
    font-size: 15px;
  }
  .head-main {
    flex: 1;
    min-width: 0;
  }
  .head-name {
    font-weight: 650;
    font-size: 16px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .head-sub {
    font-size: 12px;
    color: var(--sx-muted);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .banner {
    flex: none;
    padding: 8px 14px;
    font-size: 13px;
    background: color-mix(in srgb, var(--sx-danger) 14%, var(--sx-bg));
    color: var(--sx-text);
    border-bottom: 1px solid color-mix(in srgb, var(--sx-danger) 35%, transparent);
  }
  .banner button {
    all: unset;
    cursor: pointer;
    text-decoration: underline;
    margin-left: 8px;
  }
  .messages {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    padding: 10px 12px 12px;
    display: flex;
    flex-direction: column;
  }
  .app[data-layout="wide"] .messages {
    padding-inline: 8%;
  }
  .day {
    align-self: center;
    margin: 12px 0 8px;
    padding: 3px 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 500;
    color: var(--sx-muted);
    background: color-mix(in srgb, var(--sx-bg) 80%, transparent);
    border: 1px solid var(--sx-line);
  }
  .loader {
    align-self: center;
    font-size: 12px;
    color: var(--sx-muted);
    padding: 6px;
  }
  .msg {
    position: relative;
    display: flex;
    align-items: flex-end;
    gap: 8px;
    margin-top: 2px;
    max-width: 100%;
  }
  .msg.first {
    margin-top: 10px;
  }
  .msg.out {
    justify-content: flex-end;
  }
  .msg.has-reactions {
    margin-bottom: 14px;
  }
  .gutter {
    width: 32px;
    flex: none;
  }
  .stack {
    position: relative;
    max-width: min(78%, 560px);
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .app[data-layout="narrow"] .stack {
    max-width: 86%;
  }
  .msg.out .stack {
    align-items: flex-end;
  }
  .bubble {
    position: relative;
    padding: 7px 11px 6px;
    border-radius: var(--sx-radius);
    background: var(--sx-in-bg);
    color: var(--sx-in-text);
    box-shadow: 0 1px 1px rgba(0, 0, 0, 0.08);
    overflow-wrap: anywhere;
    word-break: break-word;
    cursor: pointer;
    max-width: 100%;
  }
  .out .bubble {
    background: var(--sx-out-bg);
    color: var(--sx-out-text);
    --sx-voice-btn: rgba(255, 255, 255, 0.92);
    --sx-voice-btn-fg: var(--sx-out-bg);
  }
  .in .bubble {
    --sx-voice-btn: var(--sx-accent);
    --sx-voice-btn-fg: #fff;
  }
  .msg.in.first .bubble {
    border-top-left-radius: 6px;
  }
  .msg.out.first .bubble {
    border-top-right-radius: 6px;
  }
  .msg.in:not(.first) .bubble {
    border-top-left-radius: 6px;
  }
  .msg.out:not(.first) .bubble {
    border-top-right-radius: 6px;
  }
  .msg.in:not(.last) .bubble {
    border-bottom-left-radius: 6px;
  }
  .msg.out:not(.last) .bubble {
    border-bottom-right-radius: 6px;
  }
  .bubble.mentioned {
    box-shadow: 0 0 0 2px var(--sx-accent), 0 1px 1px rgba(0, 0, 0, 0.08);
  }
  .bubble.failed {
    opacity: 0.7;
    box-shadow: 0 0 0 2px var(--sx-danger);
  }
  .sender {
    font-size: 13px;
    font-weight: 650;
    margin-bottom: 1px;
  }
  .text {
    white-space: pre-wrap;
  }
  .text a {
    color: inherit;
    text-decoration: underline;
  }
  .mention {
    font-weight: 650;
    padding: 0 3px;
    border-radius: 5px;
    background: color-mix(in srgb, currentColor 16%, transparent);
  }
  .foot {
    float: right;
    margin: 6px 0 -2px 10px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    line-height: 1;
    opacity: 0.72;
    user-select: none;
  }
  .foot.block {
    float: none;
    display: flex;
    justify-content: flex-end;
    margin: 4px 0 0;
  }
  .ticks {
    display: inline-flex;
  }
  .ticks svg {
    width: 15px;
    height: 11px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .ticks.read {
    color: #9fe7ff;
    opacity: 1;
  }
  .media {
    display: block;
    max-width: 100%;
    border-radius: 12px;
    margin: 1px 0 4px;
    background: color-mix(in srgb, currentColor 10%, transparent);
  }
  img.media {
    max-height: 320px;
    min-width: 120px;
    object-fit: cover;
    cursor: zoom-in;
  }
  video.media {
    max-height: 320px;
    width: 100%;
  }
  .filechip {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: min(220px, 60vw);
    padding: 4px 0;
    color: inherit;
    text-decoration: none;
  }
  .filechip .ficon {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    background: color-mix(in srgb, currentColor 14%, transparent);
    flex: none;
  }
  .filechip svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .filechip .fname {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .filechip .fmeta {
    font-size: 12px;
    opacity: 0.75;
  }
  .reactions {
    position: absolute;
    bottom: -13px;
    display: flex;
    gap: 4px;
    z-index: 1;
  }
  .msg.out .reactions {
    right: 10px;
  }
  .msg.in .reactions {
    left: 10px;
  }
  .reaction {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    height: 24px;
    padding: 0 7px;
    border-radius: 12px;
    font-size: 13px;
    background: var(--sx-bg);
    color: var(--sx-text);
    border: 1px solid var(--sx-line);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
  }
  .reaction.mine {
    border-color: var(--sx-accent);
    background: color-mix(in srgb, var(--sx-accent) 20%, var(--sx-bg));
  }
  .reaction small {
    font-size: 11px;
    font-weight: 600;
  }
  .reaction:focus-visible {
    outline: 2px solid var(--sx-accent);
  }
  .actions {
    position: absolute;
    bottom: calc(100% + 4px);
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: 999px;
    background: var(--sx-bg);
    border: 1px solid var(--sx-line);
    box-shadow: 0 6px 22px rgba(0, 0, 0, 0.25);
    animation: pop 0.12s ease-out;
  }
  .msg.out .actions {
    right: 0;
  }
  .msg.in .actions {
    left: 0;
  }
  .actions button {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    font-size: 21px;
    line-height: 1;
  }
  .actions button:hover,
  .actions button.on {
    background: color-mix(in srgb, var(--sx-accent) 20%, transparent);
  }
  .actions button:focus-visible {
    outline: 2px solid var(--sx-accent);
  }
  .actions .sep {
    width: 1px;
    height: 22px;
    background: var(--sx-line);
    margin: 0 2px;
  }
  .actions button.copy {
    font-size: 14px;
    width: auto;
    padding: 0 10px;
    border-radius: 999px;
    color: var(--sx-text);
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.92) translateY(4px);
    }
  }
  .thread-empty {
    margin: auto;
    padding: 24px;
    text-align: center;
    color: var(--sx-muted);
  }
  .fab {
    position: absolute;
    right: 16px;
    bottom: 84px;
    z-index: 4;
    all: unset;
    cursor: pointer;
    box-sizing: border-box;
    min-width: 42px;
    height: 42px;
    padding: 0 10px;
    border-radius: 21px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    justify-content: center;
    background: var(--sx-bg);
    color: var(--sx-text);
    border: 1px solid var(--sx-line);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
    font-size: 13px;
    font-weight: 600;
  }
  .fab svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .fab .badge {
    height: 20px;
  }
  .fab:focus-visible {
    outline: 2px solid var(--sx-accent);
  }

  /* ---------- composer ---------- */
  .composer {
    position: relative;
    flex: none;
    display: flex;
    align-items: flex-end;
    gap: 6px;
    padding: 8px 10px calc(8px + var(--sx-bottom-offset, 0px) + env(safe-area-inset-bottom, 0px));
    background: var(--sx-bg);
    border-top: 1px solid var(--sx-line);
  }
  .field {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: flex-end;
    border-radius: 22px;
    background: var(--sx-surface);
    border: 1px solid transparent;
    padding: 2px 4px 2px 14px;
  }
  .field:focus-within {
    border-color: var(--sx-accent);
  }
  .field textarea {
    all: unset;
    flex: 1;
    min-width: 0;
    box-sizing: border-box;
    max-height: 140px;
    min-height: 24px;
    padding: 9px 0;
    font-size: 16px;
    line-height: 1.35;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    overflow-y: auto;
    color: var(--sx-text);
    caret-color: var(--sx-accent);
  }
  .field textarea::placeholder {
    color: var(--sx-muted);
  }
  .send {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--sx-out-bg);
    color: #fff;
    transition: transform 0.12s;
  }
  .send:active {
    transform: scale(0.94);
  }
  .send:focus-visible {
    outline: 2px solid var(--sx-accent);
    outline-offset: 2px;
  }
  .send svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .rec {
    flex: 1;
    min-width: 0;
    height: 44px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 6px;
  }
  .rec .pulse {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--sx-danger);
    animation: pulse 1s ease-in-out infinite;
  }
  .rec .timer {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
  .rec .hint {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    color: var(--sx-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  @keyframes pulse {
    50% {
      opacity: 0.25;
      transform: scale(0.8);
    }
  }
  .menu {
    position: absolute;
    left: 10px;
    bottom: calc(100% + 6px);
    z-index: 6;
    display: grid;
    padding: 6px;
    min-width: 220px;
    border-radius: 14px;
    background: var(--sx-bg);
    border: 1px solid var(--sx-line);
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
    animation: pop 0.12s ease-out;
  }
  .menu button {
    all: unset;
    cursor: pointer;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 10px;
  }
  .menu button:hover {
    background: var(--sx-surface);
  }
  .menu button:focus-visible {
    outline: 2px solid var(--sx-accent);
  }
  .menu svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: var(--sx-accent);
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .mentions {
    position: absolute;
    left: 10px;
    right: 10px;
    bottom: calc(100% + 6px);
    z-index: 6;
    max-height: 220px;
    overflow-y: auto;
    border-radius: 14px;
    background: var(--sx-bg);
    border: 1px solid var(--sx-line);
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
    padding: 4px;
  }
  .mentions button {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 10px;
    border-radius: 10px;
  }
  .mentions button:hover,
  .mentions button[aria-selected="true"] {
    background: color-mix(in srgb, var(--sx-accent) 16%, transparent);
  }

  /* ---------- overlays ---------- */
  .placeholder {
    margin: auto;
    display: grid;
    justify-items: center;
    gap: 6px;
    padding: 24px;
    text-align: center;
    color: var(--sx-muted);
  }
  .placeholder .big {
    width: 84px;
    height: 84px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--sx-bg);
    color: var(--sx-accent);
    border: 1px solid var(--sx-line);
    margin-bottom: 6px;
  }
  .placeholder .big svg {
    width: 40px;
    height: 40px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .placeholder strong {
    color: var(--sx-text);
    font-size: 18px;
  }
  .app[data-layout="narrow"] .thread > .placeholder {
    display: none;
  }
  .lightbox {
    position: absolute;
    inset: 0;
    z-index: 20;
    display: grid;
    place-items: center;
    padding: 20px;
    background: rgba(0, 0, 0, 0.88);
    animation: fade 0.15s;
  }
  .lightbox img {
    max-width: 100%;
    max-height: 100%;
    border-radius: 8px;
    object-fit: contain;
  }
  .lightbox .icon-btn {
    position: absolute;
    top: 12px;
    right: 12px;
    color: #fff;
    background: rgba(255, 255, 255, 0.14);
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  .toast {
    position: absolute;
    left: 50%;
    bottom: 90px;
    transform: translateX(-50%);
    z-index: 30;
    max-width: 90%;
    padding: 10px 16px;
    border-radius: 12px;
    background: #20262c;
    color: #fff;
    font-size: 14px;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
    animation: pop 0.15s ease-out;
  }
  .toast.error {
    background: #8c2a2a;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
`, Nt = 32, Z = [1, 1.5, 2];
let E = null;
function Ce(r) {
  let t = 2166136261;
  for (let i = 0; i < r.length; i++) t = Math.imul(t ^ r.charCodeAt(i), 16777619);
  const e = [];
  for (let i = 0; i < Nt; i++)
    t = Math.imul(t ^ t >>> 13, 1274126177) >>> 0, e.push(0.28 + t % 1e3 / 1e3 * 0.72);
  return e;
}
class Ee extends R {
  constructor() {
    super(...arguments), this.src = "", this.duration = 0, this.labelPlay = "Play", this.labelPause = "Pause", this.labelSpeed = "Speed", this.labelError = "Cannot play this audio", this._playing = !1, this._time = 0, this._total = 0, this._rate = 1, this._error = !1, this._bars = [];
  }
  static {
    this.properties = {
      src: {},
      duration: { type: Number },
      labelPlay: { attribute: "label-play" },
      labelPause: { attribute: "label-pause" },
      labelSpeed: { attribute: "label-speed" },
      labelError: { attribute: "label-error" },
      _playing: { state: !0 },
      _time: { state: !0 },
      _total: { state: !0 },
      _rate: { state: !0 },
      _error: { state: !0 }
    };
  }
  static {
    this.styles = Et`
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
  }
  willUpdate(t) {
    t.has("src") && (this._bars = Ce(this.src || "x"), this._teardown());
  }
  disconnectedCallback() {
    this._teardown(), super.disconnectedCallback();
  }
  _teardown() {
    this._audio && (this._audio.pause(), this._audio.src = "", this._audio = void 0), this._playing = !1, this._time = 0, E === this && (E = null);
  }
  _ensure() {
    if (this._audio) return this._audio;
    const t = new Audio();
    return t.preload = "metadata", t.src = this.src, t.playbackRate = this._rate, t.addEventListener("timeupdate", () => this._time = t.currentTime), t.addEventListener("loadedmetadata", () => {
      Number.isFinite(t.duration) && t.duration > 0 && (this._total = t.duration);
    }), t.addEventListener("ended", () => {
      this._playing = !1, this._time = 0;
    }), t.addEventListener("pause", () => this._playing = !1), t.addEventListener("play", () => this._playing = !0), t.addEventListener("error", () => {
      this._error = !0, this._playing = !1;
    }), this._audio = t, t;
  }
  async _toggle() {
    const t = this._ensure();
    if (this._playing) {
      t.pause();
      return;
    }
    E && E !== this && E._audio?.pause(), E = this, this._error = !1;
    try {
      await t.play();
    } catch {
      this._error = !0;
    }
  }
  _seek(t) {
    const e = t.currentTarget.getBoundingClientRect(), i = Math.min(1, Math.max(0, (t.clientX - e.left) / e.width)), s = this._ensure(), o = this._total || this.duration || s.duration || 0;
    o > 0 && (s.currentTime = i * o, this._time = s.currentTime);
  }
  _cycleRate() {
    const t = Z[(Z.indexOf(this._rate) + 1) % Z.length];
    this._rate = t, this._audio && (this._audio.playbackRate = t);
  }
  render() {
    const t = this._total || this.duration || 0, e = t > 0 ? Math.min(1, this._time / t) : 0, i = Math.round(e * Nt), s = this._playing || this._time > 0 ? this._time : t;
    return c`
      <div class="row">
        <button
          type="button"
          @click=${this._toggle}
          aria-label=${this._playing ? this.labelPause : this.labelPlay}
        >
          ${this._playing ? c`<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>` : c`<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>`}
        </button>
        <div
          class="wave"
          role="slider"
          aria-valuemin="0"
          aria-valuemax=${Math.round(t)}
          aria-valuenow=${Math.round(this._time)}
          @pointerdown=${this._seek}
        >
          ${this._bars.map(
      (o, n) => c`<span class="bar ${n < i ? "on" : ""}" style="height:${Math.round(o * 100)}%"></span>`
    )}
        </div>
        <div class="meta">
          <span>${Ot(s)}</span>
          <button class="rate" type="button" @click=${this._cycleRate} aria-label=${this.labelSpeed}>
            ${this._rate}×
          </button>
        </div>
      </div>
      ${this._error ? c`<div class="err" role="alert">⚠︎ ${this.labelError}</div>` : ""}
    `;
  }
}
customElements.get("sx-voice-player") || customElements.define("sx-voice-player", Ee);
const Te = "binary_sensor.simplex_chat_connection", Re = 300, Mt = "simplex-messenger:last", x = {
  chat: c`<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12Z" /></svg>`,
  search: c`<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>`,
  close: c`<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>`,
  back: c`<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg>`,
  attach: c`<svg viewBox="0 0 24 24"><path d="m21 11-8.6 8.6a5 5 0 0 1-7-7l9-9a3.4 3.4 0 0 1 4.8 4.8l-9 9a1.8 1.8 0 0 1-2.6-2.6L15 6.5" /></svg>`,
  mic: c`<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>`,
  send: c`<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" /></svg>`,
  trash: c`<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>`,
  image: c`<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="m21 16-5-5-9 9" /></svg>`,
  file: c`<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5" /></svg>`,
  down: c`<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>`,
  check: c`<svg viewBox="0 0 16 12"><path d="m1.5 6.5 3.2 3.2L11 2" /></svg>`,
  check2: c`<svg viewBox="0 0 16 12"><path d="m1 6.5 3.2 3.2L10.5 2M7 8.6l1 1L14.8 2" /></svg>`,
  clock: c`<svg viewBox="0 0 16 12"><circle cx="8" cy="6" r="4.2" /><path d="M8 3.8V6l1.5 1" /></svg>`,
  group: c`<svg viewBox="0 0 24 24"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7 0a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4ZM9 13c-3 0-6 1.5-6 4v2h12v-2c0-2.5-3-4-6-4Zm7 .5c-.5 0-1 0-1.5.2 1.2.9 2 2.1 2 3.800V19h5v-1.800c0-2-2.500-3.700-5.500-3.700Z" /></svg>`
};
function Pe(r) {
  return typeof r == "string" ? r : "";
}
class Le extends R {
  constructor() {
    super(...arguments), this._convs = [], this._convsState = "loading", this._convsError = "", this._active = null, this._layout = "wide", this._query = "", this._hits = null, this._filter = "all", this._selected = null, this._menu = !1, this._lightbox = null, this._toast = null, this._rec = null, this._stick = !0, this._newCount = 0, this._mentionList = [], this._tick = 0, this._threads = /* @__PURE__ */ new Map(), this._drafts = /* @__PURE__ */ new Map(), this._draftMentions = /* @__PURE__ */ new Map(), this._members = /* @__PURE__ */ new Map(), this._reacts = /* @__PURE__ */ new Map(), this._subscribing = !1, this._pendingSeq = 0, this._recChunks = [], this._recCancelled = !1, this._recMime = "", this._mentionAt = -1, this._mentionIdx = 0, this._loadingOlder = !1, this._readInFlight = /* @__PURE__ */ new Set(), this._boundPop = () => this._syncFromLocation(), this._boundKey = (t) => this._onGlobalKey(t), this._boundVis = () => this._fit(), this._signed = /* @__PURE__ */ new Map(), this._signing = /* @__PURE__ */ new Set();
  }
  static {
    this.styles = Me;
  }
  static {
    this.properties = {
      hass: { attribute: !1 },
      _config: { state: !0 },
      _convs: { state: !0 },
      _convsState: { state: !0 },
      _active: { state: !0 },
      _layout: { state: !0 },
      _query: { state: !0 },
      _hits: { state: !0 },
      _filter: { state: !0 },
      _selected: { state: !0 },
      _menu: { state: !0 },
      _lightbox: { state: !0 },
      _toast: { state: !0 },
      _rec: { state: !0 },
      _stick: { state: !0 },
      _newCount: { state: !0 },
      _mentionList: { state: !0 },
      _tick: { state: !0 }
    };
  }
  // ------------------------------------------------------------------
  // Lovelace card contract
  // ------------------------------------------------------------------
  static getStubConfig() {
    return { show_search: !0, history_limit: 50, auto_mark_read: !0 };
  }
  static async getConfigElement() {
    return document.createElement("simplex-messenger-card-editor");
  }
  setConfig(t) {
    this._config = {
      show_search: !0,
      show_branding: !0,
      history_limit: 50,
      auto_mark_read: !0,
      ...t
    }, this._api = new fe(() => this.hass, this._config.entry_id), this._config.accent_color ? this.style.setProperty("--sx-accent", this._config.accent_color) : this.style.removeProperty("--sx-accent");
    const e = Number(this._config.bottom_offset);
    Number.isFinite(e) && e > 0 ? this.style.setProperty("--sx-bottom-offset", `${Math.min(e, 300)}px`) : this.style.removeProperty("--sx-bottom-offset");
  }
  getCardSize() {
    return 10;
  }
  getGridOptions() {
    return { columns: 12, rows: 10, min_columns: 6, min_rows: 6 };
  }
  get t() {
    return Se(this.hass?.locale?.language ?? this.hass?.language);
  }
  get _lang() {
    return this.hass?.locale?.language ?? this.hass?.language;
  }
  // ------------------------------------------------------------------
  // Lifecycle
  // ------------------------------------------------------------------
  connectedCallback() {
    super.connectedCallback(), this._ro = new ResizeObserver(() => this._fit()), this._ro.observe(this), window.addEventListener("popstate", this._boundPop), window.addEventListener("hashchange", this._boundPop), window.addEventListener("resize", this._boundVis), window.visualViewport?.addEventListener("resize", this._boundVis), document.addEventListener("keydown", this._boundKey), this._clockTimer = window.setInterval(() => this._tick = Date.now(), 6e4), this.hass && this._start();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._ro?.disconnect(), window.removeEventListener("popstate", this._boundPop), window.removeEventListener("hashchange", this._boundPop), window.removeEventListener("resize", this._boundVis), window.visualViewport?.removeEventListener("resize", this._boundVis), document.removeEventListener("keydown", this._boundKey), window.clearInterval(this._clockTimer), this._unsub?.(), this._unsub = void 0, this._cancelRecording(!0);
  }
  willUpdate(t) {
    if (t.has("hass") && this.hass) {
      const e = this.hass.connection;
      e !== this._lastHassConnection && (this._lastHassConnection = e, this.isConnected && this._start());
    }
  }
  updated(t) {
    const e = !!(this.hass?.themes?.darkMode ?? window.matchMedia?.("(prefers-color-scheme: dark)").matches);
    this.toggleAttribute("dark", e), (t.has("_active") || t.has("_layout")) && this._fit();
  }
  firstUpdated() {
    this._fit();
  }
  async _start() {
    if (!(!this._api || this._subscribing)) {
      this._subscribing = !0;
      try {
        this._unsub?.(), this._unsub = await this._api.subscribe({
          message: (t) => this._onMessage(t),
          reaction: (t) => this._onReaction(t),
          targets: () => void this._loadConversations(),
          connection: () => this._tick = Date.now(),
          file: (t) => this._onFile(t),
          group: (t) => this._onGroupChange(t)
        });
      } finally {
        this._subscribing = !1;
      }
      await this._loadConversations(), this._syncFromLocation();
    }
  }
  /** Size the card to the viewport (also when the phone keyboard opens). */
  _fit() {
    const t = this.clientWidth || this.getBoundingClientRect().width, e = t >= 880 ? "wide" : t >= 560 ? "medium" : "narrow";
    e !== this._layout && (this._layout = e);
    const i = this._config;
    if (i?.height) {
      this.style.height = /^\d+$/.test(i.height) ? `${i.height}px` : i.height;
      return;
    }
    const s = this.getBoundingClientRect().top, o = window.visualViewport?.height ?? window.innerHeight, n = Math.max(480, Math.round(o - Math.max(0, s) - 8));
    this.style.height = `${n}px`;
  }
  // ------------------------------------------------------------------
  // Data
  // ------------------------------------------------------------------
  async _loadConversations() {
    if (this._api)
      try {
        const t = await this._api.conversations();
        this._convs = t, this._convsState = "ready";
      } catch (t) {
        this._convsState = "error", this._convsError = t?.message ?? String(t);
      }
  }
  _conv(t) {
    return t ? this._convs.find((e) => e.alias === t) : void 0;
  }
  _thread(t) {
    let e = this._threads.get(t);
    return e || (e = { messages: [], hasMore: !1, loaded: !1, loading: !1 }, this._threads.set(t, e)), e;
  }
  async _loadThread(t) {
    const e = this._thread(t);
    if (!(!this._api || e.loading)) {
      e.loading = !0, e.error = void 0, this.requestUpdate();
      try {
        const { messages: i, hasMore: s } = await this._api.history(t, this._config?.history_limit ?? 50), o = e.messages.filter((n) => n.pending || n.failed);
        e.messages = [...i, ...o], e.hasMore = s, e.loaded = !0;
      } catch (i) {
        e.error = i?.message ?? String(i);
      } finally {
        e.loading = !1, this.requestUpdate();
      }
      this._active === t && (this._scrollBottom(), this._markRead(t));
    }
  }
  async _loadOlder() {
    const t = this._active;
    if (!t || !this._api || this._loadingOlder) return;
    const e = this._thread(t);
    if (!e.hasMore) return;
    const i = e.messages.find((n) => n.item_id);
    if (!i?.item_id) return;
    this._loadingOlder = !0;
    const s = this._box(), o = s?.scrollHeight ?? 0;
    this.requestUpdate();
    try {
      const { messages: n, hasMore: l } = await this._api.history(t, this._config?.history_limit ?? 50, i.item_id), a = new Set(e.messages.map((d) => d.item_id).filter(Boolean));
      e.messages = [...n.filter((d) => !d.item_id || !a.has(d.item_id)), ...e.messages], e.hasMore = l && n.length > 0, this.requestUpdate(), await this.updateComplete, s && (s.scrollTop += s.scrollHeight - o);
    } catch (n) {
      this._notify(String(n?.message ?? n), !0);
    } finally {
      this._loadingOlder = !1, this.requestUpdate();
    }
  }
  /** Re-fetch the latest messages and merge them (after a send or an upload). */
  async _syncTail(t) {
    if (this._api)
      try {
        const { messages: e } = await this._api.history(t, 30), i = this._thread(t), s = /* @__PURE__ */ new Map();
        for (const a of i.messages) a.item_id && s.set(a.item_id, a);
        for (const a of e) a.item_id && s.set(a.item_id, a);
        const o = [...s.values()], l = i.messages.filter((a) => !a.item_id).filter((a) => {
          if (!a.pending) return !0;
          const d = e.some(
            (u) => u.direction === "outgoing" && (u.text ?? "") === (a.text ?? "") && !!u.file == !!a.file
          );
          return d && this._revoke(a), !d;
        });
        i.messages = [...o, ...l].sort((a, d) => C(a.timestamp) - C(d.timestamp) || (a.item_id ?? 1e15) - (d.item_id ?? 1e15)), i.loaded = !0, this.requestUpdate(), this._active === t && this._stick && this._scrollBottom();
      } catch {
      }
  }
  /** Signed URL for a protected /api/simplex/media path (blob: and data: URLs pass through). */
  _src(t) {
    if (!t) return null;
    if (!t.startsWith("/api/")) return t;
    const e = this._signed.get(t);
    return e && Date.now() - e.at < 45 * 6e4 ? e.url : (!this._signing.has(t) && this._api && (this._signing.add(t), this._api.signPath(t).then((i) => this._signed.set(t, { url: i, at: Date.now() })).catch((i) => console.warn("simplex-messenger: cannot sign", t, i)).finally(() => {
      this._signing.delete(t), this.requestUpdate();
    })), e?.url ?? null);
  }
  _revoke(t) {
    const e = t.file?.media_url;
    e?.startsWith("blob:") && URL.revokeObjectURL(e);
  }
  // ------------------------------------------------------------------
  // Live events
  // ------------------------------------------------------------------
  _onMessage(t) {
    const { raw: e, entry_id: i, ...s } = t ?? {}, o = s.alias;
    if (!o) return void this._loadConversations();
    const n = s, l = this._conv(o), a = this._active === o && !document.hidden;
    l ? (l.last_message = n, n.direction === "incoming" && !a && (l.unread_count = (l.unread_count ?? 0) + 1), this._convs = [...this._convs]) : this._loadConversations();
    const d = this._threads.get(o);
    if (d?.loaded) {
      const u = n.item_id ? d.messages.findIndex((h) => h.item_id === n.item_id) : -1;
      if (u >= 0) d.messages[u] = { ...d.messages[u], ...n };
      else {
        if (n.direction === "outgoing") {
          const h = d.messages.findIndex((g) => g.pending && (g.text ?? "") === (n.text ?? "") && !!g.file == !!n.file);
          h >= 0 && (this._revoke(d.messages[h]), d.messages.splice(h, 1));
        }
        d.messages.push(n);
      }
      d.messages = [...d.messages], this._active === o && (this._stick || n.direction === "outgoing" ? this._scrollBottom() : n.direction === "incoming" && (this._newCount += 1));
    }
    a && n.direction === "incoming" && this._markRead(o, n.item_id ?? void 0);
  }
  _onFile(t) {
    const e = t?.alias;
    e && this._threads.get(e)?.loaded && this._syncTail(e);
  }
  _onGroupChange(t) {
    const e = t?.alias;
    e && this._members.delete(e), this._loadConversations();
  }
  _onReaction(t) {
    const e = t?.alias, i = t?.item_id, s = Pe(t?.emoji ?? t?.reaction?.emoji);
    if (!e || !i || !s) return;
    const o = t?.added !== !1, n = t?.direction === "outgoing" || t?.by_self === !0;
    this._applyReaction(e, i, s, o, n);
  }
  _reactKey(t, e) {
    return `${t}:${e}`;
  }
  _reactionMap(t, e) {
    const i = this._reactKey(t, e);
    let s = this._reacts.get(i);
    if (!s) {
      s = /* @__PURE__ */ new Map();
      const o = this._threads.get(t)?.messages.find((n) => n.item_id === e)?.reactions ?? [];
      for (const n of o) s.set(n.emoji, { count: n.count, mine: n.mine });
      this._reacts.set(i, s);
    }
    return s;
  }
  _applyReaction(t, e, i, s, o) {
    const n = this._reactionMap(t, e), l = n.get(i) ?? { count: 0, mine: !1 };
    o ? (l.mine !== s && (l.count = Math.max(0, l.count + (s ? 1 : -1))), l.mine = s) : l.count = Math.max(0, l.count + (s ? 1 : -1)), l.count <= 0 && !l.mine ? n.delete(i) : n.set(i, l), this._reacts.set(this._reactKey(t, e), new Map(n)), this.requestUpdate();
  }
  _reactionsOf(t, e) {
    const i = e.item_id ? this._reacts.get(this._reactKey(t, e.item_id)) : void 0;
    return i ? [...i.entries()].map(([s, o]) => ({ emoji: s, ...o })).filter((s) => s.count > 0) : (e.reactions ?? []).filter((s) => s.count > 0);
  }
  async _toggleReaction(t, e) {
    const i = this._active;
    if (!i || !t.item_id || !this._api) return;
    const s = this._reactionsOf(i, t).filter((n) => n.mine), o = s.some((n) => n.emoji === e);
    if (!o && s.length >= xe) {
      this._notify(this.t.reactionsLimit, !0);
      return;
    }
    this._selected = null, this._applyReaction(i, t.item_id, e, !o, !0);
    try {
      await this._api.sendReaction(i, t.item_id, e, !o);
    } catch (n) {
      this._applyReaction(i, t.item_id, e, o, !0), this._notify(String(n?.message ?? n), !0);
    }
  }
  async _markRead(t, e) {
    if (!this._api || this._config?.auto_mark_read === !1) return;
    const i = this._conv(t), s = this._threads.get(t);
    if (!i || !e && !(i.unread_count ?? 0)) return;
    const o = e ? [e] : (s?.messages ?? []).filter((n) => n.direction === "incoming" && n.item_id).slice(-Math.max(1, Math.min(50, i.unread_count ?? 1))).map((n) => n.item_id);
    if (!(!o.length || this._readInFlight.has(t))) {
      this._readInFlight.add(t), i.unread_count = 0, this._convs = [...this._convs];
      try {
        await this._api.markRead(t, o);
      } catch {
      } finally {
        this._readInFlight.delete(t);
      }
    }
  }
  // ------------------------------------------------------------------
  // Navigation
  // ------------------------------------------------------------------
  _syncFromLocation() {
    const t = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (t && this._conv(t))
      this._active !== t && this._select(t, !1);
    else if (!t && this._active && this._layout === "narrow")
      this._active = null;
    else if (!t && !this._active)
      try {
        const e = sessionStorage.getItem(Mt);
        e && this._layout !== "narrow" && this._conv(e) && this._select(e, !1);
      } catch {
      }
  }
  _open(t) {
    this._select(t, !0);
  }
  _select(t, e) {
    this._saveDraft(), this._cancelRecording(!0), this._active = t, this._selected = null, this._menu = !1, this._mentionList = [], this._newCount = 0, this._stick = !0;
    try {
      sessionStorage.setItem(Mt, t);
    } catch {
    }
    if (e) {
      const s = `${location.pathname}${location.search}#${encodeURIComponent(t)}`;
      this._layout === "narrow" ? history.pushState(null, "", s) : history.replaceState(null, "", s);
    }
    this._thread(t).loaded ? (this._scrollBottom(), this._markRead(t), this._syncTail(t)) : this._loadThread(t), this._conv(t)?.type === "group" && this._loadMembers(t), this.updateComplete.then(() => {
      this._restoreDraft(), window.matchMedia("(pointer: coarse)").matches || this._input()?.focus();
    });
  }
  _close() {
    if (this._layout === "narrow" && location.hash) {
      history.back();
      return;
    }
    this._saveDraft(), this._active = null;
  }
  _onGlobalKey(t) {
    t.key === "Escape" && (this._lightbox ? this._lightbox = null : this._selected || this._menu || this._mentionList.length ? (this._selected = null, this._menu = !1, this._mentionList = []) : this._rec ? this._cancelRecording(!1) : this._query ? this._setQuery("") : this._active && this._layout === "narrow" && this._close());
  }
  // ------------------------------------------------------------------
  // Search
  // ------------------------------------------------------------------
  _setQuery(t) {
    if (this._query = t, window.clearTimeout(this._searchTimer), t.trim().length < 2) {
      this._hits = null;
      return;
    }
    this._searchTimer = window.setTimeout(async () => {
      try {
        const e = await this._api?.search(t.trim());
        this._query === t && (this._hits = e ?? []);
      } catch {
        this._query === t && (this._hits = []);
      }
    }, 300);
  }
  _highlight(t, e) {
    const i = e.trim().toLowerCase(), s = i ? t.toLowerCase().indexOf(i) : -1;
    return s < 0 ? t : c`${t.slice(0, s)}<mark>${t.slice(s, s + i.length)}</mark>${t.slice(s + i.length)}`;
  }
  // ------------------------------------------------------------------
  // Scrolling
  // ------------------------------------------------------------------
  _box() {
    return this.renderRoot.querySelector(".messages");
  }
  _input() {
    return this.renderRoot.querySelector("textarea");
  }
  _scrollBottom() {
    this._newCount = 0, this._stick = !0, this.updateComplete.then(
      () => requestAnimationFrame(() => {
        const t = this._box();
        t && (t.scrollTop = t.scrollHeight);
      })
    );
  }
  _onScroll(t) {
    const e = t.currentTarget, i = e.scrollHeight - e.scrollTop - e.clientHeight < 80;
    i !== this._stick && (this._stick = i), i && (this._newCount = 0), e.scrollTop < 60 && this._loadOlder();
  }
  // ------------------------------------------------------------------
  // Composer
  // ------------------------------------------------------------------
  _saveDraft() {
    const t = this._active, e = this._input();
    t && e && this._drafts.set(t, e.value);
  }
  _restoreDraft() {
    const t = this._input();
    !t || !this._active || (t.value = this._drafts.get(this._active) ?? "", this._autoGrow(t), this.requestUpdate());
  }
  _autoGrow(t) {
    t.style.height = "auto", t.style.height = `${Math.min(t.scrollHeight, 140)}px`;
  }
  _onInput(t) {
    const e = t.target;
    this._autoGrow(e), this._drafts.set(this._active ?? "", e.value), this.requestUpdate(), this._updateMentionList(e);
  }
  _onKeydown(t) {
    if (this._mentionList.length) {
      if (t.key === "ArrowDown" || t.key === "ArrowUp") {
        t.preventDefault();
        const i = this._mentionList.length;
        this._mentionIdx = (this._mentionIdx + (t.key === "ArrowDown" ? 1 : i - 1)) % i, this.requestUpdate();
        return;
      }
      if (t.key === "Enter" || t.key === "Tab") {
        t.preventDefault(), this._pickMention(this._mentionList[this._mentionIdx]);
        return;
      }
    }
    const e = window.matchMedia("(pointer: coarse)").matches;
    t.key === "Enter" && !t.shiftKey && !t.isComposing && !e && (t.preventDefault(), this._sendText());
  }
  async _loadMembers(t) {
    if (this._members.has(t) || !this._api) return;
    this._members.set(t, []);
    const e = await this._api.groupMembers(t);
    this._members.set(t, e);
  }
  _knownMembers(t) {
    const e = new Set(this._members.get(t) ?? []);
    for (const i of this._threads.get(t)?.messages ?? []) i.direction === "incoming" && i.sender && e.add(i.sender);
    return [...e].sort((i, s) => i.localeCompare(s));
  }
  _updateMentionList(t) {
    const e = this._active;
    if (!e || this._conv(e)?.type !== "group") {
      this._mentionList = [];
      return;
    }
    const i = t.value.slice(0, t.selectionStart ?? t.value.length), s = /(^|\s)@([^\s@']*)$/u.exec(i);
    if (!s) {
      this._mentionList = [];
      return;
    }
    this._mentionAt = i.length - s[2].length - 1;
    const o = s[2].toLowerCase();
    this._mentionList = this._knownMembers(e).filter((n) => n.toLowerCase().includes(o)).slice(0, 6), this._mentionIdx = 0;
  }
  _pickMention(t) {
    const e = this._input(), i = this._active;
    if (!e || !i) return;
    const s = e.selectionStart ?? e.value.length, o = `${At(t)} `;
    e.value = e.value.slice(0, this._mentionAt) + o + e.value.slice(s);
    const n = this._mentionAt + o.length;
    e.setSelectionRange(n, n);
    let l = this._draftMentions.get(i);
    l || this._draftMentions.set(i, l = /* @__PURE__ */ new Set()), l.add(t), this._mentionList = [], this._drafts.set(i, e.value), this._autoGrow(e), e.focus(), this.requestUpdate();
  }
  async _sendText() {
    const t = this._active, e = this._input();
    if (!t || !e || !this._api) return;
    const i = e.value.trim();
    if (!i) return;
    const s = [...this._draftMentions.get(t) ?? []].filter((n) => i.includes(At(n)));
    e.value = "", this._drafts.delete(t), this._draftMentions.delete(t), this._autoGrow(e), this._mentionList = [];
    const o = this._addPending(t, { text: i, mentions: s });
    await this._deliver(t, o, i, s);
  }
  async _deliver(t, e, i, s) {
    e.failed = !1, e.pending = !0, this.requestUpdate();
    try {
      await this._api.sendText(t, i, s), window.setTimeout(() => void this._syncTail(t), 600), window.setTimeout(() => void this._syncTail(t), 2500);
    } catch (o) {
      e.pending = !1, e.failed = !0, this.requestUpdate(), this._notify(String(o?.message ?? o), !0);
    }
  }
  _addPending(t, e) {
    const i = this._thread(t), s = {
      direction: "outgoing",
      status: "sending",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      pending: !0,
      _key: `p${++this._pendingSeq}`,
      ...e
    };
    return i.messages = [...i.messages, s], i.loaded = !0, this._scrollBottom(), s;
  }
  _retry(t) {
    const e = this._active;
    !e || !t.failed || t.file || this._deliver(e, t, t.text ?? "", t.mentions ?? []);
  }
  // --- attachments ---------------------------------------------------
  async _onFilePicked(t) {
    const e = t.target, i = [...e.files ?? []];
    e.value = "", this._menu = !1;
    for (const s of i) await this._uploadFile(s);
  }
  async _onVoicePicked(t) {
    const e = t.target, i = e.files?.[0];
    if (e.value = "", !i) return;
    const s = await this._audioDuration(i);
    await this._uploadFile(i, i.name || "voice.m4a", "audio", s);
  }
  _audioDuration(t) {
    return new Promise((e) => {
      const i = URL.createObjectURL(t), s = new Audio(), o = (n) => {
        URL.revokeObjectURL(i), e(Number.isFinite(n) && n >= 1 ? Math.min(Math.round(n), 600) : 1);
      };
      s.preload = "metadata", s.onloadedmetadata = () => o(s.duration), s.onerror = () => o(1), window.setTimeout(() => o(1), 4e3), s.src = i;
    });
  }
  async _uploadFile(t, e, i, s) {
    const o = this._active;
    if (!o || !this._api) return;
    const n = e ?? t.name ?? "file", l = t.type || "", a = l.startsWith("image/"), d = l.startsWith("video/"), u = l.startsWith("audio/"), h = URL.createObjectURL(t), g = this._addPending(o, {
      file: {
        name: n,
        size: t.size,
        kind: i === "audio" ? "voice" : a ? "image" : "file",
        media_url: a || i === "audio" || u ? h : null,
        duration: s ?? null
      },
      text: ""
    });
    try {
      await this._api.upload(o, t, n, i ?? (a ? "image" : d ? "video" : u ? "audio" : void 0), s), window.setTimeout(() => void this._syncTail(o), 800), window.setTimeout(() => void this._syncTail(o), 3e3);
    } catch (m) {
      g.pending = !1, g.failed = !0, this.requestUpdate(), this._notify(String(m?.message ?? m), !0);
    }
  }
  // --- voice recording -----------------------------------------------
  _pickMime() {
    const t = [
      ["audio/mp4;codecs=mp4a.40.2", ".m4a"],
      ["audio/mp4", ".m4a"],
      ["audio/webm;codecs=opus", ".webm"],
      ["audio/webm", ".webm"],
      ["audio/ogg;codecs=opus", ".ogg"]
    ];
    for (const [e, i] of t)
      if (window.MediaRecorder?.isTypeSupported?.(e)) return { mime: e, ext: i };
    return { mime: "", ext: ".webm" };
  }
  async _startRecording() {
    if (!this._active) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      this._notify(this.t.micFallback), this.renderRoot.querySelector("#pick-voice")?.click();
      return;
    }
    if (!window.MediaRecorder) {
      this._notify(this.t.micUnsupported, !0);
      return;
    }
    try {
      this._recStream = await navigator.mediaDevices.getUserMedia({ audio: !0 });
    } catch (n) {
      const l = n?.name;
      this._notify(l === "NotFoundError" ? this.t.micUnsupported : this.t.micDenied, !0);
      return;
    }
    const { mime: t, ext: e } = this._pickMime();
    this._recMime = e, this._recChunks = [], this._recCancelled = !1;
    const i = new MediaRecorder(this._recStream, t ? { mimeType: t } : void 0);
    this._recorder = i, i.ondataavailable = (n) => n.data.size > 0 && this._recChunks.push(n.data);
    const s = this._active;
    i.onstop = () => void this._finishRecording(s, i.mimeType || t || "audio/webm"), i.start();
    const o = Date.now();
    this._rec = { start: o, elapsed: 0 }, this._recTimer = window.setInterval(() => {
      const n = Math.floor((Date.now() - o) / 1e3);
      this._rec = { start: o, elapsed: n }, n >= Re && this._stopRecording();
    }, 250);
  }
  _stopRecording() {
    this._recorder?.state === "recording" && this._recorder.stop();
  }
  _cancelRecording(t) {
    this._recCancelled = !0, this._recorder?.state === "recording" ? this._recorder.stop() : this._releaseMic(), t || this.requestUpdate();
  }
  _releaseMic() {
    window.clearInterval(this._recTimer), this._recStream?.getTracks().forEach((t) => t.stop()), this._recStream = void 0, this._recorder = void 0, this._rec = null;
  }
  async _finishRecording(t, e) {
    const i = this._rec ? Math.max(1, Math.round((Date.now() - this._rec.start) / 1e3)) : 1, s = this._recCancelled, o = this._recChunks;
    if (this._recChunks = [], this._releaseMic(), s || !t || !o.length) return;
    const n = new Blob(o, { type: e.split(";")[0] });
    this._active !== t && (this._active = t), await this._uploadFile(n, `voice${this._recMime}`, "audio", i);
  }
  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------
  _notify(t, e = !1) {
    this._toast = { text: t, error: e }, window.clearTimeout(this._toastTimer), this._toastTimer = window.setTimeout(() => this._toast = null, e ? 5e3 : 2200);
  }
  async _copy(t) {
    try {
      await navigator.clipboard.writeText(t), this._notify(this.t.copied);
    } catch {
      this._notify(t, !1);
    }
    this._selected = null;
  }
  _bridgeDown() {
    const t = this._config?.connection_entity ?? Te;
    return this.hass?.states?.[t]?.state === "off";
  }
  _filtered() {
    const t = this._query.trim().toLowerCase();
    let e = [...this._convs];
    return this._filter === "unread" && (e = e.filter((i) => (i.unread_count ?? 0) > 0)), this._filter === "groups" && (e = e.filter((i) => i.type === "group")), t && (e = e.filter((i) => i.name.toLowerCase().includes(t))), e.sort((i, s) => C(s.last_message?.timestamp) - C(i.last_message?.timestamp) || i.name.localeCompare(s.name));
  }
  // ------------------------------------------------------------------
  // Rendering — list
  // ------------------------------------------------------------------
  _avatar(t, e, i = !1) {
    const s = kt(t);
    return c`<div
      class=${b({ avatar: !0, sm: i })}
      style=${yt({ background: `hsl(${s} 42% 40%)` })}
      aria-hidden="true"
    >
      ${ye(t)}${e && !i ? c`<span class="gbadge">${x.group}</span>` : p}
    </div>`;
  }
  _renderRow(t) {
    const e = this.t, i = t.last_message, s = t.unread_count ?? 0, o = i?.direction === "outgoing", n = t.type === "group" && i?.sender && !o ? `${i.sender}: ` : o ? `${e.you}: ` : "";
    return c`<button
      class=${b({ row: !0, unread: s > 0 })}
      aria-current=${this._active === t.alias ? "true" : "false"}
      @click=${() => this._open(t.alias)}
    >
      ${this._avatar(t.name, t.type === "group")}
      <div class="row-main">
        <div class="row-top">
          <span class="row-name">${t.name}</span>
        </div>
        <div class="row-bottom">
          <span class="row-preview">${i ? c`${n}${St(i, e)}` : c`<i>${t.type === "group" ? e.group : e.contact}</i>`}</span>
        </div>
      </div>
      <div class="row-end">
        <span class="row-time">${$t(i?.timestamp, this._lang, e.yesterday)}</span>
        ${s > 0 ? c`<span class="badge" aria-label="${s}">${s > 99 ? "99+" : s}</span>` : p}
      </div>
    </button>`;
  }
  _renderList() {
    const t = this.t, e = this._config, i = this._bridgeDown(), s = this._filtered(), o = this._query.trim().length >= 2;
    return c`<aside class="list" aria-label=${t.conversations}>
      <div class="list-head">
        ${e.show_branding !== !1 ? c`<div class="brand">
              <div class="brand-mark">${x.chat}</div>
              <div class="brand-text">
                <div class="brand-name">${e.title ?? t.title}</div>
                <div class="brand-sub">
                  <span class=${b({ dot: !0, on: !i, off: i })}></span>${i ? t.offline : t.brand}
                </div>
              </div>
            </div>` : p}
        ${e.show_search !== !1 ? c`<label class="search">
              ${x.search}
              <input
                type="search"
                enterkeyhint="search"
                .value=${this._query}
                placeholder=${t.searchPlaceholder}
                aria-label=${t.search}
                @input=${(n) => this._setQuery(n.target.value)}
              />
              ${this._query ? c`<button class="icon-btn" aria-label=${t.clearSearch} @click=${() => this._setQuery("")}>${x.close}</button>` : p}
            </label>` : p}
        <div class="chips" role="group">
          ${["all", "unread", "groups"].map(
      (n) => c`<button
              class="chip"
              aria-pressed=${this._filter === n}
              @click=${() => this._filter = n}
            >
              ${n === "all" ? t.filterAll : n === "unread" ? t.filterUnread : t.filterGroups}
            </button>`
    )}
        </div>
      </div>
      <div class="rows">
        ${this._convsState === "loading" ? c`<div class="skeleton" aria-label=${t.loading}>
              ${[0, 1, 2, 3, 4].map(
      () => c`<div class="sk-row"><div class="sk-circle"></div><div><div class="sk-line" style="width:55%"></div><div class="sk-line" style="width:85%"></div></div></div>`
    )}
            </div>` : this._convsState === "error" ? c`<div class="empty">
                <strong>${/not.*config|entry/i.test(this._convsError) ? t.notConfigured : this._convsError}</strong>
                <button class="chip" @click=${() => void this._loadConversations()}>${t.retry}</button>
              </div>` : this._convs.length ? c`
                  ${s.length ? ue(s, (n) => n.alias, (n) => this._renderRow(n)) : o && this._hits?.length ? p : c`<div class="empty"><span>${t.noResults}</span></div>`}
                  ${o && this._hits?.length ? c`<div class="section-title">${t.messagesFound}</div>
                      ${this._hits.flatMap(
      (n) => n.messages.slice(0, 5).map((l) => {
        const a = n.alias ?? this._convs.find((d) => d.chat_ref === n.chat_ref)?.alias;
        return c`<button class="row" @click=${() => a && this._open(a)}>
                            ${this._avatar(n.name ?? a ?? "?", n.type === "group")}
                            <div class="row-main">
                              <div class="row-top"><span class="row-name">${n.name ?? a}</span></div>
                              <div class="row-preview">${this._highlight(St(l, t), this._query)}</div>
                            </div>
                            <div class="row-end"><span class="row-time">${$t(l.timestamp, this._lang, t.yesterday)}</span></div>
                          </button>`;
      })
    )}` : p}
                ` : c`<div class="empty">
                  <div class="big">${x.chat}</div>
                  <strong>${t.emptyListTitle}</strong>
                  <span>${t.emptyListText}</span>
                </div>`}
      </div>
    </aside>`;
  }
  // ------------------------------------------------------------------
  // Rendering — thread
  // ------------------------------------------------------------------
  _ticks(t) {
    if (t.direction !== "outgoing") return p;
    if (t.pending) return c`<span class="ticks" aria-label=${this.t.sending}>${x.clock}</span>`;
    if (t.failed) return c`<span aria-label=${this.t.sendFailed}>⚠︎</span>`;
    const e = t.status === "delivered" || t.status === "read";
    return c`<span class=${b({ ticks: !0, read: t.status === "read" })}>${e ? x.check2 : x.check}</span>`;
  }
  _renderFile(t) {
    const e = t.file;
    if (!e) return p;
    const i = this.t, s = this._src(e.media_url), o = e.name || i.attachment;
    if (e.kind === "voice" && s)
      return c`<sx-voice-player
        .src=${s}
        .duration=${e.duration ?? 0}
        label-play=${i.play}
        label-pause=${i.pause}
        label-speed=${i.speed}
        label-error=${i.audioError}
      ></sx-voice-player>`;
    if (e.kind === "image" && !s && e.preview)
      return c`<img class="media" src=${e.preview} alt=${o} @click=${() => this._lightbox = e.preview ?? null} />`;
    if (e.kind === "image" && s)
      return c`<img class="media" loading="lazy" src=${s} alt=${o} @load=${() => this._stick && this._scrollBottom()} @click=${() => this._lightbox = s} />`;
    if (s && /\.(mp4|webm|mov|m4v)$/i.test(o))
      return c`<video class="media" controls preload="metadata" src=${s}></video>`;
    const n = s ? be(e.size) : i.transferring, l = c`<span class="ficon">${e.kind === "image" ? x.image : x.file}</span>
      <span><div class="fname">${o}</div><div class="fmeta">${n}${s && e.size ? " · " + i.download : ""}</div></span>`;
    return s ? c`<a class="filechip" href=${s} target="_blank" rel="noopener" download=${o}>${l}</a>` : c`<div class="filechip">${l}</div>`;
  }
  _renderText(t) {
    return !t.text || t.file && t.text === t.file.name ? p : c`<span class="text">${$e(t.text, t.mentions).map(
      (e) => e.kind === "mention" ? c`<span class="mention">${e.value}</span>` : e.kind === "link" ? c`<a href=${e.value} target="_blank" rel="noopener noreferrer">${e.value}</a>` : e.value
    )}</span>`;
  }
  _renderMessage(t, e, i, s) {
    const o = this.t, n = i[e - 1], l = i[e + 1], a = t.direction === "outgoing", d = s.type === "group", u = (f, y) => !!f && !!y && f.direction === y.direction && (f.sender ?? "") === (y.sender ?? "") && Y(f.timestamp) === Y(y.timestamp) && Math.abs(C(f.timestamp) - C(y.timestamp)) < 5 * 6e4, h = !u(n, t), g = !u(t, l), m = `${s.alias}:${t._key ?? t.item_id ?? e}`, _ = this._reactionsOf(s.alias, t), v = this._selected === m, U = !!t.file && (t.file.kind === "image" || t.file.kind === "voice"), z = new Set(_.filter((f) => f.mine).map((f) => f.emoji)), Ht = c`<span class=${b({ foot: !0, block: U && !t.text })}>
      ${t.edited ? c`<i>${o.edited}</i>` : p}${t.pending ? o.sending : Dt(t.timestamp, this._lang)}${this._ticks(t)}
    </span>`;
    return c`<div
      class=${b({ msg: !0, out: a, in: !a, first: h, last: g, "has-reactions": _.length > 0 })}
    >
      ${!a && d ? g ? c`<div class="gutter">${this._avatar(t.sender ?? "?", !1, !0)}</div>` : c`<div class="gutter"></div>` : p}
      <div class="stack">
        ${v && t.item_id ? c`<div class="actions" role="toolbar" aria-label=${o.react}>
              ${_e.map(
      (f) => c`<button class=${b({ on: z.has(f) })} aria-label=${f} aria-pressed=${z.has(f)} @click=${(y) => {
        y.stopPropagation(), this._toggleReaction(t, f);
      }}>${f}</button>`
    )}
              ${t.text ? c`<span class="sep"></span><button class="copy" @click=${(f) => {
      f.stopPropagation(), this._copy(t.text ?? "");
    }}>${o.copy}</button>` : p}
            </div>` : p}
        <div
          class=${b({ bubble: !0, mentioned: !!t.mentioned && !a, failed: !!t.failed })}
          tabindex="0"
          role="button"
          aria-label=${t.text ?? t.file?.name ?? ""}
          @click=${() => t.failed ? this._retry(t) : this._selected = v ? null : m}
          @keydown=${(f) => {
      (f.key === "Enter" || f.key === " ") && (f.preventDefault(), this._selected = v ? null : m);
    }}
        >
          ${!a && d && h ? c`<div class="sender" style=${yt({ color: `hsl(${kt(t.sender ?? "")} 60% ${this.hasAttribute("dark") ? 72 : 36}%)` })}>${t.sender}</div>` : p}
          ${this._renderFile(t)}${this._renderText(t)}${Ht}
          ${t.failed ? c`<div class="foot block">${o.sendFailed} · ${o.retry}</div>` : p}
        </div>
        ${_.length ? c`<div class="reactions">
              ${_.map(
      (f) => c`<button class=${b({ reaction: !0, mine: f.mine })} aria-pressed=${f.mine} aria-label="${f.emoji} ${f.count}" @click=${(y) => {
        y.stopPropagation(), this._toggleReaction(t, f.emoji);
      }}>
                  ${f.emoji}${f.count > 1 ? c`<small>${f.count}</small>` : p}
                </button>`
    )}
            </div>` : p}
      </div>
    </div>`;
  }
  _renderThread() {
    const t = this.t, e = this._conv(this._active);
    if (!e)
      return c`<section class="thread"><div class="placeholder">
        <div class="big">${x.chat}</div><strong>${t.pickTitle}</strong><span>${t.pickText}</span></div></section>`;
    const i = this._thread(e.alias), s = i.messages, o = [];
    let n = "";
    s.forEach((d, u) => {
      const h = Y(d.timestamp);
      h !== n && (n = h, o.push(c`<div class="day" role="separator">${ve(d.timestamp, this._lang, t.today, t.yesterday)}</div>`)), o.push(this._renderMessage(d, u, s, e));
    });
    const l = (this._input()?.value ?? this._drafts.get(e.alias) ?? "").trim().length > 0, a = this._bridgeDown();
    return c`<section class="thread" aria-label=${e.name}>
      <header class="thread-head">
        <button class="icon-btn back" aria-label=${t.back} @click=${() => this._close()}>${x.back}</button>
        ${this._avatar(e.name, e.type === "group")}
        <div class="head-main">
          <div class="head-name">${e.name}</div>
          <div class="head-sub">
            <span class=${b({ dot: !0, on: !a && e.connected !== !1, off: a })}></span>
            ${e.type === "group" ? t.group : t.contact} · ${a ? t.offline : t.online}
          </div>
        </div>
      </header>
      ${a ? c`<div class="banner" role="alert">${t.bridgeDown}</div>` : p}
      <div class="messages" role="log" aria-live="polite" @scroll=${this._onScroll}>
        ${i.hasMore || this._loadingOlder ? c`<div class="loader">${t.loadOlder}</div>` : p}
        ${i.error ? c`<div class="thread-empty">${i.error}<br /><button class="chip" @click=${() => void this._loadThread(e.alias)}>${t.retry}</button></div>` : i.loaded ? s.length ? o : c`<div class="thread-empty">${t.emptyThread}</div>` : c`<div class="thread-empty">${t.loading}</div>`}
      </div>
      ${!this._stick || this._newCount ? c`<button class="fab" aria-label=${t.scrollDown} @click=${() => this._scrollBottom()}>
            ${this._newCount ? c`<span class="badge">${this._newCount}</span>` : p}${x.down}
          </button>` : p}
      ${this._renderComposer(e, l)}
    </section>`;
  }
  _renderComposer(t, e) {
    const i = this.t;
    return this._rec ? c`<div class="composer">
        <button class="icon-btn" aria-label=${i.cancelRecording} @click=${() => this._cancelRecording(!1)}>${x.trash}</button>
        <div class="rec" role="status">
          <span class="pulse"></span><span class="timer">${Ot(this._rec.elapsed)}</span>
          <span class="hint">${i.recording}</span>
        </div>
        <button class="send" aria-label=${i.sendVoice} @click=${() => this._stopRecording()}>${x.send}</button>
      </div>` : c`<div class="composer">
      ${this._menu ? c`<div class="menu" role="menu">
            <button role="menuitem" @click=${() => this.renderRoot.querySelector("#pick-media")?.click()}>${x.image}${i.photoVideo}</button>
            <button role="menuitem" @click=${() => this.renderRoot.querySelector("#pick-file")?.click()}>${x.file}${i.file}</button>
          </div>` : p}
      ${this._mentionList.length ? c`<div class="mentions" role="listbox" aria-label=${i.members}>
            ${this._mentionList.map(
      (s, o) => c`<button role="option" aria-selected=${o === this._mentionIdx} @mousedown=${(n) => n.preventDefault()} @click=${() => this._pickMention(s)}>
                ${this._avatar(s, !1, !0)}<span>${s}</span>
              </button>`
    )}
          </div>` : p}
      <input id="pick-media" type="file" accept="image/*,video/*" multiple hidden @change=${this._onFilePicked} />
      <input id="pick-voice" type="file" accept="audio/*" capture hidden @change=${this._onVoicePicked} />
      <input id="pick-file" type="file" accept="image/*,video/*,audio/*" multiple hidden @change=${this._onFilePicked} />
      <button class="icon-btn" aria-label=${i.attach} aria-expanded=${this._menu} @click=${() => this._menu = !this._menu}>${x.attach}</button>
      <div class="field">
        <textarea
          rows="1"
          enterkeyhint="send"
          autocomplete="off"
          autocapitalize="sentences"
          placeholder=${t.type === "group" ? `${i.typeMessage} · @` : i.typeMessage}
          aria-label=${i.typeMessage}
          @input=${this._onInput}
          @keydown=${this._onKeydown}
          @focus=${() => this._menu = !1}
        ></textarea>
      </div>
      ${e ? c`<button class="send" aria-label=${i.send} @click=${() => void this._sendText()}>${x.send}</button>` : c`<button class="send" aria-label=${i.record} @click=${() => void this._startRecording()}>${x.mic}</button>`}
    </div>`;
  }
  render() {
    if (!this._config) return c``;
    const t = this._active ? "thread" : "list";
    return c`<div
        class="app"
        data-layout=${this._layout}
        data-view=${t}
        @click=${(e) => {
      const i = e.composedPath();
      this._selected && !i.some((s) => s.classList?.contains("stack")) && (this._selected = null), this._menu && !i.some((s) => s.classList?.contains("menu") || s.classList?.contains("icon-btn")) && (this._menu = !1);
    }}
      >
        ${this._renderList()}${this._renderThread()}
        ${this._lightbox ? c`<div class="lightbox" @click=${() => this._lightbox = null}>
              <button class="icon-btn" aria-label=${this.t.close}>${x.close}</button>
              <img src=${this._lightbox} alt="" />
            </div>` : p}
        ${this._toast ? c`<div class=${b({ toast: !0, error: this._toast.error })} role="status">${this._toast.text}</div>` : p}
      </div>`;
  }
}
customElements.get("simplex-messenger-card") || customElements.define("simplex-messenger-card", Le);
window.customCards = window.customCards || [];
window.customCards.some((r) => r.type === "simplex-messenger-card") || window.customCards.push({
  type: "simplex-messenger-card",
  name: "SimpleX Messenger",
  description: "Messagerie complète façon appli : conversations, groupes, réactions, vocaux, mentions. PC, tablette, téléphone.",
  preview: !1
});
export {
  Le as SimplexMessengerCard
};
