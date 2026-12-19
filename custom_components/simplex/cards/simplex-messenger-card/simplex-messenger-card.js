/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ke = globalThis, Ie = ke.ShadowRoot && (ke.ShadyCSS === void 0 || ke.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Ue = Symbol(), Xe = /* @__PURE__ */ new WeakMap();
let mt = class {
  constructor(e, t, i) {
    if (this._$cssResult$ = !0, i !== Ue) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (Ie && e === void 0) {
      const i = t !== void 0 && t.length === 1;
      i && (e = Xe.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), i && Xe.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const Tt = (a) => new mt(typeof a == "string" ? a : a + "", void 0, Ue), _t = (a, ...e) => {
  const t = a.length === 1 ? a[0] : e.reduce((i, s, n) => i + ((r) => {
    if (r._$cssResult$ === !0) return r.cssText;
    if (typeof r == "number") return r;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + r + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + a[n + 1], a[0]);
  return new mt(t, a, Ue);
}, Pt = (a, e) => {
  if (Ie) a.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const i = document.createElement("style"), s = ke.litNonce;
    s !== void 0 && i.setAttribute("nonce", s), i.textContent = t.cssText, a.appendChild(i);
  }
}, We = Ie ? (a) => a : (a) => a instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const i of e.cssRules) t += i.cssText;
  return Tt(t);
})(a) : a;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: Lt, defineProperty: Dt, getOwnPropertyDescriptor: Bt, getOwnPropertyNames: Ot, getOwnPropertySymbols: Nt, getPrototypeOf: It } = Object, Se = globalThis, Ye = Se.trustedTypes, Ut = Ye ? Ye.emptyScript : "", Ht = Se.reactiveElementPolyfillSupport, _e = (a, e) => a, Ne = { toAttribute(a, e) {
  switch (e) {
    case Boolean:
      a = a ? Ut : null;
      break;
    case Object:
    case Array:
      a = a == null ? a : JSON.stringify(a);
  }
  return a;
}, fromAttribute(a, e) {
  let t = a;
  switch (e) {
    case Boolean:
      t = a !== null;
      break;
    case Number:
      t = a === null ? null : Number(a);
      break;
    case Object:
    case Array:
      try {
        t = JSON.parse(a);
      } catch {
        t = null;
      }
  }
  return t;
} }, bt = (a, e) => !Lt(a, e), Je = { attribute: !0, type: String, converter: Ne, reflect: !1, useDefault: !1, hasChanged: bt };
Symbol.metadata ??= Symbol("metadata"), Se.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let ue = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = Je) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const i = Symbol(), s = this.getPropertyDescriptor(e, i, t);
      s !== void 0 && Dt(this.prototype, e, s);
    }
  }
  static getPropertyDescriptor(e, t, i) {
    const { get: s, set: n } = Bt(this.prototype, e) ?? { get() {
      return this[t];
    }, set(r) {
      this[t] = r;
    } };
    return { get: s, set(r) {
      const l = s?.call(this);
      n?.call(this, r), this.requestUpdate(e, l, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? Je;
  }
  static _$Ei() {
    if (this.hasOwnProperty(_e("elementProperties"))) return;
    const e = It(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(_e("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(_e("properties"))) {
      const t = this.properties, i = [...Ot(t), ...Nt(t)];
      for (const s of i) this.createProperty(s, t[s]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const t = litPropertyMetadata.get(e);
      if (t !== void 0) for (const [i, s] of t) this.elementProperties.set(i, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t, i] of this.elementProperties) {
      const s = this._$Eu(t, i);
      s !== void 0 && this._$Eh.set(s, t);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const t = [];
    if (Array.isArray(e)) {
      const i = new Set(e.flat(1 / 0).reverse());
      for (const s of i) t.unshift(We(s));
    } else e !== void 0 && t.push(We(e));
    return t;
  }
  static _$Eu(e, t) {
    const i = t.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof e == "string" ? e.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
  }
  addController(e) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
  }
  removeController(e) {
    this._$EO?.delete(e);
  }
  _$E_() {
    const e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
    for (const i of t.keys()) this.hasOwnProperty(i) && (e.set(i, this[i]), delete this[i]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Pt(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, t, i) {
    this._$AK(e, i);
  }
  _$ET(e, t) {
    const i = this.constructor.elementProperties.get(e), s = this.constructor._$Eu(e, i);
    if (s !== void 0 && i.reflect === !0) {
      const n = (i.converter?.toAttribute !== void 0 ? i.converter : Ne).toAttribute(t, i.type);
      this._$Em = e, n == null ? this.removeAttribute(s) : this.setAttribute(s, n), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const i = this.constructor, s = i._$Eh.get(e);
    if (s !== void 0 && this._$Em !== s) {
      const n = i.getPropertyOptions(s), r = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : Ne;
      this._$Em = s;
      const l = r.fromAttribute(t, n.type);
      this[s] = l ?? this._$Ej?.get(s) ?? l, this._$Em = null;
    }
  }
  requestUpdate(e, t, i, s = !1, n) {
    if (e !== void 0) {
      const r = this.constructor;
      if (s === !1 && (n = this[e]), i ??= r.getPropertyOptions(e), !((i.hasChanged ?? bt)(n, t) || i.useDefault && i.reflect && n === this._$Ej?.get(e) && !this.hasAttribute(r._$Eu(e, i)))) return;
      this.C(e, t, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: i, reflect: s, wrapped: n }, r) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, r ?? t ?? this[e]), n !== !0 || r !== void 0) || (this._$AL.has(e) || (this.hasUpdated || i || (t = void 0), this._$AL.set(e, t)), s === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (t) {
      Promise.reject(t);
    }
    const e = this.scheduleUpdate();
    return e != null && await e, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [s, n] of this._$Ep) this[s] = n;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [s, n] of i) {
        const { wrapped: r } = n, l = this[s];
        r !== !0 || this._$AL.has(s) || l === void 0 || this.C(s, void 0, n, l);
      }
    }
    let e = !1;
    const t = this._$AL;
    try {
      e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(t)) : this._$EM();
    } catch (i) {
      throw e = !1, this._$EM(), i;
    }
    e && this._$AE(t);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((t) => t.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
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
  shouldUpdate(e) {
    return !0;
  }
  update(e) {
    this._$Eq &&= this._$Eq.forEach((t) => this._$ET(t, this[t])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
ue.elementStyles = [], ue.shadowRootOptions = { mode: "open" }, ue[_e("elementProperties")] = /* @__PURE__ */ new Map(), ue[_e("finalized")] = /* @__PURE__ */ new Map(), Ht?.({ ReactiveElement: ue }), (Se.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const He = globalThis, Ze = (a) => a, Ae = He.trustedTypes, et = Ae ? Ae.createPolicy("lit-html", { createHTML: (a) => a }) : void 0, xt = "$lit$", ie = `lit$${Math.random().toFixed(9).slice(2)}$`, yt = "?" + ie, zt = `<${yt}>`, oe = document, be = () => oe.createComment(""), xe = (a) => a === null || typeof a != "object" && typeof a != "function", ze = Array.isArray, qt = (a) => ze(a) || typeof a?.[Symbol.iterator] == "function", Pe = `[ 	
\f\r]`, ve = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, tt = /-->/g, it = />/g, re = RegExp(`>|${Pe}(?:([^\\s"'>=/]+)(${Pe}*=${Pe}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), st = /'/g, rt = /"/g, wt = /^(?:script|style|textarea|title)$/i, $t = (a) => (e, ...t) => ({ _$litType$: a, strings: e, values: t }), d = $t(1), jt = $t(2), ee = Symbol.for("lit-noChange"), A = Symbol.for("lit-nothing"), nt = /* @__PURE__ */ new WeakMap(), ae = oe.createTreeWalker(oe, 129);
function kt(a, e) {
  if (!ze(a) || !a.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return et !== void 0 ? et.createHTML(e) : e;
}
const Ft = (a, e) => {
  const t = a.length - 1, i = [];
  let s, n = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", r = ve;
  for (let l = 0; l < t; l++) {
    const c = a[l];
    let b, P, S = -1, B = 0;
    for (; B < c.length && (r.lastIndex = B, P = r.exec(c), P !== null); ) B = r.lastIndex, r === ve ? P[1] === "!--" ? r = tt : P[1] !== void 0 ? r = it : P[2] !== void 0 ? (wt.test(P[2]) && (s = RegExp("</" + P[2], "g")), r = re) : P[3] !== void 0 && (r = re) : r === re ? P[0] === ">" ? (r = s ?? ve, S = -1) : P[1] === void 0 ? S = -2 : (S = r.lastIndex - P[2].length, b = P[1], r = P[3] === void 0 ? re : P[3] === '"' ? rt : st) : r === rt || r === st ? r = re : r === tt || r === it ? r = ve : (r = re, s = void 0);
    const O = r === re && a[l + 1].startsWith("/>") ? " " : "";
    n += r === ve ? c + zt : S >= 0 ? (i.push(b), c.slice(0, S) + xt + c.slice(S) + ie + O) : c + ie + (S === -2 ? l : O);
  }
  return [kt(a, n + (a[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), i];
};
class ye {
  constructor({ strings: e, _$litType$: t }, i) {
    let s;
    this.parts = [];
    let n = 0, r = 0;
    const l = e.length - 1, c = this.parts, [b, P] = Ft(e, t);
    if (this.el = ye.createElement(b, i), ae.currentNode = this.el.content, t === 2 || t === 3) {
      const S = this.el.content.firstChild;
      S.replaceWith(...S.childNodes);
    }
    for (; (s = ae.nextNode()) !== null && c.length < l; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const S of s.getAttributeNames()) if (S.endsWith(xt)) {
          const B = P[r++], O = s.getAttribute(S).split(ie), z = /([.?@])?(.*)/.exec(B);
          c.push({ type: 1, index: n, name: z[2], strings: O, ctor: z[1] === "." ? Vt : z[1] === "?" ? Qt : z[1] === "@" ? Kt : Re }), s.removeAttribute(S);
        } else S.startsWith(ie) && (c.push({ type: 6, index: n }), s.removeAttribute(S));
        if (wt.test(s.tagName)) {
          const S = s.textContent.split(ie), B = S.length - 1;
          if (B > 0) {
            s.textContent = Ae ? Ae.emptyScript : "";
            for (let O = 0; O < B; O++) s.append(S[O], be()), ae.nextNode(), c.push({ type: 2, index: ++n });
            s.append(S[B], be());
          }
        }
      } else if (s.nodeType === 8) if (s.data === yt) c.push({ type: 2, index: n });
      else {
        let S = -1;
        for (; (S = s.data.indexOf(ie, S + 1)) !== -1; ) c.push({ type: 7, index: n }), S += ie.length - 1;
      }
      n++;
    }
  }
  static createElement(e, t) {
    const i = oe.createElement("template");
    return i.innerHTML = e, i;
  }
}
function fe(a, e, t = a, i) {
  if (e === ee) return e;
  let s = i !== void 0 ? t._$Co?.[i] : t._$Cl;
  const n = xe(e) ? void 0 : e._$litDirective$;
  return s?.constructor !== n && (s?._$AO?.(!1), n === void 0 ? s = void 0 : (s = new n(a), s._$AT(a, t, i)), i !== void 0 ? (t._$Co ??= [])[i] = s : t._$Cl = s), s !== void 0 && (e = fe(a, s._$AS(a, e.values), s, i)), e;
}
class Gt {
  constructor(e, t) {
    this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(e) {
    const { el: { content: t }, parts: i } = this._$AD, s = (e?.creationScope ?? oe).importNode(t, !0);
    ae.currentNode = s;
    let n = ae.nextNode(), r = 0, l = 0, c = i[0];
    for (; c !== void 0; ) {
      if (r === c.index) {
        let b;
        c.type === 2 ? b = new ge(n, n.nextSibling, this, e) : c.type === 1 ? b = new c.ctor(n, c.name, c.strings, this, e) : c.type === 6 && (b = new Xt(n, this, e)), this._$AV.push(b), c = i[++l];
      }
      r !== c?.index && (n = ae.nextNode(), r++);
    }
    return ae.currentNode = oe, s;
  }
  p(e) {
    let t = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(e, i, t), t += i.strings.length - 2) : i._$AI(e[t])), t++;
  }
}
class ge {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, i, s) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = i, this.options = s, this._$Cv = s?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const t = this._$AM;
    return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, t = this) {
    e = fe(this, e, t), xe(e) ? e === A || e == null || e === "" ? (this._$AH !== A && this._$AR(), this._$AH = A) : e !== this._$AH && e !== ee && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : qt(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== A && xe(this._$AH) ? this._$AA.nextSibling.data = e : this.T(oe.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: i } = e, s = typeof i == "number" ? this._$AC(e) : (i.el === void 0 && (i.el = ye.createElement(kt(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === s) this._$AH.p(t);
    else {
      const n = new Gt(s, this), r = n.u(this.options);
      n.p(t), this.T(r), this._$AH = n;
    }
  }
  _$AC(e) {
    let t = nt.get(e.strings);
    return t === void 0 && nt.set(e.strings, t = new ye(e)), t;
  }
  k(e) {
    ze(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let i, s = 0;
    for (const n of e) s === t.length ? t.push(i = new ge(this.O(be()), this.O(be()), this, this.options)) : i = t[s], i._$AI(n), s++;
    s < t.length && (this._$AR(i && i._$AB.nextSibling, s), t.length = s);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const i = Ze(e).nextSibling;
      Ze(e).remove(), e = i;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class Re {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, i, s, n) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = e, this.name = t, this._$AM = s, this.options = n, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = A;
  }
  _$AI(e, t = this, i, s) {
    const n = this.strings;
    let r = !1;
    if (n === void 0) e = fe(this, e, t, 0), r = !xe(e) || e !== this._$AH && e !== ee, r && (this._$AH = e);
    else {
      const l = e;
      let c, b;
      for (e = n[0], c = 0; c < n.length - 1; c++) b = fe(this, l[i + c], t, c), b === ee && (b = this._$AH[c]), r ||= !xe(b) || b !== this._$AH[c], b === A ? e = A : e !== A && (e += (b ?? "") + n[c + 1]), this._$AH[c] = b;
    }
    r && !s && this.j(e);
  }
  j(e) {
    e === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class Vt extends Re {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === A ? void 0 : e;
  }
}
class Qt extends Re {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== A);
  }
}
class Kt extends Re {
  constructor(e, t, i, s, n) {
    super(e, t, i, s, n), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = fe(this, e, t, 0) ?? A) === ee) return;
    const i = this._$AH, s = e === A && i !== A || e.capture !== i.capture || e.once !== i.once || e.passive !== i.passive, n = e !== A && (i === A || s);
    s && this.element.removeEventListener(this.name, this, i), n && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class Xt {
  constructor(e, t, i) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    fe(this, e);
  }
}
const Wt = { I: ge }, Yt = He.litHtmlPolyfillSupport;
Yt?.(ye, ge), (He.litHtmlVersions ??= []).push("3.3.3");
const Jt = (a, e, t) => {
  const i = t?.renderBefore ?? e;
  let s = i._$litPart$;
  if (s === void 0) {
    const n = t?.renderBefore ?? null;
    i._$litPart$ = s = new ge(e.insertBefore(be(), n), n, void 0, t ?? {});
  }
  return s._$AI(a), s;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const qe = globalThis;
let pe = class extends ue {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Jt(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return ee;
  }
};
pe._$litElement$ = !0, pe.finalized = !0, qe.litElementHydrateSupport?.({ LitElement: pe });
const Zt = qe.litElementPolyfillSupport;
Zt?.({ LitElement: pe });
(qe.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const je = { ATTRIBUTE: 1, CHILD: 2 }, Fe = (a) => (...e) => ({ _$litDirective$: a, values: e });
let Ge = class {
  constructor(e) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(e, t, i) {
    this._$Ct = e, this._$AM = t, this._$Ci = i;
  }
  _$AS(e, t) {
    return this.update(e, t);
  }
  update(e, t) {
    return this.render(...t);
  }
};
/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const G = Fe(class extends Ge {
  constructor(a) {
    if (super(a), a.type !== je.ATTRIBUTE || a.name !== "class" || a.strings?.length > 2) throw Error("`classMap()` can only be used in the `class` attribute and must be the only part in the attribute.");
  }
  render(a) {
    return " " + Object.keys(a).filter((e) => a[e]).join(" ") + " ";
  }
  update(a, [e]) {
    if (this.st === void 0) {
      this.st = /* @__PURE__ */ new Set(), a.strings !== void 0 && (this.nt = new Set(a.strings.join(" ").split(/\s/).filter((i) => i !== "")));
      for (const i in e) e[i] && !this.nt?.has(i) && this.st.add(i);
      return this.render(e);
    }
    const t = a.element.classList;
    for (const i of this.st) i in e || (t.remove(i), this.st.delete(i));
    for (const i in e) {
      const s = !!e[i];
      s === this.st.has(i) || this.nt?.has(i) || (s ? (t.add(i), this.st.add(i)) : (t.remove(i), this.st.delete(i)));
    }
    return ee;
  }
});
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { I: ei } = Wt, at = (a) => a, ot = () => document.createComment(""), me = (a, e, t) => {
  const i = a._$AA.parentNode, s = e === void 0 ? a._$AB : e._$AA;
  if (t === void 0) {
    const n = i.insertBefore(ot(), s), r = i.insertBefore(ot(), s);
    t = new ei(n, r, a, a.options);
  } else {
    const n = t._$AB.nextSibling, r = t._$AM, l = r !== a;
    if (l) {
      let c;
      t._$AQ?.(a), t._$AM = a, t._$AP !== void 0 && (c = a._$AU) !== r._$AU && t._$AP(c);
    }
    if (n !== s || l) {
      let c = t._$AA;
      for (; c !== n; ) {
        const b = at(c).nextSibling;
        at(i).insertBefore(c, s), c = b;
      }
    }
  }
  return t;
}, ne = (a, e, t = a) => (a._$AI(e, t), a), ti = {}, ii = (a, e = ti) => a._$AH = e, si = (a) => a._$AH, Le = (a) => {
  a._$AR(), a._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const lt = (a, e, t) => {
  const i = /* @__PURE__ */ new Map();
  for (let s = e; s <= t; s++) i.set(a[s], s);
  return i;
}, ri = Fe(class extends Ge {
  constructor(a) {
    if (super(a), a.type !== je.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(a, e, t) {
    let i;
    t === void 0 ? t = e : e !== void 0 && (i = e);
    const s = [], n = [];
    let r = 0;
    for (const l of a) s[r] = i ? i(l, r) : r, n[r] = t(l, r), r++;
    return { values: n, keys: s };
  }
  render(a, e, t) {
    return this.dt(a, e, t).values;
  }
  update(a, [e, t, i]) {
    const s = si(a), { values: n, keys: r } = this.dt(e, t, i);
    if (!Array.isArray(s)) return this.ut = r, n;
    const l = this.ut ??= [], c = [];
    let b, P, S = 0, B = s.length - 1, O = 0, z = n.length - 1;
    for (; S <= B && O <= z; ) if (s[S] === null) S++;
    else if (s[B] === null) B--;
    else if (l[S] === r[O]) c[O] = ne(s[S], n[O]), S++, O++;
    else if (l[B] === r[z]) c[z] = ne(s[B], n[z]), B--, z--;
    else if (l[S] === r[z]) c[z] = ne(s[S], n[z]), me(a, c[z + 1], s[S]), S++, z--;
    else if (l[B] === r[O]) c[O] = ne(s[B], n[O]), me(a, s[S], s[B]), B--, O++;
    else if (b === void 0 && (b = lt(r, O, z), P = lt(l, S, B)), b.has(l[S])) if (b.has(l[B])) {
      const Q = P.get(r[O]), te = Q !== void 0 ? s[Q] : null;
      if (te === null) {
        const se = me(a, s[S]);
        ne(se, n[O]), c[O] = se;
      } else c[O] = ne(te, n[O]), me(a, s[S], te), s[Q] = null;
      O++;
    } else Le(s[B]), B--;
    else Le(s[S]), S++;
    for (; O <= z; ) {
      const Q = me(a, c[z + 1]);
      ne(Q, n[O]), c[O++] = Q;
    }
    for (; S <= B; ) {
      const Q = s[S++];
      Q !== null && Le(Q);
    }
    return this.ut = r, ii(a, c), ee;
  }
});
/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const At = "important", ni = " !" + At, ct = Fe(class extends Ge {
  constructor(a) {
    if (super(a), a.type !== je.ATTRIBUTE || a.name !== "style" || a.strings?.length > 2) throw Error("The `styleMap` directive must be used in the `style` attribute and must be the only part in the attribute.");
  }
  render(a) {
    return Object.keys(a).reduce((e, t) => {
      const i = a[t];
      return i == null ? e : e + `${t = t.includes("-") ? t : t.replace(/(?:^(webkit|moz|ms|o)|)(?=[A-Z])/g, "-$&").toLowerCase()}:${i};`;
    }, "");
  }
  update(a, [e]) {
    const { style: t } = a.element;
    if (this.ft === void 0) return this.ft = new Set(Object.keys(e)), this.render(e);
    for (const i of this.ft) e[i] == null && (this.ft.delete(i), i.includes("-") ? t.removeProperty(i) : t[i] = null);
    for (const i in e) {
      const s = e[i];
      if (s != null) {
        this.ft.add(i);
        const n = typeof s == "string" && s.endsWith(ni);
        i.includes("-") || n ? t.setProperty(i, n ? s.slice(0, -11) : s, n ? At : "") : t[i] = s;
      }
    }
    return ee;
  }
});
function ai(a) {
  return a && a.__esModule && Object.prototype.hasOwnProperty.call(a, "default") ? a.default : a;
}
var De = { exports: {} }, dt;
function oi() {
  return dt || (dt = 1, (function(a, e) {
    var t = (function() {
      var i = function(C, R) {
        var x = 236, k = 17, p = C, w = n[R], h = null, o = 0, $ = null, _ = [], y = {}, D = function(f, g) {
          o = p * 4 + 17, h = (function(u) {
            for (var v = new Array(u), m = 0; m < u; m += 1) {
              v[m] = new Array(u);
              for (var M = 0; M < u; M += 1)
                v[m][M] = null;
            }
            return v;
          })(o), N(0, 0), N(o - 7, 0), N(0, o - 7), V(), j(), J(f, g), p >= 7 && Y(f), $ == null && ($ = Rt(p, w, _)), Z($, g);
        }, N = function(f, g) {
          for (var u = -1; u <= 7; u += 1)
            if (!(f + u <= -1 || o <= f + u))
              for (var v = -1; v <= 7; v += 1)
                g + v <= -1 || o <= g + v || (0 <= u && u <= 6 && (v == 0 || v == 6) || 0 <= v && v <= 6 && (u == 0 || u == 6) || 2 <= u && u <= 4 && 2 <= v && v <= 4 ? h[f + u][g + v] = !0 : h[f + u][g + v] = !1);
        }, H = function() {
          for (var f = 0, g = 0, u = 0; u < 8; u += 1) {
            D(!0, u);
            var v = l.getLostPoint(y);
            (u == 0 || f > v) && (f = v, g = u);
          }
          return g;
        }, j = function() {
          for (var f = 8; f < o - 8; f += 1)
            h[f][6] == null && (h[f][6] = f % 2 == 0);
          for (var g = 8; g < o - 8; g += 1)
            h[6][g] == null && (h[6][g] = g % 2 == 0);
        }, V = function() {
          for (var f = l.getPatternPosition(p), g = 0; g < f.length; g += 1)
            for (var u = 0; u < f.length; u += 1) {
              var v = f[g], m = f[u];
              if (h[v][m] == null)
                for (var M = -2; M <= 2; M += 1)
                  for (var T = -2; T <= 2; T += 1)
                    M == -2 || M == 2 || T == -2 || T == 2 || M == 0 && T == 0 ? h[v + M][m + T] = !0 : h[v + M][m + T] = !1;
            }
        }, Y = function(f) {
          for (var g = l.getBCHTypeNumber(p), u = 0; u < 18; u += 1) {
            var v = !f && (g >> u & 1) == 1;
            h[Math.floor(u / 3)][u % 3 + o - 8 - 3] = v;
          }
          for (var u = 0; u < 18; u += 1) {
            var v = !f && (g >> u & 1) == 1;
            h[u % 3 + o - 8 - 3][Math.floor(u / 3)] = v;
          }
        }, J = function(f, g) {
          for (var u = w << 3 | g, v = l.getBCHTypeInfo(u), m = 0; m < 15; m += 1) {
            var M = !f && (v >> m & 1) == 1;
            m < 6 ? h[m][8] = M : m < 8 ? h[m + 1][8] = M : h[o - 15 + m][8] = M;
          }
          for (var m = 0; m < 15; m += 1) {
            var M = !f && (v >> m & 1) == 1;
            m < 8 ? h[8][o - m - 1] = M : m < 9 ? h[8][15 - m - 1 + 1] = M : h[8][15 - m - 1] = M;
          }
          h[o - 8][8] = !f;
        }, Z = function(f, g) {
          for (var u = -1, v = o - 1, m = 7, M = 0, T = l.getMaskFunction(g), E = o - 1; E > 0; E -= 2)
            for (E == 6 && (E -= 1); ; ) {
              for (var q = 0; q < 2; q += 1)
                if (h[v][E - q] == null) {
                  var F = !1;
                  M < f.length && (F = (f[M] >>> m & 1) == 1);
                  var L = T(v, E - q);
                  L && (F = !F), h[v][E - q] = F, m -= 1, m == -1 && (M += 1, m = 7);
                }
              if (v += u, v < 0 || o <= v) {
                v -= u, u = -u;
                break;
              }
            }
        }, le = function(f, g) {
          for (var u = 0, v = 0, m = 0, M = new Array(g.length), T = new Array(g.length), E = 0; E < g.length; E += 1) {
            var q = g[E].dataCount, F = g[E].totalCount - q;
            v = Math.max(v, q), m = Math.max(m, F), M[E] = new Array(q);
            for (var L = 0; L < M[E].length; L += 1)
              M[E][L] = 255 & f.getBuffer()[L + u];
            u += q;
            var K = l.getErrorCorrectPolynomial(F), X = b(M[E], K.getLength() - 1), Ve = X.mod(K);
            T[E] = new Array(K.getLength() - 1);
            for (var L = 0; L < T[E].length; L += 1) {
              var Qe = L + Ve.getLength() - T[E].length;
              T[E][L] = Qe >= 0 ? Ve.getAt(Qe) : 0;
            }
          }
          for (var Ke = 0, L = 0; L < g.length; L += 1)
            Ke += g[L].totalCount;
          for (var Te = new Array(Ke), $e = 0, L = 0; L < v; L += 1)
            for (var E = 0; E < g.length; E += 1)
              L < M[E].length && (Te[$e] = M[E][L], $e += 1);
          for (var L = 0; L < m; L += 1)
            for (var E = 0; E < g.length; E += 1)
              L < T[E].length && (Te[$e] = T[E][L], $e += 1);
          return Te;
        }, Rt = function(f, g, u) {
          for (var v = P.getRSBlocks(f, g), m = S(), M = 0; M < u.length; M += 1) {
            var T = u[M];
            m.put(T.getMode(), 4), m.put(T.getLength(), l.getLengthInBits(T.getMode(), f)), T.write(m);
          }
          for (var E = 0, M = 0; M < v.length; M += 1)
            E += v[M].dataCount;
          if (m.getLengthInBits() > E * 8)
            throw "code length overflow. (" + m.getLengthInBits() + ">" + E * 8 + ")";
          for (m.getLengthInBits() + 4 <= E * 8 && m.put(0, 4); m.getLengthInBits() % 8 != 0; )
            m.putBit(!1);
          for (; !(m.getLengthInBits() >= E * 8 || (m.put(x, 8), m.getLengthInBits() >= E * 8)); )
            m.put(k, 8);
          return le(m, v);
        };
        y.addData = function(f, g) {
          g = g || "Byte";
          var u = null;
          switch (g) {
            case "Numeric":
              u = B(f);
              break;
            case "Alphanumeric":
              u = O(f);
              break;
            case "Byte":
              u = z(f);
              break;
            case "Kanji":
              u = Q(f);
              break;
            default:
              throw "mode:" + g;
          }
          _.push(u), $ = null;
        }, y.isDark = function(f, g) {
          if (f < 0 || o <= f || g < 0 || o <= g)
            throw f + "," + g;
          return h[f][g];
        }, y.getModuleCount = function() {
          return o;
        }, y.make = function() {
          if (p < 1) {
            for (var f = 1; f < 40; f++) {
              for (var g = P.getRSBlocks(f, w), u = S(), v = 0; v < _.length; v++) {
                var m = _[v];
                u.put(m.getMode(), 4), u.put(m.getLength(), l.getLengthInBits(m.getMode(), f)), m.write(u);
              }
              for (var M = 0, v = 0; v < g.length; v++)
                M += g[v].dataCount;
              if (u.getLengthInBits() <= M * 8)
                break;
            }
            p = f;
          }
          D(!1, H());
        }, y.createTableTag = function(f, g) {
          f = f || 2, g = typeof g > "u" ? f * 4 : g;
          var u = "";
          u += '<table style="', u += " border-width: 0px; border-style: none;", u += " border-collapse: collapse;", u += " padding: 0px; margin: " + g + "px;", u += '">', u += "<tbody>";
          for (var v = 0; v < y.getModuleCount(); v += 1) {
            u += "<tr>";
            for (var m = 0; m < y.getModuleCount(); m += 1)
              u += '<td style="', u += " border-width: 0px; border-style: none;", u += " border-collapse: collapse;", u += " padding: 0px; margin: 0px;", u += " width: " + f + "px;", u += " height: " + f + "px;", u += " background-color: ", u += y.isDark(v, m) ? "#000000" : "#ffffff", u += ";", u += '"/>';
            u += "</tr>";
          }
          return u += "</tbody>", u += "</table>", u;
        }, y.createSvgTag = function(f, g, u, v) {
          var m = {};
          typeof arguments[0] == "object" && (m = arguments[0], f = m.cellSize, g = m.margin, u = m.alt, v = m.title), f = f || 2, g = typeof g > "u" ? f * 4 : g, u = typeof u == "string" ? { text: u } : u || {}, u.text = u.text || null, u.id = u.text ? u.id || "qrcode-description" : null, v = typeof v == "string" ? { text: v } : v || {}, v.text = v.text || null, v.id = v.text ? v.id || "qrcode-title" : null;
          var M = y.getModuleCount() * f + g * 2, T, E, q, F, L = "", K;
          for (K = "l" + f + ",0 0," + f + " -" + f + ",0 0,-" + f + "z ", L += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"', L += m.scalable ? "" : ' width="' + M + 'px" height="' + M + 'px"', L += ' viewBox="0 0 ' + M + " " + M + '" ', L += ' preserveAspectRatio="xMinYMin meet"', L += v.text || u.text ? ' role="img" aria-labelledby="' + ce([v.id, u.id].join(" ").trim()) + '"' : "", L += ">", L += v.text ? '<title id="' + ce(v.id) + '">' + ce(v.text) + "</title>" : "", L += u.text ? '<description id="' + ce(u.id) + '">' + ce(u.text) + "</description>" : "", L += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>', L += '<path d="', q = 0; q < y.getModuleCount(); q += 1)
            for (F = q * f + g, T = 0; T < y.getModuleCount(); T += 1)
              y.isDark(q, T) && (E = T * f + g, L += "M" + E + "," + F + K);
          return L += '" stroke="transparent" fill="black"/>', L += "</svg>", L;
        }, y.createDataURL = function(f, g) {
          f = f || 2, g = typeof g > "u" ? f * 4 : g;
          var u = y.getModuleCount() * f + g * 2, v = g, m = u - g;
          return W(u, u, function(M, T) {
            if (v <= M && M < m && v <= T && T < m) {
              var E = Math.floor((M - v) / f), q = Math.floor((T - v) / f);
              return y.isDark(q, E) ? 0 : 1;
            } else
              return 1;
          });
        }, y.createImgTag = function(f, g, u) {
          f = f || 2, g = typeof g > "u" ? f * 4 : g;
          var v = y.getModuleCount() * f + g * 2, m = "";
          return m += "<img", m += ' src="', m += y.createDataURL(f, g), m += '"', m += ' width="', m += v, m += '"', m += ' height="', m += v, m += '"', u && (m += ' alt="', m += ce(u), m += '"'), m += "/>", m;
        };
        var ce = function(f) {
          for (var g = "", u = 0; u < f.length; u += 1) {
            var v = f.charAt(u);
            switch (v) {
              case "<":
                g += "&lt;";
                break;
              case ">":
                g += "&gt;";
                break;
              case "&":
                g += "&amp;";
                break;
              case '"':
                g += "&quot;";
                break;
              default:
                g += v;
                break;
            }
          }
          return g;
        }, Et = function(f) {
          var g = 1;
          f = typeof f > "u" ? g * 2 : f;
          var u = y.getModuleCount() * g + f * 2, v = f, m = u - f, M, T, E, q, F, L = {
            "██": "█",
            "█ ": "▀",
            " █": "▄",
            "  ": " "
          }, K = {
            "██": "▀",
            "█ ": "▀",
            " █": " ",
            "  ": " "
          }, X = "";
          for (M = 0; M < u; M += 2) {
            for (E = Math.floor((M - v) / g), q = Math.floor((M + 1 - v) / g), T = 0; T < u; T += 1)
              F = "█", v <= T && T < m && v <= M && M < m && y.isDark(E, Math.floor((T - v) / g)) && (F = " "), v <= T && T < m && v <= M + 1 && M + 1 < m && y.isDark(q, Math.floor((T - v) / g)) ? F += " " : F += "█", X += f < 1 && M + 1 >= m ? K[F] : L[F];
            X += `
`;
          }
          return u % 2 && f > 0 ? X.substring(0, X.length - u - 1) + Array(u + 1).join("▀") : X.substring(0, X.length - 1);
        };
        return y.createASCII = function(f, g) {
          if (f = f || 1, f < 2)
            return Et(g);
          f -= 1, g = typeof g > "u" ? f * 2 : g;
          var u = y.getModuleCount() * f + g * 2, v = g, m = u - g, M, T, E, q, F = Array(f + 1).join("██"), L = Array(f + 1).join("  "), K = "", X = "";
          for (M = 0; M < u; M += 1) {
            for (E = Math.floor((M - v) / f), X = "", T = 0; T < u; T += 1)
              q = 1, v <= T && T < m && v <= M && M < m && y.isDark(E, Math.floor((T - v) / f)) && (q = 0), X += q ? F : L;
            for (E = 0; E < f; E += 1)
              K += X + `
`;
          }
          return K.substring(0, K.length - 1);
        }, y.renderTo2dContext = function(f, g) {
          g = g || 2;
          for (var u = y.getModuleCount(), v = 0; v < u; v++)
            for (var m = 0; m < u; m++)
              f.fillStyle = y.isDark(v, m) ? "black" : "white", f.fillRect(v * g, m * g, g, g);
        }, y;
      };
      i.stringToBytesFuncs = {
        default: function(C) {
          for (var R = [], x = 0; x < C.length; x += 1) {
            var k = C.charCodeAt(x);
            R.push(k & 255);
          }
          return R;
        }
      }, i.stringToBytes = i.stringToBytesFuncs.default, i.createStringToBytes = function(C, R) {
        var x = (function() {
          for (var p = Ee(C), w = function() {
            var j = p.read();
            if (j == -1) throw "eof";
            return j;
          }, h = 0, o = {}; ; ) {
            var $ = p.read();
            if ($ == -1) break;
            var _ = w(), y = w(), D = w(), N = String.fromCharCode($ << 8 | _), H = y << 8 | D;
            o[N] = H, h += 1;
          }
          if (h != R)
            throw h + " != " + R;
          return o;
        })(), k = 63;
        return function(p) {
          for (var w = [], h = 0; h < p.length; h += 1) {
            var o = p.charCodeAt(h);
            if (o < 128)
              w.push(o);
            else {
              var $ = x[p.charAt(h)];
              typeof $ == "number" ? ($ & 255) == $ ? w.push($) : (w.push($ >>> 8), w.push($ & 255)) : w.push(k);
            }
          }
          return w;
        };
      };
      var s = {
        MODE_NUMBER: 1,
        MODE_ALPHA_NUM: 2,
        MODE_8BIT_BYTE: 4,
        MODE_KANJI: 8
      }, n = {
        L: 1,
        M: 0,
        Q: 3,
        H: 2
      }, r = {
        PATTERN000: 0,
        PATTERN001: 1,
        PATTERN010: 2,
        PATTERN011: 3,
        PATTERN100: 4,
        PATTERN101: 5,
        PATTERN110: 6,
        PATTERN111: 7
      }, l = (function() {
        var C = [
          [],
          [6, 18],
          [6, 22],
          [6, 26],
          [6, 30],
          [6, 34],
          [6, 22, 38],
          [6, 24, 42],
          [6, 26, 46],
          [6, 28, 50],
          [6, 30, 54],
          [6, 32, 58],
          [6, 34, 62],
          [6, 26, 46, 66],
          [6, 26, 48, 70],
          [6, 26, 50, 74],
          [6, 30, 54, 78],
          [6, 30, 56, 82],
          [6, 30, 58, 86],
          [6, 34, 62, 90],
          [6, 28, 50, 72, 94],
          [6, 26, 50, 74, 98],
          [6, 30, 54, 78, 102],
          [6, 28, 54, 80, 106],
          [6, 32, 58, 84, 110],
          [6, 30, 58, 86, 114],
          [6, 34, 62, 90, 118],
          [6, 26, 50, 74, 98, 122],
          [6, 30, 54, 78, 102, 126],
          [6, 26, 52, 78, 104, 130],
          [6, 30, 56, 82, 108, 134],
          [6, 34, 60, 86, 112, 138],
          [6, 30, 58, 86, 114, 142],
          [6, 34, 62, 90, 118, 146],
          [6, 30, 54, 78, 102, 126, 150],
          [6, 24, 50, 76, 102, 128, 154],
          [6, 28, 54, 80, 106, 132, 158],
          [6, 32, 58, 84, 110, 136, 162],
          [6, 26, 54, 82, 110, 138, 166],
          [6, 30, 58, 86, 114, 142, 170]
        ], R = 1335, x = 7973, k = 21522, p = {}, w = function(h) {
          for (var o = 0; h != 0; )
            o += 1, h >>>= 1;
          return o;
        };
        return p.getBCHTypeInfo = function(h) {
          for (var o = h << 10; w(o) - w(R) >= 0; )
            o ^= R << w(o) - w(R);
          return (h << 10 | o) ^ k;
        }, p.getBCHTypeNumber = function(h) {
          for (var o = h << 12; w(o) - w(x) >= 0; )
            o ^= x << w(o) - w(x);
          return h << 12 | o;
        }, p.getPatternPosition = function(h) {
          return C[h - 1];
        }, p.getMaskFunction = function(h) {
          switch (h) {
            case r.PATTERN000:
              return function(o, $) {
                return (o + $) % 2 == 0;
              };
            case r.PATTERN001:
              return function(o, $) {
                return o % 2 == 0;
              };
            case r.PATTERN010:
              return function(o, $) {
                return $ % 3 == 0;
              };
            case r.PATTERN011:
              return function(o, $) {
                return (o + $) % 3 == 0;
              };
            case r.PATTERN100:
              return function(o, $) {
                return (Math.floor(o / 2) + Math.floor($ / 3)) % 2 == 0;
              };
            case r.PATTERN101:
              return function(o, $) {
                return o * $ % 2 + o * $ % 3 == 0;
              };
            case r.PATTERN110:
              return function(o, $) {
                return (o * $ % 2 + o * $ % 3) % 2 == 0;
              };
            case r.PATTERN111:
              return function(o, $) {
                return (o * $ % 3 + (o + $) % 2) % 2 == 0;
              };
            default:
              throw "bad maskPattern:" + h;
          }
        }, p.getErrorCorrectPolynomial = function(h) {
          for (var o = b([1], 0), $ = 0; $ < h; $ += 1)
            o = o.multiply(b([1, c.gexp($)], 0));
          return o;
        }, p.getLengthInBits = function(h, o) {
          if (1 <= o && o < 10)
            switch (h) {
              case s.MODE_NUMBER:
                return 10;
              case s.MODE_ALPHA_NUM:
                return 9;
              case s.MODE_8BIT_BYTE:
                return 8;
              case s.MODE_KANJI:
                return 8;
              default:
                throw "mode:" + h;
            }
          else if (o < 27)
            switch (h) {
              case s.MODE_NUMBER:
                return 12;
              case s.MODE_ALPHA_NUM:
                return 11;
              case s.MODE_8BIT_BYTE:
                return 16;
              case s.MODE_KANJI:
                return 10;
              default:
                throw "mode:" + h;
            }
          else if (o < 41)
            switch (h) {
              case s.MODE_NUMBER:
                return 14;
              case s.MODE_ALPHA_NUM:
                return 13;
              case s.MODE_8BIT_BYTE:
                return 16;
              case s.MODE_KANJI:
                return 12;
              default:
                throw "mode:" + h;
            }
          else
            throw "type:" + o;
        }, p.getLostPoint = function(h) {
          for (var o = h.getModuleCount(), $ = 0, _ = 0; _ < o; _ += 1)
            for (var y = 0; y < o; y += 1) {
              for (var D = 0, N = h.isDark(_, y), H = -1; H <= 1; H += 1)
                if (!(_ + H < 0 || o <= _ + H))
                  for (var j = -1; j <= 1; j += 1)
                    y + j < 0 || o <= y + j || H == 0 && j == 0 || N == h.isDark(_ + H, y + j) && (D += 1);
              D > 5 && ($ += 3 + D - 5);
            }
          for (var _ = 0; _ < o - 1; _ += 1)
            for (var y = 0; y < o - 1; y += 1) {
              var V = 0;
              h.isDark(_, y) && (V += 1), h.isDark(_ + 1, y) && (V += 1), h.isDark(_, y + 1) && (V += 1), h.isDark(_ + 1, y + 1) && (V += 1), (V == 0 || V == 4) && ($ += 3);
            }
          for (var _ = 0; _ < o; _ += 1)
            for (var y = 0; y < o - 6; y += 1)
              h.isDark(_, y) && !h.isDark(_, y + 1) && h.isDark(_, y + 2) && h.isDark(_, y + 3) && h.isDark(_, y + 4) && !h.isDark(_, y + 5) && h.isDark(_, y + 6) && ($ += 40);
          for (var y = 0; y < o; y += 1)
            for (var _ = 0; _ < o - 6; _ += 1)
              h.isDark(_, y) && !h.isDark(_ + 1, y) && h.isDark(_ + 2, y) && h.isDark(_ + 3, y) && h.isDark(_ + 4, y) && !h.isDark(_ + 5, y) && h.isDark(_ + 6, y) && ($ += 40);
          for (var Y = 0, y = 0; y < o; y += 1)
            for (var _ = 0; _ < o; _ += 1)
              h.isDark(_, y) && (Y += 1);
          var J = Math.abs(100 * Y / o / o - 50) / 5;
          return $ += J * 10, $;
        }, p;
      })(), c = (function() {
        for (var C = new Array(256), R = new Array(256), x = 0; x < 8; x += 1)
          C[x] = 1 << x;
        for (var x = 8; x < 256; x += 1)
          C[x] = C[x - 4] ^ C[x - 5] ^ C[x - 6] ^ C[x - 8];
        for (var x = 0; x < 255; x += 1)
          R[C[x]] = x;
        var k = {};
        return k.glog = function(p) {
          if (p < 1)
            throw "glog(" + p + ")";
          return R[p];
        }, k.gexp = function(p) {
          for (; p < 0; )
            p += 255;
          for (; p >= 256; )
            p -= 255;
          return C[p];
        }, k;
      })();
      function b(C, R) {
        if (typeof C.length > "u")
          throw C.length + "/" + R;
        var x = (function() {
          for (var p = 0; p < C.length && C[p] == 0; )
            p += 1;
          for (var w = new Array(C.length - p + R), h = 0; h < C.length - p; h += 1)
            w[h] = C[h + p];
          return w;
        })(), k = {};
        return k.getAt = function(p) {
          return x[p];
        }, k.getLength = function() {
          return x.length;
        }, k.multiply = function(p) {
          for (var w = new Array(k.getLength() + p.getLength() - 1), h = 0; h < k.getLength(); h += 1)
            for (var o = 0; o < p.getLength(); o += 1)
              w[h + o] ^= c.gexp(c.glog(k.getAt(h)) + c.glog(p.getAt(o)));
          return b(w, 0);
        }, k.mod = function(p) {
          if (k.getLength() - p.getLength() < 0)
            return k;
          for (var w = c.glog(k.getAt(0)) - c.glog(p.getAt(0)), h = new Array(k.getLength()), o = 0; o < k.getLength(); o += 1)
            h[o] = k.getAt(o);
          for (var o = 0; o < p.getLength(); o += 1)
            h[o] ^= c.gexp(c.glog(p.getAt(o)) + w);
          return b(h, 0).mod(p);
        }, k;
      }
      var P = (function() {
        var C = [
          // L
          // M
          // Q
          // H
          // 1
          [1, 26, 19],
          [1, 26, 16],
          [1, 26, 13],
          [1, 26, 9],
          // 2
          [1, 44, 34],
          [1, 44, 28],
          [1, 44, 22],
          [1, 44, 16],
          // 3
          [1, 70, 55],
          [1, 70, 44],
          [2, 35, 17],
          [2, 35, 13],
          // 4
          [1, 100, 80],
          [2, 50, 32],
          [2, 50, 24],
          [4, 25, 9],
          // 5
          [1, 134, 108],
          [2, 67, 43],
          [2, 33, 15, 2, 34, 16],
          [2, 33, 11, 2, 34, 12],
          // 6
          [2, 86, 68],
          [4, 43, 27],
          [4, 43, 19],
          [4, 43, 15],
          // 7
          [2, 98, 78],
          [4, 49, 31],
          [2, 32, 14, 4, 33, 15],
          [4, 39, 13, 1, 40, 14],
          // 8
          [2, 121, 97],
          [2, 60, 38, 2, 61, 39],
          [4, 40, 18, 2, 41, 19],
          [4, 40, 14, 2, 41, 15],
          // 9
          [2, 146, 116],
          [3, 58, 36, 2, 59, 37],
          [4, 36, 16, 4, 37, 17],
          [4, 36, 12, 4, 37, 13],
          // 10
          [2, 86, 68, 2, 87, 69],
          [4, 69, 43, 1, 70, 44],
          [6, 43, 19, 2, 44, 20],
          [6, 43, 15, 2, 44, 16],
          // 11
          [4, 101, 81],
          [1, 80, 50, 4, 81, 51],
          [4, 50, 22, 4, 51, 23],
          [3, 36, 12, 8, 37, 13],
          // 12
          [2, 116, 92, 2, 117, 93],
          [6, 58, 36, 2, 59, 37],
          [4, 46, 20, 6, 47, 21],
          [7, 42, 14, 4, 43, 15],
          // 13
          [4, 133, 107],
          [8, 59, 37, 1, 60, 38],
          [8, 44, 20, 4, 45, 21],
          [12, 33, 11, 4, 34, 12],
          // 14
          [3, 145, 115, 1, 146, 116],
          [4, 64, 40, 5, 65, 41],
          [11, 36, 16, 5, 37, 17],
          [11, 36, 12, 5, 37, 13],
          // 15
          [5, 109, 87, 1, 110, 88],
          [5, 65, 41, 5, 66, 42],
          [5, 54, 24, 7, 55, 25],
          [11, 36, 12, 7, 37, 13],
          // 16
          [5, 122, 98, 1, 123, 99],
          [7, 73, 45, 3, 74, 46],
          [15, 43, 19, 2, 44, 20],
          [3, 45, 15, 13, 46, 16],
          // 17
          [1, 135, 107, 5, 136, 108],
          [10, 74, 46, 1, 75, 47],
          [1, 50, 22, 15, 51, 23],
          [2, 42, 14, 17, 43, 15],
          // 18
          [5, 150, 120, 1, 151, 121],
          [9, 69, 43, 4, 70, 44],
          [17, 50, 22, 1, 51, 23],
          [2, 42, 14, 19, 43, 15],
          // 19
          [3, 141, 113, 4, 142, 114],
          [3, 70, 44, 11, 71, 45],
          [17, 47, 21, 4, 48, 22],
          [9, 39, 13, 16, 40, 14],
          // 20
          [3, 135, 107, 5, 136, 108],
          [3, 67, 41, 13, 68, 42],
          [15, 54, 24, 5, 55, 25],
          [15, 43, 15, 10, 44, 16],
          // 21
          [4, 144, 116, 4, 145, 117],
          [17, 68, 42],
          [17, 50, 22, 6, 51, 23],
          [19, 46, 16, 6, 47, 17],
          // 22
          [2, 139, 111, 7, 140, 112],
          [17, 74, 46],
          [7, 54, 24, 16, 55, 25],
          [34, 37, 13],
          // 23
          [4, 151, 121, 5, 152, 122],
          [4, 75, 47, 14, 76, 48],
          [11, 54, 24, 14, 55, 25],
          [16, 45, 15, 14, 46, 16],
          // 24
          [6, 147, 117, 4, 148, 118],
          [6, 73, 45, 14, 74, 46],
          [11, 54, 24, 16, 55, 25],
          [30, 46, 16, 2, 47, 17],
          // 25
          [8, 132, 106, 4, 133, 107],
          [8, 75, 47, 13, 76, 48],
          [7, 54, 24, 22, 55, 25],
          [22, 45, 15, 13, 46, 16],
          // 26
          [10, 142, 114, 2, 143, 115],
          [19, 74, 46, 4, 75, 47],
          [28, 50, 22, 6, 51, 23],
          [33, 46, 16, 4, 47, 17],
          // 27
          [8, 152, 122, 4, 153, 123],
          [22, 73, 45, 3, 74, 46],
          [8, 53, 23, 26, 54, 24],
          [12, 45, 15, 28, 46, 16],
          // 28
          [3, 147, 117, 10, 148, 118],
          [3, 73, 45, 23, 74, 46],
          [4, 54, 24, 31, 55, 25],
          [11, 45, 15, 31, 46, 16],
          // 29
          [7, 146, 116, 7, 147, 117],
          [21, 73, 45, 7, 74, 46],
          [1, 53, 23, 37, 54, 24],
          [19, 45, 15, 26, 46, 16],
          // 30
          [5, 145, 115, 10, 146, 116],
          [19, 75, 47, 10, 76, 48],
          [15, 54, 24, 25, 55, 25],
          [23, 45, 15, 25, 46, 16],
          // 31
          [13, 145, 115, 3, 146, 116],
          [2, 74, 46, 29, 75, 47],
          [42, 54, 24, 1, 55, 25],
          [23, 45, 15, 28, 46, 16],
          // 32
          [17, 145, 115],
          [10, 74, 46, 23, 75, 47],
          [10, 54, 24, 35, 55, 25],
          [19, 45, 15, 35, 46, 16],
          // 33
          [17, 145, 115, 1, 146, 116],
          [14, 74, 46, 21, 75, 47],
          [29, 54, 24, 19, 55, 25],
          [11, 45, 15, 46, 46, 16],
          // 34
          [13, 145, 115, 6, 146, 116],
          [14, 74, 46, 23, 75, 47],
          [44, 54, 24, 7, 55, 25],
          [59, 46, 16, 1, 47, 17],
          // 35
          [12, 151, 121, 7, 152, 122],
          [12, 75, 47, 26, 76, 48],
          [39, 54, 24, 14, 55, 25],
          [22, 45, 15, 41, 46, 16],
          // 36
          [6, 151, 121, 14, 152, 122],
          [6, 75, 47, 34, 76, 48],
          [46, 54, 24, 10, 55, 25],
          [2, 45, 15, 64, 46, 16],
          // 37
          [17, 152, 122, 4, 153, 123],
          [29, 74, 46, 14, 75, 47],
          [49, 54, 24, 10, 55, 25],
          [24, 45, 15, 46, 46, 16],
          // 38
          [4, 152, 122, 18, 153, 123],
          [13, 74, 46, 32, 75, 47],
          [48, 54, 24, 14, 55, 25],
          [42, 45, 15, 32, 46, 16],
          // 39
          [20, 147, 117, 4, 148, 118],
          [40, 75, 47, 7, 76, 48],
          [43, 54, 24, 22, 55, 25],
          [10, 45, 15, 67, 46, 16],
          // 40
          [19, 148, 118, 6, 149, 119],
          [18, 75, 47, 31, 76, 48],
          [34, 54, 24, 34, 55, 25],
          [20, 45, 15, 61, 46, 16]
        ], R = function(p, w) {
          var h = {};
          return h.totalCount = p, h.dataCount = w, h;
        }, x = {}, k = function(p, w) {
          switch (w) {
            case n.L:
              return C[(p - 1) * 4 + 0];
            case n.M:
              return C[(p - 1) * 4 + 1];
            case n.Q:
              return C[(p - 1) * 4 + 2];
            case n.H:
              return C[(p - 1) * 4 + 3];
            default:
              return;
          }
        };
        return x.getRSBlocks = function(p, w) {
          var h = k(p, w);
          if (typeof h > "u")
            throw "bad rs block @ typeNumber:" + p + "/errorCorrectionLevel:" + w;
          for (var o = h.length / 3, $ = [], _ = 0; _ < o; _ += 1)
            for (var y = h[_ * 3 + 0], D = h[_ * 3 + 1], N = h[_ * 3 + 2], H = 0; H < y; H += 1)
              $.push(R(D, N));
          return $;
        }, x;
      })(), S = function() {
        var C = [], R = 0, x = {};
        return x.getBuffer = function() {
          return C;
        }, x.getAt = function(k) {
          var p = Math.floor(k / 8);
          return (C[p] >>> 7 - k % 8 & 1) == 1;
        }, x.put = function(k, p) {
          for (var w = 0; w < p; w += 1)
            x.putBit((k >>> p - w - 1 & 1) == 1);
        }, x.getLengthInBits = function() {
          return R;
        }, x.putBit = function(k) {
          var p = Math.floor(R / 8);
          C.length <= p && C.push(0), k && (C[p] |= 128 >>> R % 8), R += 1;
        }, x;
      }, B = function(C) {
        var R = s.MODE_NUMBER, x = C, k = {};
        k.getMode = function() {
          return R;
        }, k.getLength = function(h) {
          return x.length;
        }, k.write = function(h) {
          for (var o = x, $ = 0; $ + 2 < o.length; )
            h.put(p(o.substring($, $ + 3)), 10), $ += 3;
          $ < o.length && (o.length - $ == 1 ? h.put(p(o.substring($, $ + 1)), 4) : o.length - $ == 2 && h.put(p(o.substring($, $ + 2)), 7));
        };
        var p = function(h) {
          for (var o = 0, $ = 0; $ < h.length; $ += 1)
            o = o * 10 + w(h.charAt($));
          return o;
        }, w = function(h) {
          if ("0" <= h && h <= "9")
            return h.charCodeAt(0) - 48;
          throw "illegal char :" + h;
        };
        return k;
      }, O = function(C) {
        var R = s.MODE_ALPHA_NUM, x = C, k = {};
        k.getMode = function() {
          return R;
        }, k.getLength = function(w) {
          return x.length;
        }, k.write = function(w) {
          for (var h = x, o = 0; o + 1 < h.length; )
            w.put(
              p(h.charAt(o)) * 45 + p(h.charAt(o + 1)),
              11
            ), o += 2;
          o < h.length && w.put(p(h.charAt(o)), 6);
        };
        var p = function(w) {
          if ("0" <= w && w <= "9")
            return w.charCodeAt(0) - 48;
          if ("A" <= w && w <= "Z")
            return w.charCodeAt(0) - 65 + 10;
          switch (w) {
            case " ":
              return 36;
            case "$":
              return 37;
            case "%":
              return 38;
            case "*":
              return 39;
            case "+":
              return 40;
            case "-":
              return 41;
            case ".":
              return 42;
            case "/":
              return 43;
            case ":":
              return 44;
            default:
              throw "illegal char :" + w;
          }
        };
        return k;
      }, z = function(C) {
        var R = s.MODE_8BIT_BYTE, x = i.stringToBytes(C), k = {};
        return k.getMode = function() {
          return R;
        }, k.getLength = function(p) {
          return x.length;
        }, k.write = function(p) {
          for (var w = 0; w < x.length; w += 1)
            p.put(x[w], 8);
        }, k;
      }, Q = function(C) {
        var R = s.MODE_KANJI, x = i.stringToBytesFuncs.SJIS;
        if (!x)
          throw "sjis not supported.";
        (function(w, h) {
          var o = x(w);
          if (o.length != 2 || (o[0] << 8 | o[1]) != h)
            throw "sjis not supported.";
        })("友", 38726);
        var k = x(C), p = {};
        return p.getMode = function() {
          return R;
        }, p.getLength = function(w) {
          return ~~(k.length / 2);
        }, p.write = function(w) {
          for (var h = k, o = 0; o + 1 < h.length; ) {
            var $ = (255 & h[o]) << 8 | 255 & h[o + 1];
            if (33088 <= $ && $ <= 40956)
              $ -= 33088;
            else if (57408 <= $ && $ <= 60351)
              $ -= 49472;
            else
              throw "illegal char at " + (o + 1) + "/" + $;
            $ = ($ >>> 8 & 255) * 192 + ($ & 255), w.put($, 13), o += 2;
          }
          if (o < h.length)
            throw "illegal char at " + (o + 1);
        }, p;
      }, te = function() {
        var C = [], R = {};
        return R.writeByte = function(x) {
          C.push(x & 255);
        }, R.writeShort = function(x) {
          R.writeByte(x), R.writeByte(x >>> 8);
        }, R.writeBytes = function(x, k, p) {
          k = k || 0, p = p || x.length;
          for (var w = 0; w < p; w += 1)
            R.writeByte(x[w + k]);
        }, R.writeString = function(x) {
          for (var k = 0; k < x.length; k += 1)
            R.writeByte(x.charCodeAt(k));
        }, R.toByteArray = function() {
          return C;
        }, R.toString = function() {
          var x = "";
          x += "[";
          for (var k = 0; k < C.length; k += 1)
            k > 0 && (x += ","), x += C[k];
          return x += "]", x;
        }, R;
      }, se = function() {
        var C = 0, R = 0, x = 0, k = "", p = {}, w = function(o) {
          k += String.fromCharCode(h(o & 63));
        }, h = function(o) {
          if (!(o < 0)) {
            if (o < 26)
              return 65 + o;
            if (o < 52)
              return 97 + (o - 26);
            if (o < 62)
              return 48 + (o - 52);
            if (o == 62)
              return 43;
            if (o == 63)
              return 47;
          }
          throw "n:" + o;
        };
        return p.writeByte = function(o) {
          for (C = C << 8 | o & 255, R += 8, x += 1; R >= 6; )
            w(C >>> R - 6), R -= 6;
        }, p.flush = function() {
          if (R > 0 && (w(C << 6 - R), C = 0, R = 0), x % 3 != 0)
            for (var o = 3 - x % 3, $ = 0; $ < o; $ += 1)
              k += "=";
        }, p.toString = function() {
          return k;
        }, p;
      }, Ee = function(C) {
        var R = C, x = 0, k = 0, p = 0, w = {};
        w.read = function() {
          for (; p < 8; ) {
            if (x >= R.length) {
              if (p == 0)
                return -1;
              throw "unexpected end of file./" + p;
            }
            var o = R.charAt(x);
            if (x += 1, o == "=")
              return p = 0, -1;
            if (o.match(/^\s$/))
              continue;
            k = k << 6 | h(o.charCodeAt(0)), p += 6;
          }
          var $ = k >>> p - 8 & 255;
          return p -= 8, $;
        };
        var h = function(o) {
          if (65 <= o && o <= 90)
            return o - 65;
          if (97 <= o && o <= 122)
            return o - 97 + 26;
          if (48 <= o && o <= 57)
            return o - 48 + 52;
          if (o == 43)
            return 62;
          if (o == 47)
            return 63;
          throw "c:" + o;
        };
        return w;
      }, U = function(C, R) {
        var x = C, k = R, p = new Array(C * R), w = {};
        w.setPixel = function(_, y, D) {
          p[y * x + _] = D;
        }, w.write = function(_) {
          _.writeString("GIF87a"), _.writeShort(x), _.writeShort(k), _.writeByte(128), _.writeByte(0), _.writeByte(0), _.writeByte(0), _.writeByte(0), _.writeByte(0), _.writeByte(255), _.writeByte(255), _.writeByte(255), _.writeString(","), _.writeShort(0), _.writeShort(0), _.writeShort(x), _.writeShort(k), _.writeByte(0);
          var y = 2, D = o(y);
          _.writeByte(y);
          for (var N = 0; D.length - N > 255; )
            _.writeByte(255), _.writeBytes(D, N, 255), N += 255;
          _.writeByte(D.length - N), _.writeBytes(D, N, D.length - N), _.writeByte(0), _.writeString(";");
        };
        var h = function(_) {
          var y = _, D = 0, N = 0, H = {};
          return H.write = function(j, V) {
            if (j >>> V)
              throw "length over";
            for (; D + V >= 8; )
              y.writeByte(255 & (j << D | N)), V -= 8 - D, j >>>= 8 - D, N = 0, D = 0;
            N = j << D | N, D = D + V;
          }, H.flush = function() {
            D > 0 && y.writeByte(N);
          }, H;
        }, o = function(_) {
          for (var y = 1 << _, D = (1 << _) + 1, N = _ + 1, H = $(), j = 0; j < y; j += 1)
            H.add(String.fromCharCode(j));
          H.add(String.fromCharCode(y)), H.add(String.fromCharCode(D));
          var V = te(), Y = h(V);
          Y.write(y, N);
          var J = 0, Z = String.fromCharCode(p[J]);
          for (J += 1; J < p.length; ) {
            var le = String.fromCharCode(p[J]);
            J += 1, H.contains(Z + le) ? Z = Z + le : (Y.write(H.indexOf(Z), N), H.size() < 4095 && (H.size() == 1 << N && (N += 1), H.add(Z + le)), Z = le);
          }
          return Y.write(H.indexOf(Z), N), Y.write(D, N), Y.flush(), V.toByteArray();
        }, $ = function() {
          var _ = {}, y = 0, D = {};
          return D.add = function(N) {
            if (D.contains(N))
              throw "dup key:" + N;
            _[N] = y, y += 1;
          }, D.size = function() {
            return y;
          }, D.indexOf = function(N) {
            return _[N];
          }, D.contains = function(N) {
            return typeof _[N] < "u";
          }, D;
        };
        return w;
      }, W = function(C, R, x) {
        for (var k = U(C, R), p = 0; p < R; p += 1)
          for (var w = 0; w < C; w += 1)
            k.setPixel(w, p, x(w, p));
        var h = te();
        k.write(h);
        for (var o = se(), $ = h.toByteArray(), _ = 0; _ < $.length; _ += 1)
          o.writeByte($[_]);
        return o.flush(), "data:image/gif;base64," + o;
      };
      return i;
    })();
    (function() {
      t.stringToBytesFuncs["UTF-8"] = function(i) {
        function s(n) {
          for (var r = [], l = 0; l < n.length; l++) {
            var c = n.charCodeAt(l);
            c < 128 ? r.push(c) : c < 2048 ? r.push(
              192 | c >> 6,
              128 | c & 63
            ) : c < 55296 || c >= 57344 ? r.push(
              224 | c >> 12,
              128 | c >> 6 & 63,
              128 | c & 63
            ) : (l++, c = 65536 + ((c & 1023) << 10 | n.charCodeAt(l) & 1023), r.push(
              240 | c >> 18,
              128 | c >> 12 & 63,
              128 | c >> 6 & 63,
              128 | c & 63
            ));
          }
          return r;
        }
        return s(i);
      };
    })(), (function(i) {
      a.exports = i();
    })(function() {
      return t;
    });
  })(De)), De.exports;
}
var li = oi();
const ci = /* @__PURE__ */ ai(li), ht = "/api/simplex/upload", di = {
  message: "simplex_message_received",
  reaction: "simplex_reaction_received",
  targets: "simplex_targets_updated",
  connection: "simplex_connection_changed",
  file: "simplex_file_received",
  group: "simplex_group_member_changed"
};
class hi {
  constructor(e, t) {
    this.hassFn = e, this.entryId = t;
  }
  get hass() {
    const e = this.hassFn();
    if (!e) throw new Error("Home Assistant not ready");
    return e;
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
  async history(e, t, i) {
    const s = await this.hass.connection.sendMessagePromise({
      type: "simplex/history",
      alias: e,
      limit: t,
      ...i ? { before_item_id: i } : {},
      ...this.entry()
    });
    return { messages: s.messages ?? [], hasMore: !!s.has_more };
  }
  async search(e) {
    return (await this.hass.connection.sendMessagePromise({
      type: "simplex/search",
      query: e,
      limit: 40,
      ...this.entry()
    })).results ?? [];
  }
  markRead(e, t) {
    return this.hass.callService("simplex", "mark_read", {
      alias: e,
      item_ids: t.slice(0, 50),
      ...this.entry()
    });
  }
  sendText(e, t, i) {
    return this.hass.callService("simplex", "send_message", {
      alias: e,
      message: t,
      ...i.length ? { mentions: i } : {},
      ...this.entry()
    });
  }
  sendReaction(e, t, i, s) {
    return this.hass.callService("simplex", "send_reaction", {
      alias: e,
      item_id: t,
      emoji: i,
      add: s,
      ...this.entry()
    });
  }
  /** Members of a group, best effort: the service may not return a response. */
  async groupMembers(e) {
    try {
      const t = await this.hass.callService(
        "simplex",
        "list_group_members",
        { alias: e, ...this.entry() },
        void 0,
        !1,
        !0
      ), i = /* @__PURE__ */ new Set(), s = (n) => {
        if (Array.isArray(n)) n.forEach(s);
        else if (n && typeof n == "object") {
          const r = n, l = r.name ?? r.display_name ?? r.localDisplayName;
          typeof l == "string" && l && i.add(l), Object.values(r).forEach((c) => typeof c == "object" && s(c));
        }
      };
      return s(t?.response ?? t), [...i];
    } catch {
      return [];
    }
  }
  async invitation(e, t) {
    const i = { type: "simplex/invitation", kind: e };
    return t && (i.entry_id = t), this.hass.connection.sendMessagePromise(i);
  }
  async recorderLink(e, t) {
    const i = { type: "simplex/recorder_link", alias: e };
    return t && (i.entry_id = t), this.hass.connection.sendMessagePromise(i);
  }
  /** The media endpoint needs a bearer token, which <img>/<audio> cannot send: use a signed path. */
  async signPath(e) {
    return (await this.hass.connection.sendMessagePromise({ type: "auth/sign_path", path: e, expires: 3600 })).path;
  }
  async upload(e, t, i, s, n) {
    const r = new FormData();
    r.append("alias", e), s && r.append("kind", s), n && r.append("duration", String(n)), this.entryId && r.append("entry_id", this.entryId), r.append("file", t, i);
    let l;
    try {
      if (typeof this.hass.fetchWithAuth == "function")
        l = await this.hass.fetchWithAuth(ht, { method: "POST", body: r });
      else {
        const b = this.hass.auth?.data?.access_token;
        l = await fetch(ht, {
          method: "POST",
          headers: b ? { Authorization: `Bearer ${b}` } : {},
          body: r
        });
      }
    } catch (b) {
      const P = String(b?.message ?? b);
      throw new Error(`Upload: ${P}`);
    }
    const c = await l.json().catch(() => ({}));
    if (!l.ok || !c.success) throw new Error(`Upload (HTTP ${l.status}): ${c.error || l.statusText || "?"}`);
    return c;
  }
  /** Subscribe to every event the UI cares about; returns one unsubscribe. */
  async subscribe(e) {
    const t = [];
    for (const [i, s] of Object.entries(di)) {
      const n = e[i];
      if (n)
        try {
          t.push(await this.hass.connection.subscribeEvents((r) => n(r.data ?? {}), s));
        } catch (r) {
          console.warn(`simplex-messenger: cannot subscribe to ${s}`, r);
        }
    }
    return () => t.forEach((i) => i());
  }
}
const ui = ["👍", "👎", "😀", "😂", "😢", "❤️", "🚀", "✅"], pi = 3;
function we(a) {
  if (a == null || a === "") return null;
  const e = typeof a == "number" ? new Date(a < 1e12 ? a * 1e3 : a) : new Date(String(a));
  return Number.isNaN(e.getTime()) ? null : e;
}
function de(a) {
  return we(a)?.getTime() ?? 0;
}
function Me(a, e) {
  return a.getFullYear() === e.getFullYear() && a.getMonth() === e.getMonth() && a.getDate() === e.getDate();
}
function Be(a) {
  const e = we(a);
  return e ? `${e.getFullYear()}-${e.getMonth()}-${e.getDate()}` : "?";
}
function Mt(a, e) {
  const t = we(a);
  return t ? t.toLocaleTimeString(e, { hour: "2-digit", minute: "2-digit" }) : "";
}
function fi(a, e, t, i) {
  const s = we(a);
  if (!s) return "";
  const n = /* @__PURE__ */ new Date();
  if (Me(s, n)) return t;
  const r = /* @__PURE__ */ new Date();
  if (r.setDate(n.getDate() - 1), Me(s, r)) return i;
  const l = s.getFullYear() === n.getFullYear();
  return s.toLocaleDateString(e, {
    weekday: l ? "long" : void 0,
    day: "numeric",
    month: "long",
    year: l ? void 0 : "numeric"
  });
}
function ut(a, e, t) {
  const i = we(a);
  if (!i) return "";
  const s = /* @__PURE__ */ new Date();
  if (Me(i, s)) return Mt(i.getTime(), e);
  const n = /* @__PURE__ */ new Date();
  return n.setDate(s.getDate() - 1), Me(i, n) ? t : (s.getTime() - i.getTime()) / 864e5 < 7 ? i.toLocaleDateString(e, { weekday: "short" }) : i.toLocaleDateString(e, { day: "2-digit", month: "2-digit", year: "2-digit" });
}
function Ct(a) {
  const e = Math.max(0, Math.round(a ?? 0));
  return `${Math.floor(e / 60)}:${String(e % 60).padStart(2, "0")}`;
}
function gi(a) {
  return !a || a < 0 ? "" : a < 1024 ? `${a} B` : a < 1024 * 1024 ? `${(a / 1024).toFixed(0)} KB` : `${(a / 1024 / 1024).toFixed(1)} MB`;
}
function vi(a) {
  const e = a.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (!e.length) return "?";
  const t = Array.from(e[0])[0] ?? "?", i = e.length > 1 ? Array.from(e[1])[0] ?? "" : "";
  return (t + i).toUpperCase();
}
function pt(a) {
  let e = 0;
  for (let t = 0; t < a.length; t++) e = e * 31 + a.charCodeAt(t) >>> 0;
  return e % 360;
}
const mi = /(@'[^']+'|@[\p{L}\p{N}_.-]+|https?:\/\/[^\s<>"')]+)/gu;
function _i(a, e) {
  const t = new Set((e ?? []).map((n) => n.toLowerCase())), i = [];
  let s = 0;
  for (const n of a.matchAll(mi)) {
    const r = n.index ?? 0;
    r > s && i.push({ kind: "text", value: a.slice(s, r) });
    const l = n[0];
    if (l.startsWith("@")) {
      const c = l.startsWith("@'") ? l.slice(2, -1) : l.slice(1);
      i.push(
        t.has(c.toLowerCase()) ? { kind: "mention", value: l } : { kind: "text", value: l }
      );
    } else
      i.push({ kind: "link", value: l });
    s = r + l.length;
  }
  return s < a.length && i.push({ kind: "text", value: a.slice(s) }), i;
}
function ft(a) {
  return /^[\p{L}\p{N}_.-]+$/u.test(a) ? `@${a}` : `@'${a}'`;
}
function gt(a, e) {
  if (!a) return "";
  const t = a.file;
  return t?.kind === "voice" ? `🎤 ${e.voiceMessage}` : t?.kind === "image" ? `📷 ${a.text && a.text !== t.name ? a.text : e.photo}` : t ? `📎 ${a.text || t.name || e.attachment}` : (a.text ?? "").replace(/\s+/g, " ");
}
const bi = {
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
  pin: "Pin",
  unpin: "Unpin",
  mute: "Mute",
  unmute: "Unmute",
  archive: "Archive",
  unarchive: "Unarchive",
  moreActions: "Conversation options",
  filterArchived: "Archived",
  quickReplies: "Quick replies",
  quickRepliesHint: "One reply per line (max 12). They appear above the message field in this conversation.",
  quickRepliesPlaceholder: `On my way
Thanks!
OK`,
  save: "Save",
  healthTitle: "Health",
  healthBridge: "Bridge",
  healthConnected: "Connected",
  healthDisconnected: "Disconnected",
  healthVersion: "Integration",
  healthCounts: "Contacts / groups",
  healthUnread: "Unread messages",
  healthReceived: "Received files",
  healthSent: "Sent files",
  healthRetention: "Retention",
  healthRetentionOff: "Off",
  healthRetentionValue: "{d} d · {m} MB",
  healthRecorder: "HTTPS recorder",
  healthRecorderOn: "Active, port {p}",
  healthRecorderOff: "Disabled",
  healthLastError: "Last error",
  healthFiles: "{n} files · {s}",
  healthReadonly: "read-only",
  healthMissing: "folder not found",
  cleanNow: "Clean up now",
  cleanDone: "Cleanup done",
  cleanNothing: "Nothing to clean up",
  cleanDisabled: "Retention is off (see the integration options)",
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
  micBusy: "The microphone is in use by another app.",
  invite: "Invite someone",
  inviteTitle: "Invite someone to SimpleX",
  inviteOneTime: "One-time invitation",
  inviteAddress: "My address",
  inviteOneTimeHint: "Ask the person to scan this code in SimpleX (Connect via QR code). It works once, for one contact.",
  inviteAddressHint: "Your permanent address: anyone who has it can ask to connect. Share it only with people you trust.",
  inviteWaiting: "Waiting for the connection…",
  inviteNew: "New code",
  inviteShare: "Share",
  inviteCopy: "Copy link",
  inviteCopiedShort: "Copied",
  inviteCopied: "Link copied.",
  inviteCopyFailed: "Could not copy: select the link and copy it by hand.",
  inviteConnected: "{name} is now connected.",
  inviteShareText: "Connect with me on SimpleX",
  inviteQrLabel: "Invitation QR code",
  recorderUse: "Record on a secure page",
  recorderOpen: "Open the recorder",
  recStep1: "Tap “Open the recorder”: a secure page opens in your browser.",
  recStep2: "Your browser warns about the certificate (the home generated it itself): choose Advanced, then Continue. Only once.",
  recStep3: "Allow the microphone, record, then send. The voice message lands in this conversation.",
  recQr: "Show the QR code (to open it on another device)",
  recEnableTitle: "One setting to turn on first",
  recEnable1: "Settings → Devices & services → SimpleX Chat → Configure → Advanced settings.",
  recEnable2: "Set “HTTPS voice recorder port” to 8124 and save.",
  recEnable3: "Come back here and try the microphone again.",
  recorderDisabled: "Not enabled yet. In the integration options → Advanced settings, set a port for the HTTPS voice recorder (for example 8124), then try again.",
  tabChats: "Chats",
  tabManage: "Manage",
  actInvite: "Invite",
  actJoin: "Join a link",
  actNewGroup: "New group",
  contacts: "Contacts",
  groups: "Groups",
  noContacts: "No contacts yet. Use Invite to add one.",
  noGroups: "No groups yet.",
  contactOk: "connected",
  disconnected: "disconnected",
  membersCount: "{n} members",
  openChat: "Open chat",
  addMember: "Add a member",
  rename: "Rename",
  leave: "Leave",
  youMember: "you",
  role: "Role",
  removeMember: "Remove from the group",
  roles: { observer: "Observer", member: "Member", moderator: "Moderator", admin: "Admin", owner: "Owner" },
  roleChanged: "Role updated.",
  memberRemoved: "Member removed.",
  memberAdded: "Invitation sent to the contact.",
  groupLeft: "You left the group.",
  groupCreated: "Group created.",
  groupRenamed: "Group renamed.",
  linkSent: "Connection request sent.",
  confirmRemove: "Remove {name} from the group?",
  confirmLeave: "Leave the group {name}?",
  dlgJoin: "Join with a link",
  dlgJoinHint: "Paste a SimpleX invitation, contact address or group link.",
  dlgNewGroup: "New group",
  dlgRename: "Rename the group",
  dlgAddMember: "Add a member",
  pickContact: "Choose a contact…",
  groupName: "Group name (one word)",
  newName: "New name (one word)",
  oneWord: "Use a single word, without spaces.",
  required: "This field is required.",
  cancel: "Cancel",
  confirm: "Confirm",
  voiceHelpTitle: "Record a voice message",
  voiceHelpBody: "A microphone only works on a secure page. The integration provides one for you, in 3 steps:",
  voiceHelpGuide: "HTTPS guide",
  voiceHelpPick: "Choose an audio file",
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
}, xi = {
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
  pin: "Épingler",
  unpin: "Désépingler",
  mute: "Mettre en sourdine",
  unmute: "Réactiver le son",
  archive: "Archiver",
  unarchive: "Désarchiver",
  moreActions: "Options de la conversation",
  filterArchived: "Archivées",
  quickReplies: "Réponses rapides",
  quickRepliesHint: "Une réponse par ligne (12 max). Elles s'affichent au-dessus du champ de message de cette conversation.",
  quickRepliesPlaceholder: `J'arrive
Merci !
OK`,
  save: "Enregistrer",
  healthTitle: "Santé",
  healthBridge: "Bridge",
  healthConnected: "Connecté",
  healthDisconnected: "Déconnecté",
  healthVersion: "Intégration",
  healthCounts: "Contacts / groupes",
  healthUnread: "Messages non lus",
  healthReceived: "Fichiers reçus",
  healthSent: "Fichiers envoyés",
  healthRetention: "Rétention",
  healthRetentionOff: "Désactivée",
  healthRetentionValue: "{d} j · {m} Mo",
  healthRecorder: "Enregistreur HTTPS",
  healthRecorderOn: "Actif, port {p}",
  healthRecorderOff: "Désactivé",
  healthLastError: "Dernière erreur",
  healthFiles: "{n} fichiers · {s}",
  healthReadonly: "lecture seule",
  healthMissing: "dossier introuvable",
  cleanNow: "Nettoyer maintenant",
  cleanDone: "Nettoyage effectué",
  cleanNothing: "Rien à nettoyer",
  cleanDisabled: "La rétention est désactivée (options de l'intégration)",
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
  micBusy: "Le micro est utilisé par une autre application.",
  invite: "Inviter quelqu'un",
  inviteTitle: "Inviter quelqu'un sur SimpleX",
  inviteOneTime: "Invitation unique",
  inviteAddress: "Mon adresse",
  inviteOneTimeHint: "Demandez à la personne de scanner ce code dans SimpleX (Se connecter via un code QR). Il ne marche qu'une fois, pour un seul contact.",
  inviteAddressHint: "Votre adresse permanente : toute personne qui l'a peut demander à se connecter. Ne la partagez qu'avec des personnes de confiance.",
  inviteWaiting: "En attente de la connexion…",
  inviteNew: "Nouveau code",
  inviteShare: "Partager",
  inviteCopy: "Copier le lien",
  inviteCopiedShort: "Copié",
  inviteCopied: "Lien copié.",
  inviteCopyFailed: "Copie impossible : sélectionnez le lien et copiez-le à la main.",
  inviteConnected: "{name} est maintenant connecté.",
  inviteShareText: "Connecte-toi à moi sur SimpleX",
  inviteQrLabel: "Code QR d'invitation",
  recorderUse: "Enregistrer sur une page sécurisée",
  recorderOpen: "Ouvrir l'enregistreur",
  recStep1: "Touchez « Ouvrir l'enregistreur » : une page sécurisée s'ouvre dans votre navigateur.",
  recStep2: "Le navigateur signale le certificat (la maison l'a généré elle-même) : choisissez Avancé, puis Continuer. Une seule fois.",
  recStep3: "Autorisez le micro, enregistrez, puis envoyez. Le vocal arrive dans cette conversation.",
  recQr: "Afficher le QR code (pour l'ouvrir sur un autre appareil)",
  recEnableTitle: "Un réglage à activer d'abord",
  recEnable1: "Paramètres → Appareils et services → SimpleX Chat → Configurer → Paramètres avancés.",
  recEnable2: "Mettez « Port de l'enregistreur vocal HTTPS » à 8124 et enregistrez.",
  recEnable3: "Revenez ici et touchez de nouveau le micro.",
  recorderDisabled: "Pas encore activé. Dans les options de l'intégration → Paramètres avancés, indiquez un port pour l'enregistreur vocal HTTPS (par exemple 8124), puis réessayez.",
  tabChats: "Discussions",
  tabManage: "Gérer",
  actInvite: "Inviter",
  actJoin: "Rejoindre un lien",
  actNewGroup: "Nouveau groupe",
  contacts: "Contacts",
  groups: "Groupes",
  noContacts: "Aucun contact pour l'instant. Utilisez Inviter pour en ajouter un.",
  noGroups: "Aucun groupe pour l'instant.",
  contactOk: "connecté",
  disconnected: "déconnecté",
  membersCount: "{n} membres",
  openChat: "Ouvrir la discussion",
  addMember: "Ajouter un membre",
  rename: "Renommer",
  leave: "Quitter",
  youMember: "vous",
  role: "Rôle",
  removeMember: "Retirer du groupe",
  roles: { observer: "Observateur", member: "Membre", moderator: "Modérateur", admin: "Admin", owner: "Propriétaire" },
  roleChanged: "Rôle mis à jour.",
  memberRemoved: "Membre retiré.",
  memberAdded: "Invitation envoyée au contact.",
  groupLeft: "Vous avez quitté le groupe.",
  groupCreated: "Groupe créé.",
  groupRenamed: "Groupe renommé.",
  linkSent: "Demande de connexion envoyée.",
  confirmRemove: "Retirer {name} du groupe ?",
  confirmLeave: "Quitter le groupe {name} ?",
  dlgJoin: "Rejoindre avec un lien",
  dlgJoinHint: "Collez une invitation, une adresse de contact ou un lien de groupe SimpleX.",
  dlgNewGroup: "Nouveau groupe",
  dlgRename: "Renommer le groupe",
  dlgAddMember: "Ajouter un membre",
  pickContact: "Choisir un contact…",
  groupName: "Nom du groupe (un seul mot)",
  newName: "Nouveau nom (un seul mot)",
  oneWord: "Utilisez un seul mot, sans espaces.",
  required: "Ce champ est obligatoire.",
  cancel: "Annuler",
  confirm: "Valider",
  voiceHelpTitle: "Enregistrer un vocal",
  voiceHelpBody: "Le micro ne fonctionne que sur une page sécurisée. L'intégration en fournit une, en 3 étapes :",
  voiceHelpGuide: "Guide HTTPS",
  voiceHelpPick: "Choisir un fichier audio",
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
function yi(a) {
  return (a ?? "en").toLowerCase().startsWith("fr") ? xi : bi;
}
const wi = _t`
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
  .thread-head {
    position: relative;
  }
  .menu.head-menu {
    left: auto;
    right: 8px;
    bottom: auto;
    top: calc(100% - 4px);
  }
  .flag {
    flex: none;
    display: inline-grid;
    place-items: center;
    margin-left: 6px;
    color: var(--sx-muted);
  }
  .flag svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .steps {
    margin: 4px 0 12px;
    padding-left: 22px;
    display: grid;
    gap: 8px;
    font-size: 14px;
    line-height: 1.4;
  }
  .qr-more {
    margin-bottom: 12px;
  }
  .qr-more summary {
    cursor: pointer;
    color: var(--sx-accent);
    font-size: 14px;
    padding: 4px 0;
  }
  .badge.quiet {
    background: var(--sx-surface);
    color: var(--sx-muted);
  }
  .quick {
    flex: none;
    display: flex;
    gap: 8px;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 8px 10px 0;
    background: var(--sx-bg);
    border-top: 1px solid var(--sx-line);
  }
  .quick::-webkit-scrollbar {
    display: none;
  }
  .quick .chip {
    max-width: 70%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--sx-accent);
    border: 1px solid var(--sx-line);
  }
  .quick + .composer {
    border-top: 0;
  }
  .health {
    padding: 4px 16px 8px;
  }
  .health-line {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 6px 0;
    font-size: 14px;
    border-bottom: 1px solid var(--sx-line);
  }
  .health-line span:first-child {
    color: var(--sx-muted);
  }
  .health-line span:last-child {
    text-align: right;
    overflow-wrap: anywhere;
  }
  .health-line .ok {
    color: #2e9e5b;
    font-weight: 600;
  }
  .health-line .bad {
    color: #d9534f;
    font-weight: 600;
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
  .sheet {
    max-width: 420px;
    padding: 20px;
    border-radius: 16px;
    background: var(--sx-surface, var(--card-background-color, #fff));
    color: var(--sx-text, var(--primary-text-color, #111));
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  }
  .sheet h3 {
    margin: 0 0 8px;
    font-size: 17px;
  }
  .sheet p {
    margin: 0 0 16px;
    font-size: 14px;
    line-height: 1.45;
    opacity: 0.85;
  }
  .head-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .invite {
    width: min(420px, 100%);
    max-height: 100%;
    overflow-y: auto;
  }
  .seg {
    display: flex;
    gap: 4px;
    padding: 3px;
    margin-bottom: 12px;
    border-radius: 999px;
    background: var(--secondary-background-color, rgba(128, 128, 128, 0.15));
  }
  .seg button {
    flex: 1;
    padding: 7px 10px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13px;
    cursor: pointer;
  }
  .seg button.on {
    background: var(--sx-accent, #1f8f6b);
    color: #fff;
  }
  .qr-box {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 200px;
    margin-bottom: 12px;
  }
  .qr-box.err {
    color: var(--error-color, #c0392b);
    font-size: 14px;
    text-align: center;
  }
  .qr {
    width: min(100%, 340px);
    height: auto;
    border-radius: 12px;
    background: #fff;
  }
  .invite-link {
    display: block;
    margin-bottom: 12px;
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--secondary-background-color, rgba(128, 128, 128, 0.15));
    font-size: 11px;
    line-height: 1.35;
    word-break: break-all;
    max-height: 4.2em;
    overflow: hidden;
    user-select: all;
  }
  .waiting {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }
  .spinner {
    width: 28px;
    height: 28px;
    border: 3px solid rgba(128, 128, 128, 0.3);
    border-top-color: var(--sx-accent, #1f8f6b);
    border-radius: 50%;
    animation: sx-spin 0.8s linear infinite;
  }
  .spinner.small {
    width: 14px;
    height: 14px;
    border-width: 2px;
  }
  @keyframes sx-spin {
    to {
      transform: rotate(360deg);
    }
  }
  .rec-error {
    color: var(--error-color, #c0392b);
  }
  .tabs {
    display: flex;
    gap: 4px;
    padding: 3px;
    margin: 0 0 8px;
    border-radius: 999px;
    background: var(--secondary-background-color, rgba(128, 128, 128, 0.15));
  }
  .tabs button {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 7px 10px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .tabs button.on {
    background: var(--sx-accent, #1f8f6b);
    color: #fff;
  }
  .tab-badge {
    min-width: 18px;
    padding: 0 5px;
    border-radius: 9px;
    background: #fff;
    color: var(--sx-accent, #1f8f6b);
    font-size: 11px;
    line-height: 18px;
  }
  .list[data-tab="manage"] .search,
  .list[data-tab="manage"] .chips {
    display: none;
  }
  .manage-actions {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    padding: 8px 12px 4px;
  }
  .act {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 12px 6px;
    border: 0;
    border-radius: 14px;
    background: var(--secondary-background-color, rgba(128, 128, 128, 0.12));
    color: inherit;
    font: inherit;
    font-size: 12px;
    font-weight: 600;
    text-align: center;
    cursor: pointer;
  }
  .act-ic {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: var(--sx-accent, #1f8f6b);
    color: #fff;
  }
  .act-ic svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .group-card.open {
    background: var(--secondary-background-color, rgba(128, 128, 128, 0.08));
  }
  .chev {
    display: inline-flex;
    transition: transform 0.15s;
  }
  .chev.open {
    transform: rotate(90deg);
  }
  .chev svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
  }
  .group-body {
    padding: 0 16px 12px 16px;
  }
  .group-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }
  .chip.danger {
    color: var(--error-color, #c0392b);
    border-color: currentColor;
  }
  .member {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 0;
  }
  .member-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .member-name em {
    color: var(--sx-muted);
    font-style: normal;
    font-size: 12px;
  }
  .role-chip {
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    background: var(--secondary-background-color, rgba(128, 128, 128, 0.15));
  }
  .role-select,
  .field {
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.4));
    background: var(--card-background-color, transparent);
    color: inherit;
    font: inherit;
    font-size: 13px;
  }
  .field {
    display: block;
    width: 100%;
    margin-bottom: 10px;
    font-size: 15px;
  }
  .sheet-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: flex-end;
  }
  .sheet-btn {
    padding: 9px 14px;
    border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.4));
    border-radius: 999px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 14px;
    text-decoration: none;
    cursor: pointer;
  }
  .sheet-btn.primary {
    border-color: transparent;
    background: var(--sx-accent, #1f8f6b);
    color: #fff;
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
`, St = 32, Oe = [1, 1.5, 2];
let he = null;
function $i(a) {
  let e = 2166136261;
  for (let i = 0; i < a.length; i++) e = Math.imul(e ^ a.charCodeAt(i), 16777619);
  const t = [];
  for (let i = 0; i < St; i++)
    e = Math.imul(e ^ e >>> 13, 1274126177) >>> 0, t.push(0.28 + e % 1e3 / 1e3 * 0.72);
  return t;
}
class ki extends pe {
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
    this.styles = _t`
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
  willUpdate(e) {
    e.has("src") && (this._bars = $i(this.src || "x"), this._teardown());
  }
  disconnectedCallback() {
    this._teardown(), super.disconnectedCallback();
  }
  _teardown() {
    this._audio && (this._audio.pause(), this._audio.src = "", this._audio = void 0), this._playing = !1, this._time = 0, he === this && (he = null);
  }
  _ensure() {
    if (this._audio) return this._audio;
    const e = new Audio();
    return e.preload = "metadata", e.src = this.src, e.playbackRate = this._rate, e.addEventListener("timeupdate", () => this._time = e.currentTime), e.addEventListener("loadedmetadata", () => {
      Number.isFinite(e.duration) && e.duration > 0 && (this._total = e.duration);
    }), e.addEventListener("ended", () => {
      this._playing = !1, this._time = 0;
    }), e.addEventListener("pause", () => this._playing = !1), e.addEventListener("play", () => this._playing = !0), e.addEventListener("error", () => {
      this._error = !0, this._playing = !1;
    }), this._audio = e, e;
  }
  async _toggle() {
    const e = this._ensure();
    if (this._playing) {
      e.pause();
      return;
    }
    he && he !== this && he._audio?.pause(), he = this, this._error = !1;
    try {
      await e.play();
    } catch {
      this._error = !0;
    }
  }
  _seek(e) {
    const t = e.currentTarget.getBoundingClientRect(), i = Math.min(1, Math.max(0, (e.clientX - t.left) / t.width)), s = this._ensure(), n = this._total || this.duration || s.duration || 0;
    n > 0 && (s.currentTime = i * n, this._time = s.currentTime);
  }
  _cycleRate() {
    const e = Oe[(Oe.indexOf(this._rate) + 1) % Oe.length];
    this._rate = e, this._audio && (this._audio.playbackRate = e);
  }
  render() {
    const e = this._total || this.duration || 0, t = e > 0 ? Math.min(1, this._time / e) : 0, i = Math.round(t * St), s = this._playing || this._time > 0 ? this._time : e;
    return d`
      <div class="row">
        <button
          type="button"
          @click=${this._toggle}
          aria-label=${this._playing ? this.labelPause : this.labelPlay}
        >
          ${this._playing ? d`<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>` : d`<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>`}
        </button>
        <div
          class="wave"
          role="slider"
          aria-valuemin="0"
          aria-valuemax=${Math.round(e)}
          aria-valuenow=${Math.round(this._time)}
          @pointerdown=${this._seek}
        >
          ${this._bars.map(
      (n, r) => d`<span class="bar ${r < i ? "on" : ""}" style="height:${Math.round(n * 100)}%"></span>`
    )}
        </div>
        <div class="meta">
          <span>${Ct(s)}</span>
          <button class="rate" type="button" @click=${this._cycleRate} aria-label=${this.labelSpeed}>
            ${this._rate}×
          </button>
        </div>
      </div>
      ${this._error ? d`<div class="err" role="alert">⚠︎ ${this.labelError}</div>` : ""}
    `;
  }
}
customElements.get("sx-voice-player") || customElements.define("sx-voice-player", ki);
const Ai = "binary_sensor.simplex_chat_connection", Mi = "https://github.com/MX10-AC2N/SimpleX-Chat_HA/blob/main/docs/voice-https.md", Ci = 300, vt = "simplex-messenger:last", I = {
  chat: d`<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12Z" /></svg>`,
  search: d`<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>`,
  close: d`<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>`,
  back: d`<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg>`,
  attach: d`<svg viewBox="0 0 24 24"><path d="m21 11-8.6 8.6a5 5 0 0 1-7-7l9-9a3.4 3.4 0 0 1 4.8 4.8l-9 9a1.8 1.8 0 0 1-2.6-2.6L15 6.5" /></svg>`,
  link: d`<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" /></svg>`,
  groupAdd: d`<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3" /><path d="M3 19a6 6 0 0 1 12 0M16 5.5a3 3 0 0 1 0 5.5M18 19a5 5 0 0 0-2.5-4.3" /></svg>`,
  chevron: d`<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></svg>`,
  pin: d`<svg viewBox="0 0 24 24"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7" /></svg>`,
  bellOff: d`<svg viewBox="0 0 24 24"><path d="M6 17h12l-2-3V10a4 4 0 0 0-6-3.4M8 10v4l-2 3M10 20a2 2 0 0 0 4 0M4 4l16 16" /></svg>`,
  archive: d`<svg viewBox="0 0 24 24"><path d="M4 5h16v4H4zM5 9v10h14V9M10 13h4" /></svg>`,
  more: d`<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="19" r="1.6" /></svg>`,
  reply: d`<svg viewBox="0 0 24 24"><path d="M10 8V4l-7 7 7 7v-4c6 0 9 2 11 6 0-7-4-11-11-12z" /></svg>`,
  invite: d`<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="3.5" /><path d="M3.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6" /></svg>`,
  mic: d`<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>`,
  send: d`<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" /></svg>`,
  trash: d`<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>`,
  image: d`<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="m21 16-5-5-9 9" /></svg>`,
  file: d`<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5" /></svg>`,
  down: d`<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>`,
  check: d`<svg viewBox="0 0 16 12"><path d="m1.5 6.5 3.2 3.2L11 2" /></svg>`,
  check2: d`<svg viewBox="0 0 16 12"><path d="m1 6.5 3.2 3.2L10.5 2M7 8.6l1 1L14.8 2" /></svg>`,
  clock: d`<svg viewBox="0 0 16 12"><circle cx="8" cy="6" r="4.2" /><path d="M8 3.8V6l1.5 1" /></svg>`,
  group: d`<svg viewBox="0 0 24 24"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7 0a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4ZM9 13c-3 0-6 1.5-6 4v2h12v-2c0-2.5-3-4-6-4Zm7 .5c-.5 0-1 0-1.5.2 1.2.9 2 2.1 2 3.800V19h5v-1.800c0-2-2.500-3.700-5.500-3.700Z" /></svg>`
};
function Si(a) {
  return typeof a == "string" ? a : "";
}
class Ce extends pe {
  constructor() {
    super(...arguments), this._convs = [], this._convsState = "loading", this._convsError = "", this._active = null, this._layout = "wide", this._query = "", this._hits = null, this._filter = "all", this._selected = null, this._menu = !1, this._threadMenu = !1, this._qrEdit = null, this._health = null, this._lightbox = null, this._voiceHelp = !1, this._tab = "chats", this._groupOpen = null, this._groupMembers = {}, this._dialog = null, this._secRec = null, this._invite = null, this._toast = null, this._rec = null, this._stick = !0, this._newCount = 0, this._mentionList = [], this._tick = 0, this._threads = /* @__PURE__ */ new Map(), this._drafts = /* @__PURE__ */ new Map(), this._draftMentions = /* @__PURE__ */ new Map(), this._members = /* @__PURE__ */ new Map(), this._reacts = /* @__PURE__ */ new Map(), this._subscribing = !1, this._cover = 0, this._pendingSeq = 0, this._recChunks = [], this._recCancelled = !1, this._recMime = "", this._mentionAt = -1, this._mentionIdx = 0, this._loadingOlder = !1, this._readInFlight = /* @__PURE__ */ new Set(), this._boundPop = () => this._syncFromLocation(), this._boundKey = (e) => this._onGlobalKey(e), this._boundVis = () => {
      this._fit(), this._measureCover();
    }, this._signed = /* @__PURE__ */ new Map(), this._signing = /* @__PURE__ */ new Set();
  }
  static {
    this.styles = wi;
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
      _voiceHelp: { state: !0 },
      _invite: { state: !0 },
      _secRec: { state: !0 },
      _threadMenu: { state: !0 },
      _qrEdit: { state: !0 },
      _health: { state: !0 },
      _tab: { state: !0 },
      _groupOpen: { state: !0 },
      _groupMembers: { state: !0 },
      _dialog: { state: !0 },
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
  setConfig(e) {
    this._config = {
      show_search: !0,
      show_branding: !0,
      history_limit: 50,
      auto_mark_read: !0,
      ...e
    }, this._api = new hi(() => this.hass, this._config.entry_id), this._config.accent_color ? this.style.setProperty("--sx-accent", this._config.accent_color) : this.style.removeProperty("--sx-accent");
    const t = Number(this._config.bottom_offset);
    Number.isFinite(t) && t > 0 ? this.style.setProperty("--sx-bottom-offset", `${Math.min(t, 300)}px`) : this.style.removeProperty("--sx-bottom-offset");
  }
  getCardSize() {
    return 10;
  }
  getGridOptions() {
    return { columns: 12, rows: 10, min_columns: 6, min_rows: 6 };
  }
  get t() {
    return yi(this.hass?.locale?.language ?? this.hass?.language);
  }
  get _lang() {
    return this.hass?.locale?.language ?? this.hass?.language;
  }
  // ------------------------------------------------------------------
  // Lifecycle
  // ------------------------------------------------------------------
  connectedCallback() {
    super.connectedCallback(), this._ro = new ResizeObserver(() => this._fit()), this._ro.observe(this), window.addEventListener("popstate", this._boundPop), window.addEventListener("hashchange", this._boundPop), window.addEventListener("resize", this._boundVis), window.visualViewport?.addEventListener("resize", this._boundVis), document.addEventListener("keydown", this._boundKey), this._clockTimer = window.setInterval(() => this._tick = Date.now(), 6e4);
    for (const e of [300, 1200, 3500]) window.setTimeout(() => this._measureCover(), e);
    this._coverTimer = window.setInterval(() => this._measureCover(), 4e3), this.hass && this._start();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._ro?.disconnect(), window.removeEventListener("popstate", this._boundPop), window.removeEventListener("hashchange", this._boundPop), window.removeEventListener("resize", this._boundVis), window.visualViewport?.removeEventListener("resize", this._boundVis), document.removeEventListener("keydown", this._boundKey), window.clearInterval(this._clockTimer), window.clearInterval(this._coverTimer), this._unsub?.(), this._unsub = void 0, this._cancelRecording(!0);
  }
  willUpdate(e) {
    if (e.has("hass") && this.hass) {
      const t = this.hass.connection;
      t !== this._lastHassConnection && (this._lastHassConnection = t, this.isConnected && this._start());
    }
  }
  updated(e) {
    const t = !!(this.hass?.themes?.darkMode ?? window.matchMedia?.("(prefers-color-scheme: dark)").matches);
    this.toggleAttribute("dark", t), (e.has("_active") || e.has("_layout")) && this._fit();
  }
  firstUpdated() {
    this._fit();
  }
  async _start() {
    if (!(!this._api || this._subscribing)) {
      this._subscribing = !0;
      try {
        this._unsub?.(), this._unsub = await this._api.subscribe({
          message: (e) => this._onMessage(e),
          reaction: (e) => this._onReaction(e),
          targets: () => void this._loadConversations().then(() => this._checkInviteConnected()),
          connection: () => this._tick = Date.now(),
          file: (e) => this._onFile(e),
          group: (e) => this._onGroupChange(e)
        });
      } finally {
        this._subscribing = !1;
      }
      await this._loadConversations(), this._syncFromLocation();
    }
  }
  _deepAt(e, t) {
    let i = document.elementFromPoint(e, t);
    for (; i?.shadowRoot; ) {
      const s = i.shadowRoot.elementFromPoint(e, t);
      if (!s || s === i) break;
      i = s;
    }
    return i;
  }
  static _parent(e) {
    return e.parentNode ?? e.host ?? null;
  }
  /**
   * Height (px) of a fixed bar covering the bottom of the screen (a Dockbar at
   * the bottom, for instance), so the card can stop above it. Only fixed
   * elements that are not part of the card's own ancestry count, which keeps
   * the measure stable once the card has shrunk.
   */
  _measureCover() {
    const e = this.getBoundingClientRect();
    if (!e.width || Number(this._config?.bottom_offset) > 0) return;
    const t = window.visualViewport, i = Math.floor(t ? t.offsetTop + t.height : window.innerHeight) - 1, s = /* @__PURE__ */ new Set();
    for (let c = this; c; c = Ce._parent(c)) s.add(c);
    const n = (c) => {
      if (!c) return !1;
      for (let b = c; b; b = Ce._parent(b)) {
        if (s.has(b)) return !1;
        if (b instanceof Element && getComputedStyle(b).position === "fixed") return !0;
      }
      return !1;
    }, r = [0.15, 0.5, 0.85].map((c) => {
      const b = Math.round(e.left + e.width * c);
      let P = i;
      for (; P > i - 240 && n(this._deepAt(b, P)); ) P -= 4;
      return i - P;
    });
    r.sort((c, b) => c - b);
    const l = r[1] > 8 ? r[1] + 4 : 0;
    Math.abs(l - this._cover) > 2 && (this._cover = l, this._fit());
  }
  /** Size the card to the viewport (also when the phone keyboard opens). */
  _fit() {
    const e = this.clientWidth || this.getBoundingClientRect().width, t = e >= 880 ? "wide" : e >= 560 ? "medium" : "narrow";
    t !== this._layout && (this._layout = t);
    const i = this._config;
    if (i?.height) {
      this.style.height = /^\d+$/.test(i.height) ? `${i.height}px` : i.height;
      return;
    }
    const s = this.getBoundingClientRect().top, n = window.visualViewport?.height ?? window.innerHeight, r = Number(i?.bottom_offset) > 0, l = Math.max(480, Math.round(n - Math.max(0, s) - 8 - (r ? 0 : this._cover)));
    this.style.height = `${l}px`;
  }
  // ------------------------------------------------------------------
  // Data
  // ------------------------------------------------------------------
  async _loadConversations() {
    if (this._api)
      try {
        const e = await this._api.conversations();
        this._convs = e, this._convsState = "ready";
      } catch (e) {
        this._convsState = "error", this._convsError = e?.message ?? String(e);
      }
  }
  _conv(e) {
    return e ? this._convs.find((t) => t.alias === e) : void 0;
  }
  _thread(e) {
    let t = this._threads.get(e);
    return t || (t = { messages: [], hasMore: !1, loaded: !1, loading: !1 }, this._threads.set(e, t)), t;
  }
  async _loadThread(e) {
    const t = this._thread(e);
    if (!(!this._api || t.loading)) {
      t.loading = !0, t.error = void 0, this.requestUpdate();
      try {
        const { messages: i, hasMore: s } = await this._api.history(e, this._config?.history_limit ?? 50), n = t.messages.filter((r) => r.pending || r.failed);
        t.messages = [...i, ...n], t.hasMore = s, t.loaded = !0;
      } catch (i) {
        t.error = i?.message ?? String(i);
      } finally {
        t.loading = !1, this.requestUpdate();
      }
      this._active === e && (this._scrollBottom(), this._markRead(e));
    }
  }
  async _loadOlder() {
    const e = this._active;
    if (!e || !this._api || this._loadingOlder) return;
    const t = this._thread(e);
    if (!t.hasMore) return;
    const i = t.messages.find((r) => r.item_id);
    if (!i?.item_id) return;
    this._loadingOlder = !0;
    const s = this._box(), n = s?.scrollHeight ?? 0;
    this.requestUpdate();
    try {
      const { messages: r, hasMore: l } = await this._api.history(e, this._config?.history_limit ?? 50, i.item_id), c = new Set(t.messages.map((b) => b.item_id).filter(Boolean));
      t.messages = [...r.filter((b) => !b.item_id || !c.has(b.item_id)), ...t.messages], t.hasMore = l && r.length > 0, this.requestUpdate(), await this.updateComplete, s && (s.scrollTop += s.scrollHeight - n);
    } catch (r) {
      this._notify(String(r?.message ?? r), !0);
    } finally {
      this._loadingOlder = !1, this.requestUpdate();
    }
  }
  /** Re-fetch the latest messages and merge them (after a send or an upload). */
  async _syncTail(e) {
    if (this._api)
      try {
        const { messages: t } = await this._api.history(e, 30), i = this._thread(e), s = /* @__PURE__ */ new Map();
        for (const c of i.messages) c.item_id && s.set(c.item_id, c);
        for (const c of t) c.item_id && s.set(c.item_id, c);
        const n = [...s.values()], l = i.messages.filter((c) => !c.item_id).filter((c) => {
          if (!c.pending) return !0;
          const b = t.some(
            (P) => P.direction === "outgoing" && (P.text ?? "") === (c.text ?? "") && !!P.file == !!c.file
          );
          return b && this._revoke(c), !b;
        });
        i.messages = [...n, ...l].sort((c, b) => de(c.timestamp) - de(b.timestamp) || (c.item_id ?? 1e15) - (b.item_id ?? 1e15)), i.loaded = !0, this.requestUpdate(), this._active === e && this._stick && this._scrollBottom();
      } catch {
      }
  }
  /** Signed URL for a protected /api/simplex/media path (blob: and data: URLs pass through). */
  _src(e) {
    if (!e) return null;
    if (!e.startsWith("/api/")) return e;
    const t = this._signed.get(e);
    return t && Date.now() - t.at < 45 * 6e4 ? t.url : (!this._signing.has(e) && this._api && (this._signing.add(e), this._api.signPath(e).then((i) => this._signed.set(e, { url: i, at: Date.now() })).catch((i) => console.warn("simplex-messenger: cannot sign", e, i)).finally(() => {
      this._signing.delete(e), this.requestUpdate();
    })), t?.url ?? null);
  }
  _revoke(e) {
    const t = e.file?.media_url;
    t?.startsWith("blob:") && URL.revokeObjectURL(t);
  }
  // ------------------------------------------------------------------
  // Live events
  // ------------------------------------------------------------------
  _onMessage(e) {
    const { raw: t, entry_id: i, ...s } = e ?? {}, n = s.alias;
    if (!n) return void this._loadConversations();
    const r = s, l = this._conv(n), c = this._active === n && !document.hidden;
    l ? (l.last_message = r, r.direction === "incoming" && !c && (l.unread_count = (l.unread_count ?? 0) + 1), this._convs = [...this._convs]) : this._loadConversations();
    const b = this._threads.get(n);
    if (b?.loaded) {
      const P = r.item_id ? b.messages.findIndex((S) => S.item_id === r.item_id) : -1;
      if (P >= 0) b.messages[P] = { ...b.messages[P], ...r };
      else {
        if (r.direction === "outgoing") {
          const S = b.messages.findIndex((B) => B.pending && (B.text ?? "") === (r.text ?? "") && !!B.file == !!r.file);
          S >= 0 && (this._revoke(b.messages[S]), b.messages.splice(S, 1));
        }
        b.messages.push(r);
      }
      b.messages = [...b.messages], this._active === n && (this._stick || r.direction === "outgoing" ? this._scrollBottom() : r.direction === "incoming" && (this._newCount += 1));
    }
    c && r.direction === "incoming" && this._markRead(n, r.item_id ?? void 0);
  }
  _onFile(e) {
    const t = e?.alias;
    t && this._threads.get(t)?.loaded && this._syncTail(t);
  }
  _onGroupChange(e) {
    const t = e?.alias;
    t && this._members.delete(t), this._loadConversations();
  }
  _onReaction(e) {
    const t = e?.alias, i = e?.item_id, s = Si(e?.emoji ?? e?.reaction?.emoji);
    if (!t || !i || !s) return;
    const n = e?.added !== !1, r = e?.direction === "outgoing" || e?.by_self === !0;
    this._applyReaction(t, i, s, n, r);
  }
  _reactKey(e, t) {
    return `${e}:${t}`;
  }
  _reactionMap(e, t) {
    const i = this._reactKey(e, t);
    let s = this._reacts.get(i);
    if (!s) {
      s = /* @__PURE__ */ new Map();
      const n = this._threads.get(e)?.messages.find((r) => r.item_id === t)?.reactions ?? [];
      for (const r of n) s.set(r.emoji, { count: r.count, mine: r.mine });
      this._reacts.set(i, s);
    }
    return s;
  }
  _applyReaction(e, t, i, s, n) {
    const r = this._reactionMap(e, t), l = r.get(i) ?? { count: 0, mine: !1 };
    n ? (l.mine !== s && (l.count = Math.max(0, l.count + (s ? 1 : -1))), l.mine = s) : l.count = Math.max(0, l.count + (s ? 1 : -1)), l.count <= 0 && !l.mine ? r.delete(i) : r.set(i, l), this._reacts.set(this._reactKey(e, t), new Map(r)), this.requestUpdate();
  }
  _reactionsOf(e, t) {
    const i = t.item_id ? this._reacts.get(this._reactKey(e, t.item_id)) : void 0;
    return i ? [...i.entries()].map(([s, n]) => ({ emoji: s, ...n })).filter((s) => s.count > 0) : (t.reactions ?? []).filter((s) => s.count > 0);
  }
  async _toggleReaction(e, t) {
    const i = this._active;
    if (!i || !e.item_id || !this._api) return;
    const s = this._reactionsOf(i, e).filter((r) => r.mine), n = s.some((r) => r.emoji === t);
    if (!n && s.length >= pi) {
      this._notify(this.t.reactionsLimit, !0);
      return;
    }
    this._selected = null, this._applyReaction(i, e.item_id, t, !n, !0);
    try {
      await this._api.sendReaction(i, e.item_id, t, !n);
    } catch (r) {
      this._applyReaction(i, e.item_id, t, n, !0), this._notify(String(r?.message ?? r), !0);
    }
  }
  async _markRead(e, t) {
    if (!this._api || this._config?.auto_mark_read === !1) return;
    const i = this._conv(e), s = this._threads.get(e);
    if (!i || !t && !(i.unread_count ?? 0)) return;
    const n = t ? [t] : (s?.messages ?? []).filter((r) => r.direction === "incoming" && r.item_id).slice(-Math.max(1, Math.min(50, i.unread_count ?? 1))).map((r) => r.item_id);
    if (!(!n.length || this._readInFlight.has(e))) {
      this._readInFlight.add(e), i.unread_count = 0, this._convs = [...this._convs];
      try {
        await this._api.markRead(e, n);
      } catch {
      } finally {
        this._readInFlight.delete(e);
      }
    }
  }
  // ------------------------------------------------------------------
  // Navigation
  // ------------------------------------------------------------------
  _syncFromLocation() {
    const e = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (e && this._conv(e))
      this._active !== e && this._select(e, !1);
    else if (!e && this._active && this._layout === "narrow")
      this._active = null;
    else if (!e && !this._active)
      try {
        const t = sessionStorage.getItem(vt);
        t && this._layout !== "narrow" && this._conv(t) && this._select(t, !1);
      } catch {
      }
  }
  _open(e) {
    this._select(e, !0);
  }
  _select(e, t) {
    this._saveDraft(), this._cancelRecording(!0), this._active = e, this._selected = null, this._menu = !1, this._mentionList = [], this._newCount = 0, this._stick = !0;
    try {
      sessionStorage.setItem(vt, e);
    } catch {
    }
    if (t) {
      const s = `${location.pathname}${location.search}#${encodeURIComponent(e)}`;
      this._layout === "narrow" ? history.pushState(null, "", s) : history.replaceState(null, "", s);
    }
    this._thread(e).loaded ? (this._scrollBottom(), this._markRead(e), this._syncTail(e)) : this._loadThread(e), this._conv(e)?.type === "group" && this._loadMembers(e), this.updateComplete.then(() => {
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
  _onGlobalKey(e) {
    e.key === "Escape" && (this._lightbox ? this._lightbox = null : this._selected || this._menu || this._mentionList.length ? (this._selected = null, this._menu = !1, this._mentionList = []) : this._rec ? this._cancelRecording(!1) : this._query ? this._setQuery("") : this._active && this._layout === "narrow" && this._close());
  }
  // ------------------------------------------------------------------
  // Search
  // ------------------------------------------------------------------
  _setQuery(e) {
    if (this._query = e, window.clearTimeout(this._searchTimer), e.trim().length < 2) {
      this._hits = null;
      return;
    }
    this._searchTimer = window.setTimeout(async () => {
      try {
        const t = await this._api?.search(e.trim());
        this._query === e && (this._hits = t ?? []);
      } catch {
        this._query === e && (this._hits = []);
      }
    }, 300);
  }
  _highlight(e, t) {
    const i = t.trim().toLowerCase(), s = i ? e.toLowerCase().indexOf(i) : -1;
    return s < 0 ? e : d`${e.slice(0, s)}<mark>${e.slice(s, s + i.length)}</mark>${e.slice(s + i.length)}`;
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
        const e = this._box();
        e && (e.scrollTop = e.scrollHeight);
      })
    );
  }
  _onScroll(e) {
    const t = e.currentTarget, i = t.scrollHeight - t.scrollTop - t.clientHeight < 80;
    i !== this._stick && (this._stick = i), i && (this._newCount = 0), t.scrollTop < 60 && this._loadOlder();
  }
  // ------------------------------------------------------------------
  // Composer
  // ------------------------------------------------------------------
  _saveDraft() {
    const e = this._active, t = this._input();
    e && t && this._drafts.set(e, t.value);
  }
  _restoreDraft() {
    const e = this._input();
    !e || !this._active || (e.value = this._drafts.get(this._active) ?? "", this._autoGrow(e), this.requestUpdate());
  }
  _autoGrow(e) {
    e.style.height = "auto", e.style.height = `${Math.min(e.scrollHeight, 140)}px`;
  }
  _onInput(e) {
    const t = e.target;
    this._autoGrow(t), this._drafts.set(this._active ?? "", t.value), this.requestUpdate(), this._updateMentionList(t);
  }
  _onKeydown(e) {
    if (this._mentionList.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const i = this._mentionList.length;
        this._mentionIdx = (this._mentionIdx + (e.key === "ArrowDown" ? 1 : i - 1)) % i, this.requestUpdate();
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault(), this._pickMention(this._mentionList[this._mentionIdx]);
        return;
      }
    }
    const t = window.matchMedia("(pointer: coarse)").matches;
    e.key === "Enter" && !e.shiftKey && !e.isComposing && !t && (e.preventDefault(), this._sendText());
  }
  async _loadMembers(e) {
    if (this._members.has(e) || !this._api) return;
    this._members.set(e, []);
    const t = await this._api.groupMembers(e);
    this._members.set(e, t);
  }
  _knownMembers(e) {
    const t = new Set(this._members.get(e) ?? []);
    for (const i of this._threads.get(e)?.messages ?? []) i.direction === "incoming" && i.sender && t.add(i.sender);
    return [...t].sort((i, s) => i.localeCompare(s));
  }
  _updateMentionList(e) {
    const t = this._active;
    if (!t || this._conv(t)?.type !== "group") {
      this._mentionList = [];
      return;
    }
    const i = e.value.slice(0, e.selectionStart ?? e.value.length), s = /(^|\s)@([^\s@']*)$/u.exec(i);
    if (!s) {
      this._mentionList = [];
      return;
    }
    this._mentionAt = i.length - s[2].length - 1;
    const n = s[2].toLowerCase();
    this._mentionList = this._knownMembers(t).filter((r) => r.toLowerCase().includes(n)).slice(0, 6), this._mentionIdx = 0;
  }
  _pickMention(e) {
    const t = this._input(), i = this._active;
    if (!t || !i) return;
    const s = t.selectionStart ?? t.value.length, n = `${ft(e)} `;
    t.value = t.value.slice(0, this._mentionAt) + n + t.value.slice(s);
    const r = this._mentionAt + n.length;
    t.setSelectionRange(r, r);
    let l = this._draftMentions.get(i);
    l || this._draftMentions.set(i, l = /* @__PURE__ */ new Set()), l.add(e), this._mentionList = [], this._drafts.set(i, t.value), this._autoGrow(t), t.focus(), this.requestUpdate();
  }
  async _sendText() {
    const e = this._active, t = this._input();
    if (!e || !t || !this._api) return;
    const i = t.value.trim();
    if (!i) return;
    const s = [...this._draftMentions.get(e) ?? []].filter((r) => i.includes(ft(r)));
    t.value = "", this._drafts.delete(e), this._draftMentions.delete(e), this._autoGrow(t), this._mentionList = [];
    const n = this._addPending(e, { text: i, mentions: s });
    await this._deliver(e, n, i, s);
  }
  async _deliver(e, t, i, s) {
    t.failed = !1, t.pending = !0, this.requestUpdate();
    try {
      await this._api.sendText(e, i, s), window.setTimeout(() => void this._syncTail(e), 600), window.setTimeout(() => void this._syncTail(e), 2500);
    } catch (n) {
      t.pending = !1, t.failed = !0, this.requestUpdate(), this._notify(String(n?.message ?? n), !0);
    }
  }
  _addPending(e, t) {
    const i = this._thread(e), s = {
      direction: "outgoing",
      status: "sending",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      pending: !0,
      _key: `p${++this._pendingSeq}`,
      ...t
    };
    return i.messages = [...i.messages, s], i.loaded = !0, this._scrollBottom(), s;
  }
  _retry(e) {
    const t = this._active;
    !t || !e.failed || e.file || this._deliver(t, e, e.text ?? "", e.mentions ?? []);
  }
  // --- attachments ---------------------------------------------------
  async _onFilePicked(e) {
    const t = e.target, i = [...t.files ?? []];
    t.value = "", this._menu = !1;
    for (const s of i) await this._uploadFile(s);
  }
  async _onVoicePicked(e) {
    const t = e.target, i = t.files?.[0];
    if (t.value = "", !i) return;
    const s = await this._audioDuration(i);
    await this._uploadFile(i, i.name || "voice.m4a", "audio", s);
  }
  _audioDuration(e) {
    return new Promise((t) => {
      const i = URL.createObjectURL(e), s = new Audio(), n = (r) => {
        URL.revokeObjectURL(i), t(Number.isFinite(r) && r >= 1 ? Math.min(Math.round(r), 600) : 1);
      };
      s.preload = "metadata", s.onloadedmetadata = () => n(s.duration), s.onerror = () => n(1), window.setTimeout(() => n(1), 4e3), s.src = i;
    });
  }
  async _uploadFile(e, t, i, s) {
    const n = this._active;
    if (!n || !this._api) return;
    const r = t ?? e.name ?? "file", l = e.type || "", c = l.startsWith("image/"), b = l.startsWith("video/"), P = l.startsWith("audio/"), S = URL.createObjectURL(e), B = this._addPending(n, {
      file: {
        name: r,
        size: e.size,
        kind: i === "audio" ? "voice" : c ? "image" : "file",
        media_url: c || i === "audio" || P ? S : null,
        duration: s ?? null
      },
      text: ""
    });
    try {
      await this._api.upload(n, e, r, i ?? (c ? "image" : b ? "video" : P ? "audio" : void 0), s), window.setTimeout(() => void this._syncTail(n), 800), window.setTimeout(() => void this._syncTail(n), 3e3);
    } catch (O) {
      B.pending = !1, B.failed = !0, this.requestUpdate(), this._notify(String(O?.message ?? O), !0);
    }
  }
  // --- voice recording -----------------------------------------------
  _pickMime() {
    const e = [
      ["audio/mp4;codecs=mp4a.40.2", ".m4a"],
      ["audio/mp4", ".m4a"],
      ["audio/webm;codecs=opus", ".webm"],
      ["audio/webm", ".webm"],
      ["audio/ogg;codecs=opus", ".ogg"]
    ];
    for (const [t, i] of e)
      if (window.MediaRecorder?.isTypeSupported?.(t)) return { mime: t, ext: i };
    return { mime: "", ext: ".webm" };
  }
  // ------------------------------------------------------------------
  // Invitation (QR code)
  // ------------------------------------------------------------------
  get _isAdmin() {
    return this.hass?.user?.is_admin !== !1;
  }
  _openInvite() {
    this._invite = { kind: "one_time", link: "", loading: !0, error: "", copied: !1, known: this._convs.map((e) => e.alias) }, this._loadInvite("one_time");
  }
  async _loadInvite(e) {
    if (!this._api) return;
    const t = this._invite?.known ?? this._convs.map((i) => i.alias);
    this._invite = { kind: e, link: "", loading: !0, error: "", copied: !1, known: t };
    try {
      const i = await this._api.invitation(e, this._config?.entry_id);
      this._invite?.kind === e && (this._invite = { ...this._invite, link: i.link, loading: !1 });
    } catch (i) {
      const s = String(i?.message ?? i);
      this._invite?.kind === e && (this._invite = { ...this._invite, loading: !1, error: s });
    }
  }
  /** A new conversation appeared while the invitation sheet is open: the contact connected. */
  _checkInviteConnected() {
    if (!this._invite || this._invite.loading) return;
    const e = new Set(this._invite.known), t = this._convs.find((i) => !e.has(i.alias));
    t && (this._invite = null, this._notify(this.t.inviteConnected.replace("{name}", t.name || t.alias)));
  }
  async _copyInvite() {
    const e = this._invite?.link;
    if (!e) return;
    let t = !1;
    try {
      await navigator.clipboard.writeText(e), t = !0;
    } catch {
      const i = document.createElement("textarea");
      i.value = e, i.style.position = "fixed", i.style.opacity = "0", document.body.appendChild(i), i.select();
      try {
        t = document.execCommand("copy");
      } catch {
        t = !1;
      }
      i.remove();
    }
    t && this._invite && (this._invite = { ...this._invite, copied: !0 }), this._notify(t ? this.t.inviteCopied : this.t.inviteCopyFailed, !t);
  }
  async _shareInvite() {
    const e = this._invite?.link;
    if (!(!e || !navigator.share))
      try {
        await navigator.share({ title: "SimpleX", text: this.t.inviteShareText, url: e });
      } catch {
      }
  }
  _qr(e) {
    const t = ci(0, "L");
    t.addData(e, "Byte"), t.make();
    const i = t.getModuleCount();
    let s = "";
    for (let r = 0; r < i; r++)
      for (let l = 0; l < i; l++)
        t.isDark(r, l) && (s += `M${l + 4} ${r + 4}h1v1h-1z`);
    const n = i + 8;
    return d`<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label=${this.t.inviteQrLabel}>
      <rect width=${n} height=${n} fill="#fff" />
      ${jt`<path d=${s} fill="#000" />`}
    </svg>`;
  }
  _renderInvite() {
    const e = this._invite;
    if (!e) return A;
    const t = this.t, i = () => this._invite = null;
    return d`<div class="lightbox" @click=${i}>
      <div class="sheet invite" @click=${(s) => s.stopPropagation()}>
        <h3>${t.inviteTitle}</h3>
        <div class="seg" role="tablist">
          ${["one_time", "address"].map(
      (s) => d`<button
              role="tab"
              aria-selected=${e.kind === s}
              class=${G({ on: e.kind === s })}
              @click=${() => e.kind !== s && void this._loadInvite(s)}
            >
              ${s === "one_time" ? t.inviteOneTime : t.inviteAddress}
            </button>`
    )}
        </div>
        <p>${e.kind === "one_time" ? t.inviteOneTimeHint : t.inviteAddressHint}</p>
        ${e.loading ? d`<div class="qr-box"><span class="spinner"></span></div>` : e.error ? d`<div class="qr-box err">${e.error}</div>` : d`<div class="qr-box">${this._qr(e.link)}</div>
                <code class="invite-link" @click=${(s) => {
      window.getSelection()?.selectAllChildren(s.target);
    }}>${e.link}</code>
                ${e.kind === "one_time" ? d`<p class="waiting"><span class="spinner small"></span>${t.inviteWaiting}</p>` : A}`}
        <div class="sheet-actions">
          ${e.kind === "one_time" && !e.loading ? d`<button class="sheet-btn" @click=${() => void this._loadInvite("one_time")}>${t.inviteNew}</button>` : A}
          ${e.link && typeof navigator.share == "function" ? d`<button class="sheet-btn" @click=${() => void this._shareInvite()}>${t.inviteShare}</button>` : A}
          ${e.link ? d`<button class="sheet-btn" @click=${() => void this._copyInvite()}>${e.copied ? t.inviteCopiedShort : t.inviteCopy}</button>` : A}
          <button class="sheet-btn primary" @click=${i}>${t.close}</button>
        </div>
      </div>
    </div>`;
  }
  /** Secure recorder page served by the integration (works when HA itself is on http://). */
  async _openRecorder() {
    const e = this._active;
    if (!(!e || !this._api)) {
      this._secRec = { loading: !0 };
      try {
        const t = await this._api.recorderLink(e, this._config?.entry_id);
        this._secRec = { url: `https://${location.hostname}:${t.port}/?t=${encodeURIComponent(t.token)}` };
      } catch (t) {
        const i = t;
        this._secRec = { error: i.code === "recorder_disabled" ? this.t.recorderDisabled : String(i.message ?? t) };
      }
    }
  }
  // ------------------------------------------------------------------
  // "Manage" tab: contacts, groups, invitations
  // ------------------------------------------------------------------
  _totalUnread() {
    return this._convs.reduce((e, t) => e + (t.muted || t.archived ? 0 : t.unread_count ?? 0), 0);
  }
  _openManage() {
    this._tab = "manage", this._loadConversations(), this._isAdmin && this._loadHealth();
  }
  async _setPref(e, t) {
    this._threadMenu = !1, Object.assign(e, t), this.requestUpdate();
    try {
      await this.hass.connection.sendMessagePromise({ type: "simplex/prefs_set", chat_ref: e.chat_ref, ...t });
    } catch (i) {
      this._notify(String(i?.message ?? i), !0), this._loadConversations();
    }
  }
  async _saveReplies() {
    const e = this._qrEdit, t = e ? this._conv(e.alias) : void 0;
    if (!e || !t) return;
    this._qrEdit = { ...e, busy: !0 };
    const i = e.text.split(`
`).map((s) => s.trim()).filter(Boolean).slice(0, 12);
    await this._setPref(t, { replies: i }), this._qrEdit = null;
  }
  async _quickSend(e, t) {
    if (!this._api) return;
    const i = this._addPending(e, { text: t, mentions: [] });
    await this._deliver(e, i, t, []);
  }
  async _loadHealth() {
    this._health = { ...this._health ?? {}, loading: !0 };
    try {
      const e = await this.hass.connection.sendMessagePromise({
        type: "simplex/health",
        ...this._config?.entry_id ? { entry_id: this._config.entry_id } : {}
      });
      this._health = { loading: !1, version: e.version, entry: e.entries[0] };
    } catch (e) {
      this._health = { loading: !1, error: String(e?.message ?? e) };
    }
  }
  async _cleanNow() {
    const e = this._health;
    if (e?.entry) {
      if (e.entry.retention_days <= 0 && e.entry.max_storage_mb <= 0) {
        this._notify(this.t.cleanDisabled, !0);
        return;
      }
      this._health = { ...e, cleaning: !0 };
      try {
        const t = await this.hass.connection.sendMessagePromise({
          type: "simplex/cleanup",
          ...this._config?.entry_id ? { entry_id: this._config.entry_id } : {}
        });
        this._notify(t.lines.length ? `${this.t.cleanDone}: ${t.lines.join(" · ")}` : this.t.cleanNothing);
      } catch (t) {
        this._notify(String(t?.message ?? t), !0);
      }
      await this._loadHealth();
    }
  }
  _renderHealth() {
    const e = this.t, t = this._health;
    if (!this._isAdmin || !t) return A;
    const i = t.entry, s = (l) => l >= 1048576 ? `${(l / 1048576).toFixed(1)} ${this._lang === "fr" ? "Mo" : "MB"}` : `${Math.round(l / 1024)} ${this._lang === "fr" ? "Ko" : "KB"}`, n = (l) => l.exists ? `${e.healthFiles.replace("{n}", String(l.files)).replace("{s}", s(l.bytes))}${l.writable ? "" : ` · ${e.healthReadonly}`}` : e.healthMissing, r = (l, c, b) => d`<div class="health-line"><span>${l}</span><span class=${G({ ok: b === !0, bad: b === !1 })}>${c}</span></div>`;
    return d`<div class="section-title">${e.healthTitle}</div>
      <div class="health">
        ${t.error ? d`<p class="rec-error">${t.error}</p>` : i ? d`
                ${r(e.healthBridge, i.connected ? e.healthConnected : e.healthDisconnected, i.connected)}
                ${t.version ? r(e.healthVersion, `v${t.version}`) : A}
                ${r(e.healthCounts, `${i.contacts} / ${i.groups}`)}
                ${r(e.healthUnread, String(i.unread))}
                ${r(e.healthReceived, n(i.inbox))}
                ${r(e.healthSent, n(i.outbox))}
                ${r(
      e.healthRetention,
      i.retention_days > 0 || i.max_storage_mb > 0 ? e.healthRetentionValue.replace("{d}", String(i.retention_days)).replace("{m}", String(i.max_storage_mb)) : e.healthRetentionOff
    )}
                ${r(e.healthRecorder, i.recorder_running ? e.healthRecorderOn.replace("{p}", String(i.recorder_port)) : e.healthRecorderOff, i.recorder_running ? !0 : void 0)}
                ${i.last_error ? r(e.healthLastError, i.last_error, !1) : A}
                <div class="manage-actions">
                  <button class="act" ?disabled=${t.cleaning} @click=${() => void this._cleanNow()}><span class="act-ic">${I.trash}</span><span>${t.cleaning ? "…" : e.cleanNow}</span></button>
                </div>` : d`<div class="empty"><span>${e.loading}</span></div>`}
      </div>`;
  }
  _renderQrEdit() {
    const e = this._qrEdit;
    if (!e) return A;
    const t = this.t, i = () => this._qrEdit = null;
    return d`<div class="lightbox" @click=${i}>
      <form class="sheet" @click=${(s) => s.stopPropagation()} @submit=${(s) => {
      s.preventDefault(), this._saveReplies();
    }}>
        <h3>${t.quickReplies}</h3>
        <p>${t.quickRepliesHint}</p>
        <textarea class="field" rows="6" placeholder=${t.quickRepliesPlaceholder} .value=${e.text} @input=${(s) => this._qrEdit = { ...e, text: s.target.value }}></textarea>
        <div class="sheet-actions">
          <button type="button" class="sheet-btn" @click=${i}>${t.cancel}</button>
          <button type="submit" class="sheet-btn primary" ?disabled=${e.busy}>${e.busy ? "…" : t.save}</button>
        </div>
      </form>
    </div>`;
  }
  async _service(e, t, i = !1) {
    const s = { ...t };
    this._config?.entry_id && !("entry_id" in s) && (s.entry_id = this._config.entry_id);
    const n = { type: "call_service", domain: "simplex", service: e, service_data: s };
    i && (n.return_response = !0);
    const r = await this.hass.connection.sendMessagePromise(n);
    return i ? r.response : void 0;
  }
  async _toggleGroup(e) {
    if (this._groupOpen === e) {
      this._groupOpen = null;
      return;
    }
    this._groupOpen = e, await this._loadGroupMembers(e);
  }
  async _loadGroupMembers(e) {
    this._groupMembers = { ...this._groupMembers, [e]: { loading: !0 } };
    try {
      const i = ((await this._service("list_group_members", { alias: e }, !0))?.members ?? []).filter((s) => !["left", "removed"].includes(String(s.memberStatus)));
      this._groupMembers = { ...this._groupMembers, [e]: { loading: !1, list: i } };
    } catch (t) {
      this._groupMembers = { ...this._groupMembers, [e]: { loading: !1, error: String(t?.message ?? t) } };
    }
  }
  async _run(e, t, i) {
    try {
      return await e(), t && this._notify(t), await this._loadConversations(), i && await this._loadGroupMembers(i), !0;
    } catch (s) {
      return this._notify(String(s?.message ?? s), !0), !1;
    }
  }
  _memberName(e) {
    return e.memberProfile?.displayName || e.localDisplayName || `#${e.groupMemberId}`;
  }
  async _setRole(e, t, i) {
    await this._run(() => this._service("set_group_member_role", { alias: e, member: t.groupMemberId, role: i }), this.t.roleChanged, e);
  }
  async _removeMember(e, t) {
    window.confirm(this.t.confirmRemove.replace("{name}", this._memberName(t))) && await this._run(() => this._service("remove_group_member", { alias: e, member: t.groupMemberId }), this.t.memberRemoved, e);
  }
  async _leaveGroup(e, t) {
    window.confirm(this.t.confirmLeave.replace("{name}", t)) && await this._run(() => this._service("leave_group", { alias: e }), this.t.groupLeft) && (this._groupOpen = null);
  }
  _openDialog(e, t, i = "") {
    this._dialog = { kind: e, alias: t, value: i, role: "member", busy: !1, error: "" };
  }
  async _submitDialog() {
    const e = this._dialog;
    if (!e || e.busy) return;
    const t = e.value.trim();
    if (!t) {
      this._dialog = { ...e, error: this.t.required };
      return;
    }
    if ((e.kind === "newgroup" || e.kind === "rename") && /\s/.test(t)) {
      this._dialog = { ...e, error: this.t.oneWord };
      return;
    }
    this._dialog = { ...e, busy: !0, error: "" };
    const i = this.t;
    let s = !1;
    e.kind === "newgroup" ? s = await this._run(() => this._service("create_group", { name: t }), i.groupCreated) : e.kind === "join" ? s = await this._run(() => this._service("accept_invite", { invite_link: t }), i.linkSent) : e.kind === "rename" && e.alias ? s = await this._run(() => this._service("rename_group", { alias: e.alias, name: t }), i.groupRenamed) : e.kind === "addmember" && e.alias && (s = await this._run(() => this._service("add_group_member", { alias: e.alias, contact_alias: t, role: e.role }), i.memberAdded, e.alias)), s ? this._dialog = null : this._dialog && (this._dialog = { ...this._dialog, busy: !1 });
  }
  _renderDialog() {
    const e = this._dialog;
    if (!e) return A;
    const t = this.t, i = () => this._dialog = null, s = (l) => this._dialog = { ...e, ...l }, n = { join: t.dlgJoin, newgroup: t.dlgNewGroup, rename: t.dlgRename, addmember: t.dlgAddMember }[e.kind], r = this._convs.filter((l) => l.type === "contact");
    return d`<div class="lightbox" @click=${i}>
      <form class="sheet" @click=${(l) => l.stopPropagation()} @submit=${(l) => {
      l.preventDefault(), this._submitDialog();
    }}>
        <h3>${n}</h3>
        ${e.kind === "join" ? d`<p>${t.dlgJoinHint}</p>` : A}
        ${e.kind === "addmember" ? d`<select class="field" .value=${e.value} @change=${(l) => s({ value: l.target.value })}>
                <option value="">${t.pickContact}</option>
                ${r.map((l) => d`<option value=${l.alias} ?selected=${e.value === l.alias}>${l.name}</option>`)}
              </select>
              <select class="field" .value=${e.role} @change=${(l) => s({ role: l.target.value })}>
                ${["member", "moderator", "admin", "observer"].map((l) => d`<option value=${l} ?selected=${e.role === l}>${t.roles[l] ?? l}</option>`)}
              </select>` : e.kind === "join" ? d`<textarea class="field" rows="3" placeholder="https://simplex.chat/…" .value=${e.value} @input=${(l) => s({ value: l.target.value })}></textarea>` : d`<input class="field" type="text" autocapitalize="none" placeholder=${e.kind === "rename" ? t.newName : t.groupName} .value=${e.value} @input=${(l) => s({ value: l.target.value })} />`}
        ${e.error ? d`<p class="rec-error">${e.error}</p>` : A}
        <div class="sheet-actions">
          <button type="button" class="sheet-btn" @click=${i}>${t.cancel}</button>
          <button type="submit" class="sheet-btn primary" ?disabled=${e.busy}>${e.busy ? "…" : t.confirm}</button>
        </div>
      </form>
    </div>`;
  }
  _renderManage() {
    const e = this.t, t = this._isAdmin, i = this._convs.filter((r) => r.type === "contact"), s = this._convs.filter((r) => r.type === "group"), n = (r, l, c) => d`<button class="act" @click=${c}><span class="act-ic">${r}</span><span>${l}</span></button>`;
    return d`<div class="manage">
      ${t ? d`<div class="manage-actions">
            ${n(I.invite, e.actInvite, () => this._openInvite())}
            ${n(I.link, e.actJoin, () => this._openDialog("join"))}
            ${n(I.groupAdd, e.actNewGroup, () => this._openDialog("newgroup"))}
          </div>` : A}
      <div class="section-title">${e.contacts} · ${i.length}</div>
      ${i.length ? i.map(
      (r) => d`<button class="row" @click=${() => this._open(r.alias)}>
              ${this._avatar(r.name, !1)}
              <div class="row-main">
                <div class="row-top"><span class="row-name">${r.name}</span></div>
                <div class="row-preview">@${r.alias} · ${r.connected === !1 ? e.disconnected : e.contactOk}</div>
              </div>
              <div class="row-end">${(r.unread_count ?? 0) > 0 ? d`<span class="badge">${r.unread_count}</span>` : A}</div>
            </button>`
    ) : d`<div class="empty"><span>${e.noContacts}</span></div>`}
      <div class="section-title">${e.groups} · ${s.length}</div>
      ${s.length ? s.map((r) => this._renderGroupCard(r, t)) : d`<div class="empty"><span>${e.noGroups}</span></div>`}
      ${this._renderHealth()}
    </div>`;
  }
  _renderGroupCard(e, t) {
    const i = this.t, s = this._groupOpen === e.alias, n = this._groupMembers[e.alias];
    return d`<div class=${G({ "group-card": !0, open: s })}>
      <button class="row" aria-expanded=${s} @click=${() => void this._toggleGroup(e.alias)}>
        ${this._avatar(e.name, !0)}
        <div class="row-main">
          <div class="row-top"><span class="row-name">${e.name}</span></div>
          <div class="row-preview">#${e.alias}${n?.list ? ` · ${i.membersCount.replace("{n}", String(n.list.length))}` : ""}</div>
        </div>
        <div class="row-end"><span class=${G({ chev: !0, open: s })}>${I.chevron}</span></div>
      </button>
      ${s ? d`<div class="group-body">
            <div class="group-actions">
              <button class="chip" @click=${() => this._open(e.alias)}>${i.openChat}</button>
              ${t ? d`<button class="chip" @click=${() => this._openDialog("addmember", e.alias)}>${i.addMember}</button>
                    <button class="chip" @click=${() => this._openDialog("rename", e.alias, e.name)}>${i.rename}</button>
                    <button class="chip danger" @click=${() => void this._leaveGroup(e.alias, e.name)}>${i.leave}</button>` : A}
            </div>
            ${n?.loading ? d`<div class="qr-box" style="min-height:60px"><span class="spinner"></span></div>` : n?.error ? d`<p class="rec-error">${n.error}</p>` : (n?.list ?? []).map((r) => {
      const l = r.memberCategory === "user", c = String(r.memberRole ?? "member");
      return d`<div class="member">
                      ${this._avatar(this._memberName(r), !1, !0)}
                      <span class="member-name">${this._memberName(r)}${l ? d` <em>(${i.youMember})</em>` : A}</span>
                      ${t && !l && c !== "owner" ? d`<select class="role-select" aria-label=${i.role} .value=${c} @change=${(b) => void this._setRole(e.alias, r, b.target.value)}>
                              ${["observer", "member", "moderator", "admin"].map((b) => d`<option value=${b} ?selected=${c === b}>${i.roles[b] ?? b}</option>`)}
                            </select>
                            <button class="icon-btn" aria-label=${i.removeMember} title=${i.removeMember} @click=${() => void this._removeMember(e.alias, r)}>${I.close}</button>` : d`<span class="role-chip">${i.roles[c] ?? c}</span>`}
                    </div>`;
    })}
          </div>` : A}
    </div>`;
  }
  async _startRecording() {
    if (!this._active) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      location.protocol === "http:" ? (this._voiceHelp = !0, this._openRecorder()) : this._notify(this.t.micUnsupported, !0);
      return;
    }
    if (!window.MediaRecorder) {
      this._notify(this.t.micUnsupported, !0);
      return;
    }
    try {
      this._recStream = await navigator.mediaDevices.getUserMedia({ audio: !0 });
    } catch (r) {
      const l = r?.name, c = l === "NotFoundError" ? this.t.micUnsupported : l === "NotReadableError" ? this.t.micBusy : this.t.micDenied;
      this._notify(c, !0);
      return;
    }
    const { mime: e, ext: t } = this._pickMime();
    this._recMime = t, this._recChunks = [], this._recCancelled = !1;
    const i = new MediaRecorder(this._recStream, e ? { mimeType: e } : void 0);
    this._recorder = i, i.ondataavailable = (r) => r.data.size > 0 && this._recChunks.push(r.data);
    const s = this._active;
    i.onstop = () => void this._finishRecording(s, i.mimeType || e || "audio/webm"), i.start();
    const n = Date.now();
    this._rec = { start: n, elapsed: 0 }, this._recTimer = window.setInterval(() => {
      const r = Math.floor((Date.now() - n) / 1e3);
      this._rec = { start: n, elapsed: r }, r >= Ci && this._stopRecording();
    }, 250);
  }
  _stopRecording() {
    this._recorder?.state === "recording" && this._recorder.stop();
  }
  _cancelRecording(e) {
    this._recCancelled = !0, this._recorder?.state === "recording" ? this._recorder.stop() : this._releaseMic(), e || this.requestUpdate();
  }
  _releaseMic() {
    window.clearInterval(this._recTimer), this._recStream?.getTracks().forEach((e) => e.stop()), this._recStream = void 0, this._recorder = void 0, this._rec = null;
  }
  async _finishRecording(e, t) {
    const i = this._rec ? Math.max(1, Math.round((Date.now() - this._rec.start) / 1e3)) : 1, s = this._recCancelled, n = this._recChunks;
    if (this._recChunks = [], this._releaseMic(), s || !e || !n.length) return;
    const r = new Blob(n, { type: t.split(";")[0] });
    this._active !== e && (this._active = e), await this._uploadFile(r, `voice${this._recMime}`, "audio", i);
  }
  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------
  _notify(e, t = !1) {
    this._toast = { text: e, error: t }, window.clearTimeout(this._toastTimer), this._toastTimer = window.setTimeout(() => this._toast = null, t ? 5e3 : 2200);
  }
  async _copy(e) {
    try {
      await navigator.clipboard.writeText(e), this._notify(this.t.copied);
    } catch {
      this._notify(e, !1);
    }
    this._selected = null;
  }
  _bridgeDown() {
    const e = this._config?.connection_entity ?? Ai;
    return this.hass?.states?.[e]?.state === "off";
  }
  _filtered() {
    const e = this._query.trim().toLowerCase();
    let t = [...this._convs];
    return t = this._filter === "archived" ? t.filter((i) => i.archived) : t.filter((i) => !i.archived), this._filter === "unread" && (t = t.filter((i) => (i.unread_count ?? 0) > 0 && !i.muted)), this._filter === "groups" && (t = t.filter((i) => i.type === "group")), e && (t = t.filter((i) => i.name.toLowerCase().includes(e))), t.sort(
      (i, s) => +!!s.pinned - +!!i.pinned || de(s.last_message?.timestamp) - de(i.last_message?.timestamp) || i.name.localeCompare(s.name)
    );
  }
  // ------------------------------------------------------------------
  // Rendering — list
  // ------------------------------------------------------------------
  _avatar(e, t, i = !1) {
    const s = pt(e);
    return d`<div
      class=${G({ avatar: !0, sm: i })}
      style=${ct({ background: `hsl(${s} 42% 40%)` })}
      aria-hidden="true"
    >
      ${vi(e)}${t && !i ? d`<span class="gbadge">${I.group}</span>` : A}
    </div>`;
  }
  _renderRow(e) {
    const t = this.t, i = e.last_message, s = e.unread_count ?? 0, n = i?.direction === "outgoing", r = e.type === "group" && i?.sender && !n ? `${i.sender}: ` : n ? `${t.you}: ` : "";
    return d`<button
      class=${G({ row: !0, unread: s > 0 && !e.muted })}
      aria-current=${this._active === e.alias ? "true" : "false"}
      @click=${() => this._open(e.alias)}
    >
      ${this._avatar(e.name, e.type === "group")}
      <div class="row-main">
        <div class="row-top">
          <span class="row-name">${e.name}</span>
          ${e.pinned ? d`<span class="flag" aria-label=${t.pin}>${I.pin}</span>` : A}
          ${e.muted ? d`<span class="flag" aria-label=${t.mute}>${I.bellOff}</span>` : A}
        </div>
        <div class="row-bottom">
          <span class="row-preview">${i ? d`${r}${gt(i, t)}` : d`<i>${e.type === "group" ? t.group : t.contact}</i>`}</span>
        </div>
      </div>
      <div class="row-end">
        <span class="row-time">${ut(i?.timestamp, this._lang, t.yesterday)}</span>
        ${s > 0 ? d`<span class=${G({ badge: !0, quiet: !!e.muted })} aria-label="${s}">${s > 99 ? "99+" : s}</span>` : A}
      </div>
    </button>`;
  }
  _renderList() {
    const e = this.t, t = this._config, i = this._bridgeDown(), s = this._filtered(), n = this._query.trim().length >= 2;
    return d`<aside class="list" data-tab=${this._tab} aria-label=${e.conversations}>
      <div class="list-head">
        <div class="head-row">
        ${t.show_branding !== !1 ? d`<div class="brand">
              <div class="brand-mark">${I.chat}</div>
              <div class="brand-text">
                <div class="brand-name">${t.title ?? e.title}</div>
                <div class="brand-sub">
                  <span class=${G({ dot: !0, on: !i, off: i })}></span>${i ? e.offline : e.brand}
                </div>
              </div>
            </div>` : d`<span></span>`}
        ${this._isAdmin ? d`<button class="icon-btn invite-btn" aria-label=${e.invite} title=${e.invite} @click=${() => this._openInvite()}>${I.invite}</button>` : A}
        </div>
        <div class="tabs" role="tablist">
          <button role="tab" aria-selected=${this._tab === "chats"} class=${G({ on: this._tab === "chats" })} @click=${() => this._tab = "chats"}>
            ${e.tabChats}${this._totalUnread() ? d`<span class="tab-badge">${this._totalUnread()}</span>` : A}
          </button>
          <button role="tab" aria-selected=${this._tab === "manage"} class=${G({ on: this._tab === "manage" })} @click=${() => this._openManage()}>
            ${e.tabManage}
          </button>
        </div>
        ${t.show_search !== !1 ? d`<label class="search">
              ${I.search}
              <input
                type="search"
                enterkeyhint="search"
                .value=${this._query}
                placeholder=${e.searchPlaceholder}
                aria-label=${e.search}
                @input=${(r) => this._setQuery(r.target.value)}
              />
              ${this._query ? d`<button class="icon-btn" aria-label=${e.clearSearch} @click=${() => this._setQuery("")}>${I.close}</button>` : A}
            </label>` : A}
        <div class="chips" role="group">
          ${["all", "unread", "groups", ...this._convs.some((r) => r.archived) || this._filter === "archived" ? ["archived"] : []].map(
      (r) => d`<button
              class="chip"
              aria-pressed=${this._filter === r}
              @click=${() => this._filter = r}
            >
              ${r === "all" ? e.filterAll : r === "unread" ? e.filterUnread : r === "groups" ? e.filterGroups : e.filterArchived}
            </button>`
    )}
        </div>
      </div>
      <div class="rows">
        ${this._tab === "manage" ? this._renderManage() : this._convsState === "loading" ? d`<div class="skeleton" aria-label=${e.loading}>
              ${[0, 1, 2, 3, 4].map(
      () => d`<div class="sk-row"><div class="sk-circle"></div><div><div class="sk-line" style="width:55%"></div><div class="sk-line" style="width:85%"></div></div></div>`
    )}
            </div>` : this._convsState === "error" ? d`<div class="empty">
                <strong>${/not.*config|entry/i.test(this._convsError) ? e.notConfigured : this._convsError}</strong>
                <button class="chip" @click=${() => void this._loadConversations()}>${e.retry}</button>
              </div>` : this._convs.length ? d`
                  ${s.length ? ri(s, (r) => r.alias, (r) => this._renderRow(r)) : n && this._hits?.length ? A : d`<div class="empty"><span>${e.noResults}</span></div>`}
                  ${n && this._hits?.length ? d`<div class="section-title">${e.messagesFound}</div>
                      ${this._hits.flatMap(
      (r) => r.messages.slice(0, 5).map((l) => {
        const c = r.alias ?? this._convs.find((b) => b.chat_ref === r.chat_ref)?.alias;
        return d`<button class="row" @click=${() => c && this._open(c)}>
                            ${this._avatar(r.name ?? c ?? "?", r.type === "group")}
                            <div class="row-main">
                              <div class="row-top"><span class="row-name">${r.name ?? c}</span></div>
                              <div class="row-preview">${this._highlight(gt(l, e), this._query)}</div>
                            </div>
                            <div class="row-end"><span class="row-time">${ut(l.timestamp, this._lang, e.yesterday)}</span></div>
                          </button>`;
      })
    )}` : A}
                ` : d`<div class="empty">
                  <div class="big">${I.chat}</div>
                  <strong>${e.emptyListTitle}</strong>
                  <span>${e.emptyListText}</span>
                </div>`}
      </div>
    </aside>`;
  }
  // ------------------------------------------------------------------
  // Rendering — thread
  // ------------------------------------------------------------------
  _ticks(e) {
    if (e.direction !== "outgoing") return A;
    if (e.pending) return d`<span class="ticks" aria-label=${this.t.sending}>${I.clock}</span>`;
    if (e.failed) return d`<span aria-label=${this.t.sendFailed}>⚠︎</span>`;
    const t = e.status === "delivered" || e.status === "read";
    return d`<span class=${G({ ticks: !0, read: e.status === "read" })}>${t ? I.check2 : I.check}</span>`;
  }
  _renderFile(e) {
    const t = e.file;
    if (!t) return A;
    const i = this.t, s = this._src(t.media_url), n = t.name || i.attachment;
    if (t.kind === "voice" && s)
      return d`<sx-voice-player
        .src=${s}
        .duration=${t.duration ?? 0}
        label-play=${i.play}
        label-pause=${i.pause}
        label-speed=${i.speed}
        label-error=${i.audioError}
      ></sx-voice-player>`;
    if (t.kind === "image" && !s && t.preview)
      return d`<img class="media" src=${t.preview} alt=${n} @click=${() => this._lightbox = t.preview ?? null} />`;
    if (t.kind === "image" && s)
      return d`<img class="media" loading="lazy" src=${s} alt=${n} @load=${() => this._stick && this._scrollBottom()} @click=${() => this._lightbox = s} />`;
    if (s && /\.(mp4|webm|mov|m4v)$/i.test(n))
      return d`<video class="media" controls preload="metadata" src=${s}></video>`;
    const r = s ? gi(t.size) : i.transferring, l = d`<span class="ficon">${t.kind === "image" ? I.image : I.file}</span>
      <span><div class="fname">${n}</div><div class="fmeta">${r}${s && t.size ? " · " + i.download : ""}</div></span>`;
    return s ? d`<a class="filechip" href=${s} target="_blank" rel="noopener" download=${n}>${l}</a>` : d`<div class="filechip">${l}</div>`;
  }
  _renderText(e) {
    return !e.text || e.file && e.text === e.file.name ? A : d`<span class="text">${_i(e.text, e.mentions).map(
      (t) => t.kind === "mention" ? d`<span class="mention">${t.value}</span>` : t.kind === "link" ? d`<a href=${t.value} target="_blank" rel="noopener noreferrer">${t.value}</a>` : t.value
    )}</span>`;
  }
  _renderMessage(e, t, i, s) {
    const n = this.t, r = i[t - 1], l = i[t + 1], c = e.direction === "outgoing", b = s.type === "group", P = (U, W) => !!U && !!W && U.direction === W.direction && (U.sender ?? "") === (W.sender ?? "") && Be(U.timestamp) === Be(W.timestamp) && Math.abs(de(U.timestamp) - de(W.timestamp)) < 5 * 6e4, S = !P(r, e), B = !P(e, l), O = `${s.alias}:${e._key ?? e.item_id ?? t}`, z = this._reactionsOf(s.alias, e), Q = this._selected === O, te = !!e.file && (e.file.kind === "image" || e.file.kind === "voice"), se = new Set(z.filter((U) => U.mine).map((U) => U.emoji)), Ee = d`<span class=${G({ foot: !0, block: te && !e.text })}>
      ${e.edited ? d`<i>${n.edited}</i>` : A}${e.pending ? n.sending : Mt(e.timestamp, this._lang)}${this._ticks(e)}
    </span>`;
    return d`<div
      class=${G({ msg: !0, out: c, in: !c, first: S, last: B, "has-reactions": z.length > 0 })}
    >
      ${!c && b ? B ? d`<div class="gutter">${this._avatar(e.sender ?? "?", !1, !0)}</div>` : d`<div class="gutter"></div>` : A}
      <div class="stack">
        ${Q && e.item_id ? d`<div class="actions" role="toolbar" aria-label=${n.react}>
              ${ui.map(
      (U) => d`<button class=${G({ on: se.has(U) })} aria-label=${U} aria-pressed=${se.has(U)} @click=${(W) => {
        W.stopPropagation(), this._toggleReaction(e, U);
      }}>${U}</button>`
    )}
              ${e.text ? d`<span class="sep"></span><button class="copy" @click=${(U) => {
      U.stopPropagation(), this._copy(e.text ?? "");
    }}>${n.copy}</button>` : A}
            </div>` : A}
        <div
          class=${G({ bubble: !0, mentioned: !!e.mentioned && !c, failed: !!e.failed })}
          tabindex="0"
          role="button"
          aria-label=${e.text ?? e.file?.name ?? ""}
          @click=${() => e.failed ? this._retry(e) : this._selected = Q ? null : O}
          @keydown=${(U) => {
      (U.key === "Enter" || U.key === " ") && (U.preventDefault(), this._selected = Q ? null : O);
    }}
        >
          ${!c && b && S ? d`<div class="sender" style=${ct({ color: `hsl(${pt(e.sender ?? "")} 60% ${this.hasAttribute("dark") ? 72 : 36}%)` })}>${e.sender}</div>` : A}
          ${this._renderFile(e)}${this._renderText(e)}${Ee}
          ${e.failed ? d`<div class="foot block">${n.sendFailed} · ${n.retry}</div>` : A}
        </div>
        ${z.length ? d`<div class="reactions">
              ${z.map(
      (U) => d`<button class=${G({ reaction: !0, mine: U.mine })} aria-pressed=${U.mine} aria-label="${U.emoji} ${U.count}" @click=${(W) => {
        W.stopPropagation(), this._toggleReaction(e, U.emoji);
      }}>
                  ${U.emoji}${U.count > 1 ? d`<small>${U.count}</small>` : A}
                </button>`
    )}
            </div>` : A}
      </div>
    </div>`;
  }
  _renderThread() {
    const e = this.t, t = this._conv(this._active);
    if (!t)
      return d`<section class="thread"><div class="placeholder">
        <div class="big">${I.chat}</div><strong>${e.pickTitle}</strong><span>${e.pickText}</span></div></section>`;
    const i = this._thread(t.alias), s = i.messages, n = [];
    let r = "";
    s.forEach((b, P) => {
      const S = Be(b.timestamp);
      S !== r && (r = S, n.push(d`<div class="day" role="separator">${fi(b.timestamp, this._lang, e.today, e.yesterday)}</div>`)), n.push(this._renderMessage(b, P, s, t));
    });
    const l = (this._input()?.value ?? this._drafts.get(t.alias) ?? "").trim().length > 0, c = this._bridgeDown();
    return d`<section class="thread" aria-label=${t.name}>
      <header class="thread-head">
        <button class="icon-btn back" aria-label=${e.back} @click=${() => this._close()}>${I.back}</button>
        ${this._avatar(t.name, t.type === "group")}
        <div class="head-main">
          <div class="head-name">${t.name}</div>
          <div class="head-sub">
            <span class=${G({ dot: !0, on: !c && t.connected !== !1, off: c })}></span>
            ${t.type === "group" ? e.group : e.contact} · ${c ? e.offline : e.online}
          </div>
        </div>
        <button class="icon-btn" aria-label=${e.moreActions} aria-expanded=${this._threadMenu} @click=${() => this._threadMenu = !this._threadMenu}>${I.more}</button>
        ${this._threadMenu ? d`<div class="menu head-menu" role="menu">
              <button role="menuitem" @click=${() => void this._setPref(t, { pinned: !t.pinned })}>${I.pin}${t.pinned ? e.unpin : e.pin}</button>
              <button role="menuitem" @click=${() => void this._setPref(t, { muted: !t.muted })}>${I.bellOff}${t.muted ? e.unmute : e.mute}</button>
              <button role="menuitem" @click=${() => void this._setPref(t, { archived: !t.archived })}>${I.archive}${t.archived ? e.unarchive : e.archive}</button>
              <button role="menuitem" @click=${() => {
      this._threadMenu = !1, this._qrEdit = { alias: t.alias, text: (t.replies ?? []).join(`
`), busy: !1 };
    }}>${I.reply}${e.quickReplies}</button>
            </div>` : A}
      </header>
      ${c ? d`<div class="banner" role="alert">${e.bridgeDown}</div>` : A}
      <div class="messages" role="log" aria-live="polite" @scroll=${this._onScroll}>
        ${i.hasMore || this._loadingOlder ? d`<div class="loader">${e.loadOlder}</div>` : A}
        ${i.error ? d`<div class="thread-empty">${i.error}<br /><button class="chip" @click=${() => void this._loadThread(t.alias)}>${e.retry}</button></div>` : i.loaded ? s.length ? n : d`<div class="thread-empty">${e.emptyThread}</div>` : d`<div class="thread-empty">${e.loading}</div>`}
      </div>
      ${!this._stick || this._newCount ? d`<button class="fab" aria-label=${e.scrollDown} @click=${() => this._scrollBottom()}>
            ${this._newCount ? d`<span class="badge">${this._newCount}</span>` : A}${I.down}
          </button>` : A}
      ${this._renderComposer(t, l)}
    </section>`;
  }
  _renderComposer(e, t) {
    const i = this.t;
    if (this._rec)
      return d`<div class="composer">
        <button class="icon-btn" aria-label=${i.cancelRecording} @click=${() => this._cancelRecording(!1)}>${I.trash}</button>
        <div class="rec" role="status">
          <span class="pulse"></span><span class="timer">${Ct(this._rec.elapsed)}</span>
          <span class="hint">${i.recording}</span>
        </div>
        <button class="send" aria-label=${i.sendVoice} @click=${() => this._stopRecording()}>${I.send}</button>
      </div>`;
    const s = e.replies?.length ? d`<div class="quick" role="group" aria-label=${i.quickReplies}>
          ${e.replies.map((n) => d`<button class="chip" @click=${() => void this._quickSend(e.alias, n)}>${n}</button>`)}
        </div>` : A;
    return d`${s}<div class="composer">
      ${this._menu ? d`<div class="menu" role="menu">
            <button role="menuitem" @click=${() => this.renderRoot.querySelector("#pick-media")?.click()}>${I.image}${i.photoVideo}</button>
            <button role="menuitem" @click=${() => this.renderRoot.querySelector("#pick-file")?.click()}>${I.file}${i.file}</button>
          </div>` : A}
      ${this._mentionList.length ? d`<div class="mentions" role="listbox" aria-label=${i.members}>
            ${this._mentionList.map(
      (n, r) => d`<button role="option" aria-selected=${r === this._mentionIdx} @mousedown=${(l) => l.preventDefault()} @click=${() => this._pickMention(n)}>
                ${this._avatar(n, !1, !0)}<span>${n}</span>
              </button>`
    )}
          </div>` : A}
      <input id="pick-media" type="file" accept="image/*,video/*" multiple hidden @change=${this._onFilePicked} />
      <input id="pick-voice" type="file" accept="audio/*" capture hidden @change=${this._onVoicePicked} />
      <input id="pick-file" type="file" accept="image/*,video/*,audio/*" multiple hidden @change=${this._onFilePicked} />
      <button class="icon-btn" aria-label=${i.attach} aria-expanded=${this._menu} @click=${() => this._menu = !this._menu}>${I.attach}</button>
      <div class="field">
        <textarea
          rows="1"
          enterkeyhint="send"
          autocomplete="off"
          autocapitalize="sentences"
          placeholder=${e.type === "group" ? `${i.typeMessage} · @` : i.typeMessage}
          aria-label=${i.typeMessage}
          @input=${this._onInput}
          @keydown=${this._onKeydown}
          @focus=${() => this._menu = !1}
        ></textarea>
      </div>
      ${t ? d`<button class="send" aria-label=${i.send} @click=${() => void this._sendText()}>${I.send}</button>` : d`<button class="send" aria-label=${i.record} @click=${() => void this._startRecording()}>${I.mic}</button>`}
    </div>`;
  }
  render() {
    if (!this._config) return d``;
    const e = this._active ? "thread" : "list";
    return d`<div
        class="app"
        data-layout=${this._layout}
        data-view=${e}
        @click=${(t) => {
      const i = t.composedPath();
      this._selected && !i.some((s) => s.classList?.contains("stack")) && (this._selected = null), this._menu && !i.some((s) => s.classList?.contains("menu") || s.classList?.contains("icon-btn")) && (this._menu = !1), this._threadMenu && !i.some((s) => s.classList?.contains("menu") || s.classList?.contains("icon-btn")) && (this._threadMenu = !1);
    }}
      >
        ${this._renderList()}${this._renderThread()}
        ${this._lightbox ? d`<div class="lightbox" @click=${() => this._lightbox = null}>
              <button class="icon-btn" aria-label=${this.t.close}>${I.close}</button>
              <img src=${this._lightbox} alt="" />
            </div>` : A}
        ${this._renderInvite()}
        ${this._renderDialog()}
        ${this._renderQrEdit()}
        ${this._voiceHelp ? d`<div class="lightbox" @click=${() => this._voiceHelp = !1}>
              <div class="sheet" @click=${(t) => t.stopPropagation()}>
                <h3>${this.t.voiceHelpTitle}</h3>
                ${this._secRec?.loading ? d`<div class="qr-box"><span class="spinner"></span></div>` : A}
                ${this._secRec?.error ? d`<p><strong>${this.t.recEnableTitle}</strong></p>
                      <ol class="steps">
                        <li>${this.t.recEnable1}</li>
                        <li>${this.t.recEnable2}</li>
                        <li>${this.t.recEnable3}</li>
                      </ol>
                      ${this._secRec.error === this.t.recorderDisabled ? A : d`<p class="rec-error">${this._secRec.error}</p>`}` : A}
                ${this._secRec?.url ? d`<p>${this.t.voiceHelpBody}</p>
                      <ol class="steps">
                        <li>${this.t.recStep1}</li>
                        <li>${this.t.recStep2}</li>
                        <li>${this.t.recStep3}</li>
                      </ol>
                      <details class="qr-more">
                        <summary>${this.t.recQr}</summary>
                        <div class="qr-box">${this._qr(this._secRec.url)}</div>
                      </details>` : A}
                <div class="sheet-actions">
                  ${this._secRec?.url ? d`<a class="sheet-btn primary" href=${this._secRec.url} target="_blank" rel="noopener">${this.t.recorderOpen}</a>` : A}
                  ${this._secRec?.error ? d`<button class="sheet-btn primary" @click=${() => void this._openRecorder()}>${this.t.retry}</button>` : A}
                  <button
                    class="sheet-btn"
                    @click=${() => {
      this._voiceHelp = !1, this.renderRoot.querySelector("#pick-voice")?.click();
    }}
                  >
                    ${this.t.voiceHelpPick}
                  </button>
                  <a class="sheet-btn" href=${Mi} target="_blank" rel="noopener">${this.t.voiceHelpGuide}</a>
                  <button class="sheet-btn" @click=${() => this._voiceHelp = !1}>${this.t.close}</button>
                </div>
              </div>
            </div>` : A}
        ${this._toast ? d`<div class=${G({ toast: !0, error: this._toast.error })} role="status">${this._toast.text}</div>` : A}
      </div>`;
  }
}
customElements.get("simplex-messenger-card") || customElements.define("simplex-messenger-card", Ce);
window.customCards = window.customCards || [];
window.customCards.some((a) => a.type === "simplex-messenger-card") || window.customCards.push({
  type: "simplex-messenger-card",
  name: "SimpleX Messenger",
  description: "Messagerie complète façon appli : conversations, groupes, réactions, vocaux, mentions. PC, tablette, téléphone.",
  preview: !1
});
export {
  Ce as SimplexMessengerCard
};
