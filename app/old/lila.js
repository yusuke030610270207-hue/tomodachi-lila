// リラの絵の部品: UFOに乗った宇宙人(アバター)を、a/ フォルダの絵を重ねて描く
// 絵は a/ に入っています(h=あたま、b=ふく、fx=ひょうじょう、uf=UFO、sky=空 など)

export const A = (name, ext = "webp") => `../a/${name}.${ext}`;
const p2 = (n) => String(n).padStart(2, "0");

function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else e.setAttribute(k, v);
  }
  kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) e.append(c); });
  return e;
}
const pic = (name, props) => el("img", { src: A(name), alt: "", decoding: "async", draggable: "false", ...(props || {}) });

// はだの色(10色)。絵はクリーム色で描いてあり、ほかの色はその場で色を変える
export const SKINS = {
  c: ["クリーム", [255, 238, 214]], m: ["ミント", [216, 243, 226]], l: ["ラベンダー", [231, 224, 250]],
  p: ["さくら", [255, 222, 232]], s: ["そら", [214, 234, 252]], y: ["レモン", [255, 246, 196]],
  o: ["もも", [255, 214, 190]], w: ["しろ", [250, 250, 248]], t: ["あさぎ", [190, 236, 232]], g: ["わかば", [214, 240, 200]],
};
export const HEAD_COUNT = 48;
export const BODY_COUNT = 36;
export const UFO_COUNT = 36;
export const FACE_COUNT = 24;
// もちもの(手にもつ)と、せなか(背中につける)。0 は「なし」
export const HANDS = [0, 9, 33, 10, 40, 11, 35, 12, 38, 17, 34, 18, 39, 19, 45, 20, 36, 21, 37, 22, 41, 23, 42, 24, 43, 44, 46, 47, 48];
export const BACKS = [0, 13, 14, 15, 16, 25, 26, 27, 28, 29, 30, 31, 32];
// もちもの・せなかの絵の大きさ(よこ, たて)
const IT = { 9: [156, 180], 10: [165, 170], 11: [149, 163], 12: [155, 163], 13: [170, 100], 14: [170, 129], 15: [170, 139], 16: [156, 170], 17: [140, 170], 18: [170, 166], 19: [167, 170], 20: [170, 121], 21: [111, 170], 22: [170, 136], 23: [142, 170], 24: [170, 163], 25: [170, 103], 26: [170, 70], 27: [170, 109], 28: [170, 108], 29: [170, 165], 30: [170, 154], 31: [170, 144], 32: [170, 139], 33: [147, 170], 34: [150, 170], 35: [170, 169], 36: [170, 147], 37: [170, 152], 38: [170, 170], 39: [161, 170], 40: [136, 170], 41: [170, 168], 42: [170, 155], 43: [170, 149], 44: [170, 133], 45: [170, 167], 46: [128, 170], 47: [170, 149], 48: [141, 170] };
// UFOの絵の、たて÷よこ
const UFR = [0, .73, .76, .76, .74, .74, .76, .75, .7, .75, .7, .78, .82, .78, .78, .79, .79, .79, .79, .8, .79, .81, .79, .8, .8, .87, .87, .87, .85, .88, .9, .9, .87, .91, .93, .91, .92];

const tinted = {};
function tintURL(im, base, k) {
  const cv = document.createElement("canvas");
  cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const cx = cv.getContext("2d");
  cx.drawImage(im, 0, 0);
  const d = cx.getImageData(0, 0, cv.width, cv.height), a = d.data, t = SKINS[k][1], sk = [255, 238, 214];
  const head = base[0] === "h", n = +base.slice(1), useEll = head && ![1, 25, 26, 27, 28].includes(n);
  const th = head ? 15 : (n === 13 ? 15 : 9), W = cv.width, sx = 204 / W;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] < 8) continue;
    const r = a[i], g = a[i + 1], b = a[i + 2], mx = Math.max(r, g, b, 1);
    const dd = Math.max(Math.abs(r / mx - 1), Math.abs(g / mx - sk[1] / 255), Math.abs(b / mx - sk[2] / 255)) * 255;
    let w = Math.min(1, Math.max(0, 1.6 - dd / th)) * Math.min(1, Math.max(0, ((r + g + b) / 3 - 195) / 25));
    if (w && useEll) {
      const px = (i / 4) % W * sx, py = Math.floor(i / 4 / W) * sx;
      w *= Math.min(1, Math.max(0, (1.25 - Math.hypot((px - 102) / 67.2, (py - 135.6) / 52.8)) * 4));
    }
    if (w) {
      a[i] = r * (1 - w) + r * t[0] / sk[0] * w;
      a[i + 1] = g * (1 - w) + g * t[1] / sk[1] * w;
      a[i + 2] = b * (1 - w) + b * t[2] / sk[2] * w;
    }
  }
  cx.putImageData(d, 0, 0);
  return cv.toDataURL("image/png");
}
function skinImg(base, k, props) {
  const e = pic(base + "c", props);
  k = SKINS[k] ? k : "c";
  if (k !== "c") {
    const key = base + k;
    if (tinted[key]) e.src = tinted[key];
    else {
      const im = new Image();
      im.onload = () => {
        try { tinted[key] = tinted[key] || tintURL(im, base, k); e.src = tinted[key]; } catch (_) { /* 色が変えられなくても、クリーム色で出す */ }
      };
      im.src = A(base + "c");
    }
  }
  return e;
}

const clampN = (v, max, d) => (Number.isInteger(v) && v >= 1 && v <= max ? v : d);

// その人の見た目。まだ「きせかえ」がないので、人ごとに決まった見た目を自動でつくる
// (あとで profiles に look が入ったら、そちらを使う)
export function lookOf(p) {
  const id = String((p && p.id) || (p && p.name) || "?");
  let x = 2166136261;
  for (let i = 0; i < id.length; i++) { x ^= id.charCodeAt(i); x = Math.imul(x, 16777619); }
  const pickN = (n) => { x = Math.imul(x ^ (x >>> 15), 2246822507) ^ 0x9e3779b9; return ((x >>> 0) % n) + 1; };
  const keys = Object.keys(SKINS);
  const auto = { skin: keys[pickN(keys.length) - 1], h: pickN(HEAD_COUNT), b: pickN(BODY_COUNT), ufo: pickN(UFO_COUNT), ex: 1 };
  const L = p && p.look && typeof p.look === "object" ? p.look : {};
  return {
    skin: SKINS[L.skin] ? L.skin : auto.skin,
    h: clampN(L.h, HEAD_COUNT, auto.h),
    b: clampN(L.b, BODY_COUNT, auto.b),
    ufo: clampN(L.ufo, UFO_COUNT, auto.ufo),
    ex: clampN(L.ex, FACE_COUNT, auto.ex),
    hand: HANDS.includes(L.hand) ? L.hand : 0,
    back: BACKS.includes(L.back) ? L.back : 0,
  };
}

// 宇宙人(あたま+ふく+ひょうじょう)。w は横幅
export function alien(look, w) {
  const s = w / 204;
  const box = el("div", { class: "lila-av", style: `width:${w}px;height:${270 * s}px` });
  const add = (name, x, y, ww) => box.append(pic(name, { style: `left:${x * s}px;top:${y * s}px;width:${ww * s}px` }));
  if (look.back && IT[look.back]) {
    const [bw, bh] = IT[look.back];
    const k = [13, 14, 15, 25, 26, 27, 28].includes(look.back) ? 1.12 : 0.8;
    const ww = bw * k;
    add("it" + p2(look.back), 102 - ww / 2 + ({ 29: 36, 16: 34 }[look.back] || 0), ({ 32: 100, 29: 212, 30: 215, 31: 218, 16: 200 }[look.back] || 188) - bh * k / 2, ww);
  }
  box.append(
    skinImg("b" + p2(look.b), look.skin, { style: `left:0;top:${167 * s}px;width:${204 * s}px` }),
    skinImg("h" + p2(look.h), look.skin, { style: `left:0;top:0;width:${204 * s}px` }),
    pic("fx" + p2(look.ex), { style: `left:0;top:0;width:${204 * s}px` }));
  if (look.hand && IT[look.hand]) {
    const [hw, hh] = IT[look.hand];
    const ww = hw * 0.3;
    add("it" + p2(look.hand), 143 - ww * 0.38, 214 - hh * 0.3 * 0.62, ww);
  }
  return box;
}

// UFOに乗った宇宙人。W は横幅
export function ufo(look, W, aura) {
  const H = W * UFR[look.ufo], a = "uf" + p2(look.ufo);
  const inn = el("div", { class: "lila-ufo-in" });
  // 今日のきもち: 色がオーラになり、マークがそばに浮かぶ
  if (aura && aura.color) inn.append(el("div", { class: "lila-aura", style: `background:radial-gradient(closest-side,${aura.color}cc 0%,${aura.color}55 55%,transparent 100%)` }));
  if (aura && aura.mark) inn.append(pic("mk" + p2(aura.mark), { class: "lila-mk", style: `width:${W * 0.28}px` }));
  inn.append(pic(a, { class: "base" }));
  const aw = W * .66, ah = aw * 270 / 204, cut = H * .52, lift = Math.max(0, ah * .7 - cut) + 2;
  const seat = el("div", { class: "seat", style: `top:${-lift}px;height:${lift + cut}px` });
  const av = alien(look, aw);
  av.style.cssText += `;position:absolute;left:${(W - aw) / 2}px;top:${lift + cut - ah * .7}px`;
  seat.append(av);
  inn.append(seat, pic(a, { class: "body" }));
  return el("div", { class: "lila-ufo", style: `width:${W}px` }, inn);
}

// 星の形の未読マーク
export function starBadge(n) {
  if (!n) return null;
  return el("span", { class: "lila-bdg", "aria-label": `未読${n}件` }, n > 99 ? "99+" : String(n));
}

// 星の絵(テーマ12種)。星ごとに決まった絵を出す
export function starArt(club) {
  let n = Number.isInteger(club && club.theme) && club.theme >= 1 && club.theme <= 12 ? club.theme : 0;
  if (!n) {
    const id = String((club && club.id) || "");
    let x = 7;
    for (let i = 0; i < id.length; i++) x = (x * 31 + id.charCodeAt(i)) >>> 0;
    n = (x % 12) + 1;
  }
  return A("th" + p2(n));
}
export const markArt = (n) => A("mk" + p2(n));
export const growArt = (lv) => A("st" + p2(Math.max(1, Math.min(10, lv))));
export const partArt = (kind, n, skin) => (kind === "hand" || kind === "back" ? (n ? pic("it" + p2(n)) : el("span", { class: "none-item" }, "なし")) : kind === "ufo" ? pic("uf" + p2(n)) : kind === "ex" ? pic("fx" + p2(n)) : skinImg((kind === "h" ? "h" : "b") + p2(n), skin));
