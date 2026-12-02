// 高次元SNS リラ: ひろば・星・トーク・プロフィール
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY } from "../config.js";
import { EMOJIS, createStrokeEditor, renderEmojiAura, hslToHex } from "./aura.js";
import { TEMPLATES, recognize, drawStamp, FACES, DECOS, BORDERS } from "./stamp.js";
import { A as ART, lookOf, ufo, starBadge, alien, starArt, markArt, growArt, partArt, SKINS, HEAD_COUNT, BODY_COUNT, UFO_COUNT, FACE_COUNT, HANDS, BACKS } from "./lila.js";
import { COLORS, CORDER, MOODS, MOOD, SOUNDS, playSound, need, LVT, titleOf } from "./lila-data.js";
import { analyzeVoice, paintVoice, startRecording, decodeAudio, playBuffer } from "./voice.js";

const APP_VERSION = "3.0(銀河・きせかえ・今日のきもち・星あつめ)";

const app = document.getElementById("app");
const configured = /^https:\/\/[^\s]+\.supabase\.co/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20;
const pushConfigured = VAPID_PUBLIC_KEY.length > 40;

let supabase = null;

const S = {
  userId: undefined, // undefined=まだ不明 / null=ログインしていない
  me: null,
  people: [],
  convs: [],
  view: null,
  chat: null,
  channel: null,
  lastRead: {},
  counted: new Set(),
  nav: 0,
};

/* ------------------------------------------------------------------ */
/* 小さな道具                                                          */
/* ------------------------------------------------------------------ */

function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style") el.setAttribute("style", v);
    else if (k.startsWith("on")) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in el) el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

const SVG_NS = "http://www.w3.org/2000/svg";
function svg(paths, size = 24) {
  const s = document.createElementNS(SVG_NS, "svg");
  const attrs = {
    viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor",
    "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true",
  };
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  for (const d of paths) {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    s.append(p);
  }
  return s;
}
const ICON = {
  plus: ["M12 5v14M5 12h14"],
  back: ["M15 5l-7 7 7 7"],
  image: ["M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z", "M9 10.5a1.5 1.5 0 1 0 0 .01", "M21 16l-5-4-8 7"],
  send: ["M21 3L3 10.5l7 2.5 2.5 7z", "M10 13L21 3"],
  stamp: ["M12 20.5s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1z"],
  sparkle: ["M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z", "M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"],
};

function iconBtn(label, icon, onclick) {
  return h("button", { class: "icon-btn", type: "button", "aria-label": label, onclick }, svg(icon));
}

const safeColor = (c, fallback) => (/^#[0-9a-fA-F]{6}$/.test(c || "") ? c : fallback);

function avatar(p, size = 52) {
  const cols = colorsOf(p);
  const kind = p && p.icon_kind;
  const val = p && p.icon_value;
  const initial = Array.from((p && p.name ? p.name : "?").trim())[0] || "?";
  let pic;
  if (kind === "photo" && val) {
    const img = h("img", { class: "av-img", alt: "" });
    mediaUrl(val).then((u) => { if (u) img.src = u; });
    pic = h("div", { class: "av-pic photo" }, img);
  } else if (kind === "emoji" && val) {
    pic = h("div", { class: "av-pic emoji", style: `background:${softGradient(cols, 0.72)};font-size:${Math.round(size * 0.46)}px` }, val);
  } else {
    pic = h("div", { class: "av-pic", style: `background:linear-gradient(135deg,${cols[0]},${cols[1]});font-size:${Math.round(size * 0.4)}px` }, initial);
  }
  return h("div", {
    class: "av",
    style: `width:${size}px;height:${size}px;background:conic-gradient(from 20deg,${cols[0]},${cols[1]},${cols[2]},${cols[0]});box-shadow:0 0 ${Math.round(size / 3)}px ${cols[0]}99`,
  }, h("div", { class: "av-in" }, pic));
}

// ファイル名に使う、かぶらない名前(古い端末でも動くように)
function newId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const x = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

const pad = (n) => String(n).padStart(2, "0");
const WEEK = "日月火水木金土";
function hhmm(iso) {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function dayLabel(iso) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}月${d.getDate()}日(${WEEK[d.getDay()]})`;
}
function listTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOf(now) - startOf(d)) / 86400000);
  if (diffDays <= 0) return hhmm(iso);
  if (diffDays === 1) return "昨日";
  if (diffDays < 7) return `${WEEK[d.getDay()]}曜`;
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

let toastTimer = null;
function toast(msg) {
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  const t = h("div", { class: "toast", role: "status" }, msg);
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 3800);
}

function jpError(err) {
  const m = (err && err.message) || String(err);
  if (/Invalid login credentials/i.test(m)) return "メールアドレスかパスワードがちがいます";
  if (/already registered|already been registered/i.test(m)) return "このメールアドレスはすでに登録されています";
  if (/at least \d+ characters/i.test(m)) return "パスワードは6文字以上にしてください";
  if (/valid email|invalid format/i.test(m)) return "メールアドレスの形がちがうようです";
  if (/signups? not allowed|signup is disabled/i.test(m)) return "いまは新しい登録を受け付けていません";
  if (/rate limit/i.test(m)) return "短い時間に何度も試したようです。少し待ってからもう一度どうぞ";
  if (/Failed to fetch|NetworkError|network/i.test(m)) return "通信できませんでした。電波のよいところでもう一度どうぞ";
  if (missingTable(err)) return "この機能はまだ準備中です(SETUP.md の「ステップ2」)";
  if (/row-level security/i.test(m)) return "この操作はできない設定になっています";
  return m;
}

function setScreen(el) {
  app.replaceChildren(el);
}

/* ------------------------------------------------------------------ */
/* 起動                                                                */
/* ------------------------------------------------------------------ */

function showSetupNeeded() {
  setScreen(h("div", { class: "screen" },
    h("div", { class: "auth" },
      h("div", { class: "orb" }),
      h("h1", {}, "もう少しで始められます"),
      h("p", { class: "tagline" }, "config.js に、Supabase の情報を貼ってください。"),
      h("div", { class: "panel", style: "width:100%;max-width:360px" },
        h("p", {}, "手順は SETUP.md の「5」に書いてあります。貼り終えたら、このページを開き直してください。")))));
}

async function boot() {
  if (!configured) return showSetupNeeded();

  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("../sw.js").catch(() => {});
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    const id = session && session.user ? session.user.id : null;
    if (id === S.userId) return; // 更新(トークンの再取得など)のときは何もしない
    S.userId = id;
    setTimeout(onUserChange, 0);
  });

  window.addEventListener("hashchange", route);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && S.me) refreshAll();
  });
}

async function onUserChange() {
  if (S.channel) {
    supabase.removeChannel(S.channel);
    S.channel = null;
  }
  S.me = null;
  S.convs = [];
  S.people = [];
  S.chat = null;
  S.counted = new Set();

  if (!S.userId) {
    S.view = null;
    clearBadge();
    return showAuth("login");
  }

  try {
    const { data: me, error } = await supabase.from("profiles").select("*").eq("id", S.userId).single();
    if (error) throw error;
    S.me = me;
    S.lastRead = readLastRead();
    await Promise.all([loadPeople(), loadConvs(), loadPoints(), loadFriends()]);
    subscribeRealtime();
    syncPush();
    route();
  } catch (err) {
    showAuth("login", "うまく読み込めませんでした: " + jpError(err));
  }
}

function readLastRead() {
  try {
    return JSON.parse(localStorage.getItem("lastRead:" + S.userId) || "{}");
  } catch (_) {
    return {};
  }
}
function saveLastRead() {
  try {
    localStorage.setItem("lastRead:" + S.userId, JSON.stringify(S.lastRead));
  } catch (_) { /* 保存できなくても動く */ }
}

/* ------------------------------------------------------------------ */
/* データ                                                              */
/* ------------------------------------------------------------------ */

async function loadPeople() {
  const { data, error } = await supabase.from("profiles").select("*").order("name").limit(500);
  if (error) throw error;
  S.people = data || [];
}

async function loadConvs() {
  const { data: mine, error } = await supabase
    .from("conversation_members")
    .select("conversation_id, conversations(id, kind, title, created_at)")
    .eq("user_id", S.me.id);
  if (error) throw error;

  const convMap = new Map();
  (mine || []).forEach((row) => {
    if (row.conversations) convMap.set(row.conversations.id, { ...row.conversations, members: [], last: null, unread: 0 });
  });
  const ids = [...convMap.keys()];

  if (ids.length) {
    const [{ data: mem, error: e2 }, { data: msgs, error: e3 }] = await Promise.all([
      supabase.from("conversation_members").select("conversation_id, profiles(*)").in("conversation_id", ids),
      supabase.from("messages").select("*").in("conversation_id", ids).order("created_at", { ascending: false }).limit(300),
    ]);
    if (e2) throw e2;
    if (e3) throw e3;
    (mem || []).forEach((m) => {
      const c = convMap.get(m.conversation_id);
      if (c && m.profiles) c.members.push(m.profiles);
    });
    (msgs || []).forEach((m) => {
      const c = convMap.get(m.conversation_id);
      if (!c) return;
      if (!c.last) c.last = m;
      const readAt = S.lastRead[c.id];
      if (m.sender_id !== S.me.id && (!readAt || m.created_at > readAt)) c.unread += 1;
      S.counted.add(m.id);
    });
  }

  S.convs = [...convMap.values()];
  sortConvs();
}

function sortConvs() {
  const key = (c) => (c.last ? c.last.created_at : c.created_at);
  S.convs.sort((a, b) => (key(a) < key(b) ? 1 : -1));
}

function partnerOf(conv) {
  return conv.members.find((p) => p.id !== S.me.id) || S.me;
}
function convName(conv) {
  if (conv.kind === "group") return conv.title || conv.members.map((p) => p.name).join("、");
  return partnerOf(conv).name || "(名前なし)";
}
function previewOf(m) {
  if (!m) return "まだメッセージはありません";
  if (m.kind === "text") return m.body || "";
  if (m.kind === "image") return m.body === "aura" ? "今日のイメージを送りました" : m.body === "stamp" ? "スタンプを送りました" : "画像を送りました";
  if (m.kind === "voice") return "音声メッセージ";
  if (m.kind === "stamp") return "スタンプを送りました";
  return "ファイルを送りました";
}

function markRead(conv) {
  if (conv.last) {
    S.lastRead[conv.id] = conv.last.created_at;
    saveLastRead();
  }
  conv.unread = 0;
  refreshBadge();
  // 相手に「既読」がわかるように、どこまで読んだかを残す
  if (supabase && S.me) {
    supabase.from("conversation_members").update({ last_read_at: new Date().toISOString() })
      .eq("conversation_id", conv.id).eq("user_id", S.me.id).then(() => {}, () => {});
  }
}

// ホーム画面のアイコンに、未読の合計を出す(ホーム画面に追加したアプリで動きます)
function refreshBadge() {
  if (!S.me) return;
  const n = S.convs.reduce((sum, c) => sum + c.unread, 0);
  try {
    if (n > 0 && "setAppBadge" in navigator) navigator.setAppBadge(n).catch(() => {});
    else if (n === 0 && "clearAppBadge" in navigator) navigator.clearAppBadge().catch(() => {});
    // アプリを閉じているときに通知が届いたら、ここから数え続ける
    if ("caches" in window) {
      caches.open("badge-v1").then((c) => c.put("/badge-count", new Response(String(n)))).catch(() => {});
    }
  } catch (_) { /* 数字が出せない端末でも、ほかは動く */ }
}

function clearBadge() {
  try {
    if ("clearAppBadge" in navigator) navigator.clearAppBadge().catch(() => {});
    if ("caches" in window) caches.delete("badge-v1").catch(() => {});
  } catch (_) { /* 何もしない */ }
}

/* ------------------------------------------------------------------ */
/* リアルタイム                                                        */
/* ------------------------------------------------------------------ */

function subscribeRealtime() {
  S.channel = supabase
    .channel("messages-all")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => onNewMessage(payload.new))
    .subscribe();
}

async function onNewMessage(m) {
  if (!m || S.counted.has(m.id)) return;
  S.counted.add(m.id);

  let conv = S.convs.find((c) => c.id === m.conversation_id);
  if (!conv) {
    // 新しく始まったトーク。まるごと読み直す(未読の数もここで数える)
    try { await loadConvs(); } catch (_) { return; }
    renderList();
    return;
  }
  if (!conv.last || m.created_at >= conv.last.created_at) conv.last = m;

  const viewing = S.view && S.view.name === "chat" && S.view.cid === conv.id;
  if (viewing) {
    appendMessage(m);
    if (document.visibilityState === "visible") markRead(conv);
  } else if (m.sender_id !== S.me.id) {
    conv.unread += 1;
  }

  sortConvs();
  renderList();
}

async function refreshAll() {
  try {
    await loadConvs();
    if (S.view && S.view.name === "chat" && S.chat) {
      const { data } = await supabase.from("messages").select("*").eq("conversation_id", S.chat.cid).order("created_at", { ascending: false }).limit(50);
      (data || []).reverse().forEach(appendMessage);
      const conv = S.convs.find((c) => c.id === S.chat.cid);
      if (conv) markRead(conv);
    }
    renderList();
  } catch (_) { /* 次の機会にまた読む */ }
}

/* ------------------------------------------------------------------ */
/* 画面の切り替え                                                      */
/* ------------------------------------------------------------------ */

function route() {
  if (!S.me) return;
  S.nav += 1;
  S.chat = null;
  if (S.clubChannel) { supabase.removeChannel(S.clubChannel); S.clubChannel = null; }
  const parts = (location.hash || "#/").split("/");
  const a = parts[1];
  const b = parts[2];
  if (a === "chat" && b) return showChat(b);
  if (a === "aura" && b) return showAura(b);
  if (a === "stamp" && b) return showStamp(b);
  if (a === "draw" && b) return showDraw(b);
  if (a === "talks") return showList();
  if (a === "feed") return showHome();
  if (a === "today") return showToday();
  if (a === "closet") return showCloset();
  if (a === "clubs") return b ? (parts[3] === "talk" ? showClubTalk(b) : parts[3] === "edit" ? showClubEdit(b) : parts[3] === "board" ? showClubBoard(b) : parts[3] === "tree" ? showClubTree(b) : parts[3] === "look" ? showClubLook(b) : showClub(b)) : showClubs();
  if (a === "news") return showNews();
  if (a === "u" && b) return showProfile(b);
  if (a === "me") return b === "edit" ? showProfileEdit() : showProfile(S.me.id);
  if (a === "new") return showNew();
  if (a === "settings") return showSettings();
  return showGalaxy();
}

/* ---------- ログイン ---------- */

// ログイン画面のロゴ(アイコンと、筆記体の Lila)
function logo() {
  const spread = (text, cls) => h("div", { class: "logo-line " + cls, "aria-hidden": "true" }, Array.from(text).map((c) => h("span", {}, c)));
  const star = document.createElementNS(SVG_NS, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 40 68", width: "18", height: "31", "aria-hidden": "true" })) star.setAttribute(k, v);
  const sp = document.createElementNS(SVG_NS, "path");
  sp.setAttribute("d", "M20,2 Q21.44,31.44 38,34 Q21.44,36.56 20,66 Q18.56,36.56 2,34 Q18.56,31.44 20,2 Z");
  sp.setAttribute("fill", "#f1d480");
  star.append(sp);
  return h("div", { class: "logo" },
    h("img", { class: "logo-icon", src: "../apple-touch-icon.png", alt: "" }),
    h("div", { class: "logo-word" },
      spread("高次元SNSリラ", "l1"),
      h("h1", { class: "logo-name", "aria-label": "高次元SNS リラ 声と色でつながる場所" }, "Lila", star),
      spread("声と色でつながる場所", "l2")));
}

function showAuth(mode = "login", msg = "") {
  S.view = { name: "auth" };
  const isSignup = mode === "signup";

  const name = isSignup
    ? h("input", { type: "text", placeholder: "表示する名前", autocomplete: "nickname", required: true, maxLength: 20 })
    : null;
  const email = h("input", { type: "email", placeholder: "メールアドレス", autocomplete: "email", required: true });
  const pass = h("input", {
    type: "password", placeholder: "パスワード(6文字以上)", required: true, minLength: 6,
    autocomplete: isSignup ? "new-password" : "current-password",
  });
  const note = h("div", { class: "note", role: "alert" }, msg);
  const btn = h("button", { class: "primary", type: "submit" }, isSignup ? "はじめる" : "ログイン");

  const form = h("form", {
    class: "auth-form",
    onsubmit: async (e) => {
      e.preventDefault();
      btn.disabled = true;
      note.textContent = "";
      try {
        if (isSignup) {
          const { data, error } = await supabase.auth.signUp({
            email: email.value.trim(),
            password: pass.value,
            options: { data: { name: name.value.trim() } },
          });
          if (error) throw error;
          if (!data.session) note.textContent = "確認メールを送りました。メールのリンクを開いてから、ログインしてください。";
        } else {
          const { error } = await supabase.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
          if (error) throw error;
        }
      } catch (err) {
        note.textContent = jpError(err);
      } finally {
        btn.disabled = false;
      }
    },
  }, name, email, pass, note, btn);

  setScreen(h("div", { class: "screen" },
    h("div", { class: "auth" },
      logo(),
      form,
      h("button", { class: "link", type: "button", onclick: () => showAuth(isSignup ? "login" : "signup") },
        isSignup ? "すでに登録している方はこちら" : "はじめての方はこちら"))));
}

/* ---------- トーク一覧 ---------- */

// おはなし: 「イラスト」(UFOがふわふわ浮かぶ空)と「リスト」を切りかえて見る
function talkPrefs() {
  if (!S.talk) {
    S.talk = { mode: "float", fil: "all" };
    try {
      const saved = JSON.parse(localStorage.getItem("talkView") || "{}");
      if (saved.mode === "list" || saved.mode === "float") S.talk.mode = saved.mode;
    } catch (_) { /* 覚えていなくても動く */ }
  }
  return S.talk;
}

function showList() {
  S.view = { name: "list" };
  const body = h("div", { class: "talk-body" });
  S.listEl = body;
  setScreen(h("div", { class: "screen" },
    brandbar(),
    h("div", { class: "page-title split" },
      h("div", {}, h("h1", {}, "おはなし"), h("p", {}, "近くにいるほど、さいきん話した人")),
      h("div", { class: "title-btns" },
        h("a", { class: "news-btn", href: "#/news", "aria-label": "おしらせ" + (newsCount() ? ` ${newsCount()}件` : "") }, h("img", { src: ART("ic14"), alt: "" }), starBadge(newsCount())),
        iconBtn("新しいおはなしをはじめる", ICON.plus, () => { location.hash = "#/new"; }))),
    pushBanner(),
    body,
    tabbar("talks")));
  renderList();
}

// ふきだしの中身: いちばん新しいメッセージを、そのまま小さく見せる
function sayNode(c, k) {
  const m = c.last;
  const S0 = Math.max(26, 46 * k);
  const fs = Math.max(10, 12.5 * k);
  let inner;
  let big = false;
  if (!m) inner = h("span", { class: "say-t" }, "まだなにもないよ");
  else if (m.kind === "image" && m.file_path) {
    big = true;
    const img = h("img", { alt: m.body === "stamp" ? "スタンプ" : m.body === "aura" ? "今日のイメージ" : "しゃしん", style: `height:${S0}px;max-width:${S0 * 1.4}px` });
    img.className = "say-img" + (m.body === "stamp" ? " stamp" : "");
    signedUrl(m.file_path).then((u) => { if (u) img.src = u; });
    inner = img;
  } else if (m.kind === "stamp" && /^sp(0[1-9]|1[0-6])$/.test(m.body || "")) {
    big = true;
    inner = h("img", { class: "say-img stamp", src: ART(m.body), alt: "スタンプ", style: `height:${S0}px` });
  } else if (m.kind === "voice") {
    big = true;
    inner = h("span", { class: "vmark", style: `height:${S0 * 0.6}px` },
      [.5, .9, .6, 1, .7, .4, .8].map((x, i) => h("i", { style: `height:${S0 * 0.6 * x}px;animation-delay:${-i * 0.17}s` })),
      h("span", { class: "vmark-t" }, "こえ"));
  } else inner = h("span", { class: "say-t" }, previewOf(m));
  const who = m && c.kind === "group" && m.sender_id !== S.me.id ? (c.members.find((p) => p.id === m.sender_id) || {}).name : "";
  return h("div", { class: "say-wrap" },
    h("div", { class: "say" + (big ? " big" : ""), style: `font-size:${fs}px` }, who ? h("span", { class: "say-who" }, who + "：") : null, inner),
    h("div", { class: "say-tail", "aria-hidden": "true" }));
}

// おはなしの相手の絵: 1対1はUFOがひとつ、グループはUFOが集まる
function talkIcon(c, W) {
  if (c.kind !== "group") return ufoOf(partnerOf(c), W);
  const others = c.members.filter((p) => p.id !== S.me.id).slice(0, 3);
  const box = h("div", { class: "ufo-group", style: `width:${W * 1.5}px;height:${W * 1.05}px` });
  [[50, 30], [27, 66], [73, 66]].forEach(([x, y], i) => {
    if (!others[i]) return;
    const u = ufoOf(others[i], W * 0.6);
    u.style.cssText += `;position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%)`;
    u.firstChild.style.animationDelay = `${-i * 0.9}s`;
    box.append(u);
  });
  return box;
}

function renderList() {
  refreshBadge();
  if (!S.view || S.view.name !== "list" || !S.listEl) return;
  const el = S.listEl;
  const T = talkPrefs();
  const keepScroll = el.querySelector(".talk-scroll");
  const prevTop = keepScroll && el.dataset.sig === T.mode + T.fil ? keepScroll.scrollTop : null;
  el.dataset.sig = T.mode + T.fil;
  el.replaceChildren();

  const stamp = (c) => (c.last ? c.last.created_at : c.created_at);
  const all = S.convs;
  // 未読がいちばん上(近く)、そのあとは新しい順
  const items = all.filter((c) => T.fil === "all" || c.kind === T.fil)
    .sort((a, b) => ((b.unread ? 1 : 0) - (a.unread ? 1 : 0)) || (stamp(a) < stamp(b) ? 1 : -1));
  const unreadOf = (k) => all.filter((c) => k === "all" || c.kind === k).reduce((n, c) => n + c.unread, 0);
  const open = (c) => { location.hash = "#/chat/" + c.id; };

  const fil = h("div", { class: "talk-fil", role: "group", "aria-label": "しぼりこみ" },
    [["all", "ぜんぶ"], ["dm", "ともだち"], ["group", "グループ"]].map(([k, label]) =>
      h("button", { type: "button", class: "talk-chip" + (T.fil === k ? " on" : ""), "aria-pressed": T.fil === k ? "true" : "false", onclick: () => { T.fil = k; renderList(); } },
        label + (unreadOf(k) ? " " + unreadOf(k) : ""))));
  const seg = h("div", { class: "talk-seg", role: "group", "aria-label": "見えかたをきりかえる" },
    [["float", "イラスト"], ["list", "リスト"]].map(([k, label]) =>
      h("button", { type: "button", class: T.mode === k ? "on" : "", "aria-pressed": T.mode === k ? "true" : "false", onclick: () => {
        T.mode = k;
        try { localStorage.setItem("talkView", JSON.stringify({ mode: k })); } catch (_) { /* 覚えられなくても動く */ }
        renderList();
      } }, label)));
  const sky = h("div", { class: "talk-sky", style: `background-image:url(${ART("sky", "jpg")})` });
  el.append(fil, sky);

  const emptyMsg = all.length
    ? "ここには、まだなにもないよ"
    : "まだおはなしはありません。右上の＋から、話したい人をえらんでね";

  if (T.mode === "list") {
    const list = h("div", { class: "talk-scroll talk-list" });
    items.forEach((c) => {
      list.append(h("button", { class: "talk-row" + (c.unread ? " new" : ""), type: "button", onclick: () => open(c) },
        h("div", { class: "talk-row-ic" }, talkIcon(c, c.kind === "group" ? 40 : 54)),
        h("div", { class: "row-main" },
          h("div", { class: "row-name" }, convName(c)),
          h("div", { class: "row-sub" }, previewOf(c.last))),
        h("div", { class: "row-side" },
          h("span", { class: "row-time" }, c.last ? listTime(c.last.created_at) : ""),
          starBadge(c.unread))));
    });
    if (!items.length) list.append(h("div", { class: "talk-hint mid" }, emptyMsg));
    sky.append(list, seg);
    if (prevTop != null) list.scrollTop = prevTop;
    return;
  }

  // イラスト: いちばん手前(下)が、いちばん最近の人。上にスクロールすると遠くの人
  const vh = Math.max(360, sky.clientHeight || 520);
  const pos = [];
  let up = vh * 0.46;
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  items.forEach((c, i) => {
    const k = Math.max(0.42, 1 - i * 0.1);
    if (i) up += 64 * k + 38;
    pos.push([i ? 50 + (i % 2 ? -1 : 1) * (21 + rnd() * 7) : 50, up, k]);
  });
  const H = Math.max(vh, up + 150);
  const inner = h("div", { class: "talk-float-in", style: `height:${H}px` });
  items.forEach((c, i) => {
    const [x, u, k] = pos[i];
    const W = 112 * k;
    const bw = Math.max(112, 170 * k);
    inner.append(h("button", {
      type: "button", class: "talk-fb" + (i < 5 ? " near" : "") + (c.unread ? " new" : ""),
      style: `left:${x}%;top:${H - u - 70 * k}px;margin-left:${-bw / 2}px;width:${bw}px;z-index:${100 - i};animation-delay:${-i * 0.8}s`,
      "aria-label": convName(c) + (c.unread ? ` あたらしいおはなし${c.unread}件` : ""),
      onclick: () => open(c),
    },
      sayNode(c, k),
      h("div", { class: "talk-fb-ic", style: c.kind === "group" ? "" : `margin-top:${W * 0.2}px` }, talkIcon(c, W), starBadge(c.unread)),
      h("div", { class: "talk-fb-n", style: `font-size:${Math.max(11, 12.5 * k)}px` },
        convName(c) + (c.kind === "group" ? `(${c.members.length}人)` : "")),
      h("div", { class: "talk-fb-t", style: `font-size:${Math.max(10, 10.5 * k)}px` }, c.last ? listTime(c.last.created_at) : "")));
  });
  if (!items.length) inner.append(h("div", { class: "talk-hint mid" }, emptyMsg));
  else if (items.length > 3) inner.append(h("div", { class: "talk-hint", style: `top:${H - 76}px` }, "上にスクロールすると、遠くのみんなに会えるよ"));
  const scroller = h("div", { class: "talk-scroll talk-float" }, inner);
  sky.append(scroller, seg);
  scroller.scrollTop = prevTop != null ? prevTop : scroller.scrollHeight;
}

/* ---------- 新しいトーク ---------- */

function showNew() {
  S.view = { name: "new" };
  const list = h("div", { class: "list" });
  const input = h("input", { type: "search", placeholder: "名前やメールアドレスでさがす", "aria-label": "さがす", autocomplete: "off" });

  const draw = () => {
    const q = input.value.trim().toLowerCase();
    const people = S.people.filter((p) => p.id !== S.me.id && (!q || (p.name || "").toLowerCase().includes(q) || (p.email || "").toLowerCase().includes(q)));
    list.replaceChildren();
    if (!people.length) {
      list.append(h("div", { class: "empty" }, q ? "見つかりませんでした" : "まだ他の人が登録していません", h("br"), "登録してもらってから、もう一度ひらいてください"));
      return;
    }
    const card = h("div", { class: "card" });
    people.forEach((p) => {
      card.append(h("button", { class: "row", type: "button", onclick: () => startDm(p.id) },
        avatar(p, 48),
        h("div", { class: "row-main" },
          h("div", { class: "row-name" }, p.name || "(名前なし)"),
          h("div", { class: "row-sub" }, p.email))));
    });
    list.append(card);
  };
  input.addEventListener("input", draw);

  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" },
      iconBtn("もどる", ICON.back, () => { location.hash = "#/talks"; }),
      h("h2", {}, "だれと話す?")),
    h("div", { class: "search" }, input),
    list));
  draw();
}

async function startDm(otherId) {
  const { data, error } = await supabase.rpc("start_dm", { other: otherId });
  if (error) return toast("トークを始められませんでした: " + error.message);
  try { await loadConvs(); } catch (_) { /* 開いたときに読み直す */ }
  location.hash = "#/chat/" + data;
}

/* ---------- トーク画面 ---------- */

async function showChat(cid) {
  const nav = S.nav;
  let conv = S.convs.find((c) => c.id === cid);
  if (!conv) {
    try { await loadConvs(); } catch (_) { /* 下で判断する */ }
    conv = S.convs.find((c) => c.id === cid);
    if (!conv) { location.hash = "#/talks"; return; }
  }
  if (nav !== S.nav) return;

  S.view = { name: "chat", cid };
  const partner = partnerOf(conv);
  const a = safeColor(partner.color_a, "#ffd6ea");
  const b = safeColor(partner.color_b, "#ffe0bd");

  const scroll = h("div", { class: "chat-scroll" });
  const chat = { cid, scroll, seen: new Set(), lastDay: "", stick: true, loaded: false, pending: [], byId: new Map(), rx: new Map(), open: null, reply: null, readAt: "", others: Math.max(1, conv.members.length - 1), kind: "message" };
  S.chat = chat;
  scroll.addEventListener("scroll", () => {
    chat.stick = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 140;
  });

  const input = h("input", {
    class: "text-in", type: "text", placeholder: "メッセージ", "aria-label": "メッセージ", autocomplete: "off", enterKeyHint: "send",
  });
  const sendBtn = h("button", { class: "send-btn", type: "submit", "aria-label": "送る" }, svg(ICON.send));
  const fileIn = h("input", { type: "file", accept: "image/*", hidden: true });
  const imgBtn = iconBtn("画像をえらぶ", ICON.image, () => fileIn.click());

  fileIn.addEventListener("change", async () => {
    const file = fileIn.files && fileIn.files[0];
    fileIn.value = "";
    if (!file) return;
    imgBtn.disabled = true;
    try {
      await sendImage(conv, file);
    } catch (err) {
      toast("画像を送れませんでした: " + (err.message || err));
    } finally {
      imgBtn.disabled = false;
    }
  });

  // リラのスタンプ: えらぶ → 「これをおくる？」でたしかめてから送る
  let picked = "";
  const pendImg = h("img", { alt: "えらんだスタンプ" });
  const pend = h("div", { class: "stamp-pend", hidden: true }, pendImg, h("span", {}, "これをおくる？"),
    h("button", { class: "secondary small", type: "button", onclick: () => { pend.hidden = true; } }, "やめる"),
    h("button", { class: "primary small", type: "button", onclick: async () => {
      pend.hidden = true; tray.hidden = true;
      const { data, error } = await supabase.from("messages").insert({ conversation_id: conv.id, sender_id: S.me.id, kind: "stamp", body: picked }).select().single();
      if (error) return toast("送れませんでした: " + jpError(error));
      addPoint("send", data.id); addPoint("talk", conv.id);
      onNewMessage(data);
    } }, "おくる"));
  const tray = h("div", { class: "stamp-tray", hidden: true }, Array.from({ length: 16 }, (_, i) => {
    const key = "sp" + pad(i + 1);
    return h("button", { type: "button", "aria-label": "スタンプ" + (i + 1), onclick: () => { picked = key; pendImg.src = ART(key); pend.hidden = false; } }, h("img", { src: ART(key), alt: "", loading: "lazy" }));
  }));

  const replyBar = h("div", { class: "reply-bar", hidden: true });
  chat.setReply = (m) => {
    chat.reply = m;
    replyBar.hidden = !m;
    if (m) {
      replyBar.replaceChildren(h("span", {}, personById(m.sender_id).name + " に返信：" + previewOf(m).slice(0, 30)),
        h("button", { type: "button", class: "secondary small", onclick: () => chat.setReply(null) }, "やめる"));
      input.focus();
    }
  };
  const form = h("form", {
    class: "composer",
    onsubmit: async (e) => {
      e.preventDefault();
      const body = input.value.trim();
      if (!body) return;
      input.value = "";
      const row = { conversation_id: conv.id, sender_id: S.me.id, kind: "text", body };
      if (chat.reply) row.reply_to = chat.reply.id;
      chat.setReply(null);
      const { data, error } = await supabase
        .from("messages")
        .insert(row)
        .select()
        .single();
      if (!error && data) { addPoint("send", data.id); addPoint("talk", conv.id); }
      if (error) {
        input.value = body;
        return toast("送れませんでした: " + error.message);
      }
      onNewMessage(data);
      input.focus();
    },
  }, imgBtn, fileIn,
  h("button", { class: "icon-btn", type: "button", "aria-label": "リラのスタンプ", onclick: () => { tray.hidden = !tray.hidden; pend.hidden = true; } }, h("img", { src: ART("sp01"), alt: "", style: "width:30px" })),
  iconBtn("今日のイメージを作る", ICON.sparkle, () => { location.hash = "#/aura/" + conv.id; }),
  iconBtn("スタンプを作る", ICON.stamp, () => { location.hash = "#/stamp/" + conv.id; }),
  input, sendBtn);

  setScreen(h("div", {
    class: "screen",
    style: `background:radial-gradient(110% 55% at 10% 0%,${a}66 0%,${a}00 62%),radial-gradient(90% 50% at 100% 40%,${b}66 0%,${b}00 62%),radial-gradient(120% 60% at 30% 100%,#e7cfff 0%,rgba(231,207,255,0) 65%),#fff6f8`,
  },
  h("div", { class: "topbar" },
    iconBtn("もどる", ICON.back, () => { location.hash = "#/talks"; }),
    conv.kind === "group" ? avatar({ name: convName(conv) }, 42) : h("div", { class: "top-ufo" }, ufoOf(partner, 46)),
    h("h2", {}, convName(conv)),
    h("button", { class: "art-btn", type: "button", onclick: () => openTalkArt(chat, conv) }, "✦ アート")),
  scroll,
  replyBar, pend, tray,
  form));

  const { data, error } = await supabase
    .from("messages").select("*").eq("conversation_id", cid).order("created_at", { ascending: false }).limit(100);
  if (nav !== S.nav) return;
  if (error) {
    scroll.append(h("div", { class: "empty" }, "メッセージを読み込めませんでした"));
    return;
  }
  (data || []).reverse().forEach((m) => { S.counted.add(m.id); renderMessage(m); });
  chat.loaded = true;
  chat.pending.sort((x, y) => (x.created_at < y.created_at ? -1 : 1)).forEach(renderMessage);
  chat.pending = [];
  if (!chat.seen.size) scroll.append(h("div", { class: "empty", id: "empty-chat" }, "最初のひとことを送ってみましょう"));
  scrollBottom();
  loadReactions(chat);
  loadReadState(chat);
  // 開いているあいだ、既読とリアクションをときどき見なおす
  const timer = setInterval(() => {
    if (S.chat !== chat) return clearInterval(timer);
    if (document.visibilityState === "visible") { loadReadState(chat); loadReactions(chat); }
  }, 15000);
  markRead(S.convs.find((c) => c.id === cid) || conv);
}

function scrollBottom() {
  if (S.chat) S.chat.scroll.scrollTop = S.chat.scroll.scrollHeight;
}

// 開いているトークに新着を足す(履歴を読み込み中なら、読み終わるまで待たせる)
function appendMessage(m) {
  const chat = S.chat;
  if (!chat || m.conversation_id !== chat.cid) return;
  if (!chat.loaded) {
    chat.pending.push(m);
    return;
  }
  renderMessage(m);
}

function renderMessage(m) {
  const chat = S.chat;
  if (!chat || m.conversation_id !== chat.cid || chat.seen.has(m.id)) return;
  chat.seen.add(m.id);
  const empty = chat.scroll.querySelector("#empty-chat");
  if (empty) empty.remove();

  const day = new Date(m.created_at).toDateString();
  if (day !== chat.lastDay) {
    chat.lastDay = day;
    chat.scroll.append(h("div", { class: "day" }, dayLabel(m.created_at)));
  }

  const mine = m.sender_id === S.me.id;
  const time = h("span", { class: "time" }, hhmm(m.created_at));
  let content;
  if (m.kind === "image" && m.file_path) {
    const isAura = m.body === "aura";
    const isStamp = m.body === "stamp";
    const img = h("img", { class: "pic", alt: isAura ? "今日のイメージ" : isStamp ? "スタンプ" : "送られた画像" });
    img.addEventListener("load", () => { if (chat.stick) scrollBottom(); });
    signedUrl(m.file_path).then((u) => { if (u) img.src = u; });
    content = h("div", { class: "pic-wrap" + (isAura ? " aura" : isStamp ? " stamp" : "") }, img);
  } else if (m.kind === "stamp" && /^sp(0[1-9]|1[0-6])$/.test(m.body || "")) {
    content = h("div", { class: "pic-wrap stamp" }, h("img", { class: "pic lila-stamp", src: ART(m.body), alt: "スタンプ" }));
  } else {
    content = h("div", { class: "bubble" }, m.body || previewOf(m));
  }
  chat.byId.set(m.id, m);
  const quoted = m.reply_to ? chat.byId.get(m.reply_to) : null;
  const quote = quoted ? h("div", { class: "quote" }, personById(quoted.sender_id).name + "：" + previewOf(quoted).slice(0, 40)) : null;
  const tap = h("button", { class: "msg-tap", type: "button", "aria-label": "リアクションや返信", onclick: () => { chat.open = chat.open === m.id ? null : m.id; drawReactions(chat); } }, content);
  const read = mine ? h("span", { class: "read", "data-at": m.created_at }) : null;
  const side = h("div", { class: "msg-side" }, read, time);
  const col = h("div", { class: "msg-col" }, !mine && chat.others > 1 ? h("div", { class: "msg-name" }, personById(m.sender_id).name) : null, quote, tap, h("div", { class: "rx", "data-id": m.id }));
  chat.scroll.append(h("div", { class: "msg " + (mine ? "mine" : "theirs") }, mine ? [side, col] : [col, side]));
  drawReadMarks(chat);
  if (chat.stick || mine) scrollBottom();
}

/* ---------- おはなしのアート(テスト版) ---------- */
// そのおはなしで使われた色・きもちマーク・スタンプ・ことばの数から、模様の絵を描く。
// 計算はこのスマホの中だけ。おはなしの中身は、どこにも送らない。
function openTalkArt(chat, conv) {
  const msgs = [...chat.byId.values()];
  const texts = msgs.filter((m) => m.kind === "text");
  const chars = texts.reduce((n, m) => n + (m.body || "").length, 0);
  const stamps = msgs.filter((m) => m.kind === "stamp" && /^sp(0[1-9]|1[0-6])$/.test(m.body || "")).map((m) => m.body);
  const voices = msgs.filter((m) => m.kind === "voice").length;
  const pics = msgs.filter((m) => m.kind === "image").length;
  const marks = [...chat.rx.values()].flat().map((r) => r.mark);
  const people = conv.members.slice(0, 6);
  const cols = [];
  people.forEach((p) => {
    const t = todayOf(p);
    if (t && t.color) cols.push(COLORS[t.color - 1]);
    cols.push(...colorsOf(p));
  });
  const share = people.map((p) => msgs.filter((m) => m.sender_id === p.id).length);
  const cv = h("canvas", { class: "art-canvas", width: 720, height: 900, role: "img", "aria-label": "おはなしからできた絵" });
  const cx = cv.getContext("2d");
  let seed = 0;
  for (const ch of conv.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  let style = 0;
  const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const uniq = (a) => [...new Set(a)];
  const ready = Promise.all([
    Promise.all(uniq(marks).slice(0, 8).map((mk) => load(markArt(mk)))),
    Promise.all(uniq(stamps).slice(0, 5).map((k) => load(ART(k)))),
  ]);
  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

  const paint = async () => {
    const [markImgs, stampImgs] = await ready;
    let x = seed || 1;
    const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
    const W = 720, H = 900;
    const pick = () => cols[Math.floor(rnd() * cols.length)] || "#c9a8ff";
    cx.globalCompositeOperation = "source-over";
    cx.globalAlpha = 1;
    // 下地: みんなの色がとけあう空
    const g = cx.createLinearGradient(0, 0, W * (0.3 + rnd() * 0.7), H);
    g.addColorStop(0, soften(pick(), 0.55)); g.addColorStop(0.5, soften(pick(), 0.7)); g.addColorStop(1, soften(pick(), 0.5));
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // にじむ色のかたまり(ことばが多いほど、ふえる)
    const blobs = 7 + Math.min(16, Math.floor(texts.length / 3));
    for (let i = 0; i < blobs; i++) {
      const bx = rnd() * W, by = rnd() * H, r = 90 + rnd() * 220, c = pick();
      const rg = cx.createRadialGradient(bx, by, 0, bx, by, r);
      rg.addColorStop(0, rgba(c, 0.5)); rg.addColorStop(1, rgba(c, 0));
      cx.fillStyle = rg; cx.beginPath(); cx.arc(bx, by, r, 0, 7); cx.fill();
    }
    if (style === 1) {
      // わっか: 話した人ごとに、ひかりの輪
      people.forEach((p, i) => {
        const c = colorsOf(p)[0], n = 3 + Math.min(9, Math.floor((share[i] || 0) / 2));
        const ox = W * (0.25 + rnd() * 0.5), oy = H * (0.25 + rnd() * 0.5);
        for (let k = 0; k < n; k++) { cx.strokeStyle = rgba(c, 0.5 - k * 0.04); cx.lineWidth = 2 + rnd() * 5; cx.beginPath(); cx.arc(ox, oy, 40 + k * (26 + rnd() * 10), 0, 7); cx.stroke(); }
      });
    } else {
      // ながれ: 話した人ごとに、色のリボン(たくさん話した人ほど太い)
      people.forEach((p, i) => {
        const c = colorsOf(p)[i % 3], lines = 2 + Math.min(5, Math.floor((share[i] || 0) / 4));
        for (let k = 0; k < lines; k++) {
          const y0 = rnd() * H, y1 = rnd() * H;
          cx.strokeStyle = rgba(c, 0.32 + rnd() * 0.25); cx.lineWidth = 6 + Math.min(40, (share[i] || 0) * 1.5) * rnd(); cx.lineCap = "round";
          cx.beginPath(); cx.moveTo(-40, y0); cx.bezierCurveTo(W * 0.3, y0 + (rnd() - 0.5) * 500, W * 0.7, y1 + (rnd() - 0.5) * 500, W + 40, y1); cx.stroke();
        }
      });
    }
    // 白いもや
    const veil = cx.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.45, H * 0.7);
    veil.addColorStop(0, "rgba(255,255,255,0.35)"); veil.addColorStop(1, "rgba(255,255,255,0)");
    cx.fillStyle = veil; cx.fillRect(0, 0, W, H);
    // キラキラ(文字が多いほど、こえや写真があるほど、ふえる)
    const stars = Math.min(220, 30 + Math.floor(chars / 6) + voices * 8 + pics * 5);
    for (let i = 0; i < stars; i++) {
      const sx = rnd() * W, sy = rnd() * H, r = 1.5 + rnd() * rnd() * 13;
      cx.fillStyle = rnd() < 0.3 ? "rgba(255,236,170,0.95)" : "rgba(255,255,255,0.95)";
      cx.beginPath();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? r * 0.22 : r; cx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
      cx.closePath(); cx.fill();
      if (r > 8) { const hg = cx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.4); hg.addColorStop(0, "rgba(255,255,255,0.4)"); hg.addColorStop(1, "rgba(255,255,255,0)"); cx.fillStyle = hg; cx.beginPath(); cx.arc(sx, sy, r * 2.4, 0, 7); cx.fill(); }
    }
    // きもちマークとスタンプが、ふわっと浮かぶ
    const float = (im, size, alpha) => {
      if (!im) return;
      const w = size, hh = size * im.naturalHeight / im.naturalWidth;
      cx.save(); cx.globalAlpha = alpha; cx.translate(60 + rnd() * (W - 120), 60 + rnd() * (H - 120)); cx.rotate((rnd() - 0.5) * 0.6);
      cx.drawImage(im, -w / 2, -hh / 2, w, hh); cx.restore();
    };
    marks.slice(0, 14).forEach((mk) => float(markImgs[uniq(marks).indexOf(mk)], 44 + rnd() * 40, 0.9));
    stamps.slice(0, 6).forEach((k) => float(stampImgs[uniq(stamps).indexOf(k)], 110 + rnd() * 50, 0.92));
  };

  const note = h("p", { class: "art-note" }, `ことば${texts.length}こ・スタンプ${stamps.length}こ・きもち${marks.length}こ` + (voices ? `・こえ${voices}こ` : "") + (pics ? `・しゃしん${pics}まい` : "") + " から、できた絵（テスト版）");
  const again = h("button", { type: "button", onclick: () => { seed = Math.floor(Math.random() * 2147483646) + 1; paint(); } }, "もういちど");
  const kind = h("button", { type: "button", onclick: () => { style = 1 - style; kind.textContent = style ? "ながれにする" : "わっかにする"; paint(); } }, "わっかにする");
  const send = h("button", { type: "button" }, "おはなしにおくる");
  send.addEventListener("click", async () => {
    send.disabled = true;
    try {
      const blob = await canvasBlob(cv, "image/jpeg", 0.9);
      const path = `${conv.id}/${newId()}.jpg`;
      const up = await supabase.storage.from("chat").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const { data, error } = await supabase.from("messages").insert({ conversation_id: conv.id, sender_id: S.me.id, kind: "image", file_path: path, body: "aura" }).select().single();
      if (error) throw error;
      onNewMessage(data);
      box.remove();
    } catch (err) {
      toast("送れませんでした: " + jpError(err));
      send.disabled = false;
    }
  });
  const box = h("div", { class: "viewer art-view", role: "dialog", "aria-label": "おはなしのアート" },
    cv, note,
    h("div", { class: "vbar" }, again, kind),
    h("div", { class: "vbar" }, send, h("button", { type: "button", onclick: () => box.remove() }, "とじる")));
  document.body.append(box);
  paint();
}

/* ---------- リアクション・既読 ---------- */

const REACTS = [4, 2, 1, 11, 12, 16, 9, 10]; // きもちマークの番号
async function loadReactions(chat) {
  const ids = [...chat.byId.keys()];
  if (!ids.length) return;
  const { data, error } = await supabase.from("reactions").select("target_id, user_id, mark").eq("target_type", chat.kind).in("target_id", ids.slice(-200));
  if (error || S.chat !== chat) return;
  chat.rx = new Map();
  (data || []).forEach((r) => { if (!chat.rx.has(r.target_id)) chat.rx.set(r.target_id, []); chat.rx.get(r.target_id).push(r); });
  drawReactions(chat);
}
async function toggleReaction(chat, id, mark) {
  const list = chat.rx.get(id) || [];
  const mine = list.find((r) => r.user_id === S.me.id && r.mark === mark);
  const q = mine
    ? supabase.from("reactions").delete().eq("target_type", chat.kind).eq("target_id", id).eq("user_id", S.me.id).eq("mark", mark)
    : supabase.from("reactions").insert({ target_type: chat.kind, target_id: id, user_id: S.me.id, mark });
  const { error } = await q;
  if (error) return toast("できませんでした: " + jpError(error));
  if (!mine) addPoint("react", id + ":" + mark);
  chat.rx.set(id, mine ? list.filter((r) => r !== mine) : [...list, { target_id: id, user_id: S.me.id, mark }]);
  chat.open = null;
  drawReactions(chat);
}
function drawReactions(chat) {
  chat.scroll.querySelectorAll(".rx").forEach((box) => {
    const id = box.dataset.id;
    const list = chat.rx.get(id) || [];
    const marks = [...new Set(list.map((r) => r.mark))];
    const kids = marks.map((mk) => {
      const who = list.filter((r) => r.mark === mk);
      return h("button", { type: "button", class: "rx-chip" + (who.some((r) => r.user_id === S.me.id) ? " mine" : ""), "aria-label": `リアクション ${who.length}`, onclick: () => toggleReaction(chat, id, mk) },
        h("img", { src: markArt(mk), alt: "" }), String(who.length));
    });
    if (chat.open === id) {
      kids.push(h("div", { class: "rx-pick" },
        REACTS.map((mk) => h("button", { type: "button", "aria-label": "リアクションをつける", onclick: () => toggleReaction(chat, id, mk) }, h("img", { src: markArt(mk), alt: "" }))),
        chat.setReply ? h("button", { type: "button", class: "rx-reply", onclick: () => { chat.open = null; drawReactions(chat); chat.setReply(chat.byId.get(id)); } }, "返信") : null,
        chat.kind === "message" && (chat.byId.get(id) || {}).kind === "image" && chat.byId.get(id).file_path
          ? h("button", { type: "button", class: "rx-reply", onclick: () => openViewer(chat.byId.get(id).file_path) }, "大きく見る") : null));
    }
    box.replaceChildren(...kids);
  });
}
async function loadReadState(chat) {
  if (chat.kind !== "message") return;
  const { data, error } = await supabase.from("conversation_members").select("user_id, last_read_at").eq("conversation_id", chat.cid);
  if (error || S.chat !== chat) return;
  chat.reads = (data || []).filter((r) => r.user_id !== S.me.id && r.last_read_at).map((r) => r.last_read_at);
  drawReadMarks(chat);
}
function drawReadMarks(chat) {
  const reads = chat.reads || [];
  chat.scroll.querySelectorAll(".read").forEach((el) => {
    const n = reads.filter((at) => at >= el.dataset.at).length;
    el.textContent = n ? (chat.others > 1 ? `既読${n}` : "既読") : "";
  });
}

/* ---------- 画像 ---------- */

const urlCache = new Map();
async function signedUrl(path, opts, bucket = "chat") {
  const key = bucket + ":" + path + (opts ? "|dl" : "");
  const hit = urlCache.get(key);
  if (hit && hit.exp > Date.now()) return hit.url;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 3600, opts);
  if (error || !data) return null;
  urlCache.set(key, { url: data.signedUrl, exp: Date.now() + 3000 * 1000 });
  return data.signedUrl;
}

async function downscale(file, max = 1600, quality = 0.85) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("この画像は読み込めませんでした"));
      i.src = url;
    });
    const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * r));
    const hh = Math.max(1, Math.round(img.naturalHeight * r));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = hh;
    canvas.getContext("2d").drawImage(img, 0, 0, w, hh);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) throw new Error("画像を小さくできませんでした");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function sendImage(conv, file) {
  const blob = await downscale(file);
  const path = `${conv.id}/${newId()}.jpg`;
  const up = await supabase.storage.from("chat").upload(path, blob, { contentType: "image/jpeg" });
  if (up.error) throw up.error;
  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: conv.id, sender_id: S.me.id, kind: "image", file_path: path })
    .select()
    .single();
  if (error) throw error;
  onNewMessage(data);
}

async function openViewer(path, bucket = "chat") {
  const url = await signedUrl(path, undefined, bucket);
  if (!url) return toast("画像を開けませんでした");
  const close = () => viewer.remove();
  const save = h("button", { type: "button" }, "保存する");
  save.addEventListener("click", async () => {
    const dl = await signedUrl(path, { download: "image.jpg" }, bucket);
    if (!dl) return toast("保存できませんでした");
    const a = h("a", { href: dl, download: "image.jpg" });
    document.body.append(a);
    a.click();
    a.remove();
  });
  const viewer = h("div", { class: "viewer", role: "dialog", "aria-label": "画像" },
    h("img", { src: url, alt: "送られた画像" }),
    h("div", { class: "vbar" }, save, h("button", { type: "button", onclick: close }, "とじる")));
  viewer.addEventListener("click", (e) => { if (e.target === viewer) close(); });
  document.body.append(viewer);
}

// アイコンの縁の色を、今日の色に変える
async function applyRingColors(colors) {
  const a = colors[0];
  const b = colors.find((c) => c !== a) || a;
  const c = colors.find((x) => x !== a && x !== b) || a;
  let { error } = await supabase.from("profiles").update({ color_a: a, color_b: b, colors: [a, b, c] }).eq("id", S.me.id);
  if (error && /column/i.test(error.message || "")) ({ error } = await supabase.from("profiles").update({ color_a: a, color_b: b }).eq("id", S.me.id));
  if (error) return toast("縁の色は変えられませんでした");
  const apply = (p) => { if (p && p.id === S.me.id) { p.color_a = a; p.color_b = b; p.colors = [a, b, c]; } };
  apply(S.me);
  S.people.forEach(apply);
  S.convs.forEach((c) => c.members.forEach(apply));
}

/* ---------- 設定 ---------- */

function showSettings() {
  S.view = { name: "settings" };
  const nameIn = h("input", { type: "text", value: S.me.name || "", maxLength: 20, "aria-label": "表示する名前", autocomplete: "nickname" });
  const saveBtn = h("button", { class: "secondary", type: "button" }, "名前を保存");
  saveBtn.addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return toast("名前を入れてください");
    saveBtn.disabled = true;
    const { error } = await supabase.from("profiles").update({ name }).eq("id", S.me.id);
    saveBtn.disabled = false;
    if (error) return toast("保存できませんでした: " + error.message);
    S.me.name = name;
    const p = S.people.find((x) => x.id === S.me.id);
    if (p) p.name = name;
    toast("保存しました");
  });

  const pushPanel = h("div", { class: "panel" }, h("h3", {}, "通知"));
  const supported = pushSupported();
  if (!pushConfigured) {
    pushPanel.append(h("p", {}, "通知の鍵がまだ設定されていません(SETUP.md の「4」「5」)。"));
  } else if (!supported) {
    pushPanel.append(h("p", {}, isIos() && !isStandalone()
      ? "iPhoneでは、共有ボタンから「ホーム画面に追加」して、ホーム画面のアイコンから開くと、通知が使えます。"
      : "この端末・ブラウザでは通知が使えません。"));
  } else if (Notification.permission === "granted") {
    pushPanel.append(h("p", {}, "通知はオンです。"));
  } else if (Notification.permission === "denied") {
    pushPanel.append(h("p", {}, "通知がブロックされています。端末の設定から、このアプリの通知を許可してください。"));
  } else {
    const b = h("button", { class: "secondary", type: "button" }, "通知をオンにする");
    b.addEventListener("click", async () => {
      try {
        await enablePush();
        toast("通知をオンにしました");
        showSettings();
      } catch (err) {
        toast(err.message || "通知をオンにできませんでした");
      }
    });
    pushPanel.append(h("p", {}, "新しいメッセージが届いたら、スマホにお知らせします。"), b);
  }

  const badgeOk = "setAppBadge" in navigator;
  const badgePanel = h("div", { class: "panel" }, h("h3", {}, "アイコンの数字"));
  if (!badgeOk) {
    badgePanel.append(h("p", {}, isIos() && !isStandalone()
      ? "いまは、ブラウザで開いています。ホーム画面に追加したアイコンから開くと、数字が使えます。"
      : "この端末・ブラウザでは、アイコンの数字が使えません。"));
  } else {
    const testBtn = h("button", { class: "secondary", type: "button" }, "アイコンに「3」を出してみる");
    testBtn.addEventListener("click", async () => {
      try {
        await navigator.setAppBadge(3);
        toast("「3」を出しました。ホーム画面に戻って、アイコンを見てください");
      } catch (err) {
        toast("出せませんでした: " + (err.message || err));
      }
    });
    const clearBtn = h("button", { class: "secondary", type: "button" }, "数字を消す");
    clearBtn.addEventListener("click", async () => {
      try { await navigator.clearAppBadge(); refreshBadge(); toast("消しました"); } catch (_) { /* 何もしない */ }
    });
    badgePanel.append(h("p", {}, "この画面では、アイコンの数字が使えます。テストしてみてください。"), testBtn, clearBtn);
  }

  const logout = h("button", { class: "secondary", type: "button" }, "ログアウト");
  logout.addEventListener("click", async () => {
    try {
      if (pushSupported()) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      }
    } catch (_) { /* 失敗してもログアウトは続ける */ }
    await supabase.auth.signOut();
    location.hash = "#/";
  });

  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" },
      iconBtn("もどる", ICON.back, () => { location.hash = "#/me"; }),
      h("h2", {}, "設定")),
    h("div", { class: "settings" },
      h("div", { class: "panel" },
        h("div", { class: "me-head" }, avatar(S.me, 64), h("div", { class: "em" }, S.me.email)),
        h("div", { class: "field" }, h("h3", {}, "表示する名前"), nameIn),
        saveBtn),
      pushPanel,
      badgePanel,
      h("div", { class: "panel" },
        h("h3", {}, "ホーム画面に追加"),
        h("p", {}, "iPhone: Safariの共有ボタン →「ホーム画面に追加」"),
        h("p", {}, "Android: Chromeのメニュー →「ホーム画面に追加」または「アプリをインストール」")),
      h("div", { class: "panel" }, logout, h("p", { style: "text-align:center;font-size:12px" }, "バージョン " + APP_VERSION)))));
}

/* ---------- 通知 ---------- */

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}
function isStandalone() {
  return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
}
function pushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function urlB64ToUint8Array(b64) {
  const pad4 = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad4).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function saveSubscription(sub) {
  const j = sub.toJSON();
  const { error } = await supabase.from("push_subscriptions").upsert(
    { user_id: S.me.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth },
    { onConflict: "endpoint" },
  );
  if (error) throw error;
}

async function enablePush() {
  if (!pushConfigured) throw new Error("通知の鍵がまだ設定されていません");
  if (!pushSupported()) {
    throw new Error(isIos() ? "iPhoneでは、ホーム画面に追加してから開いてください" : "この端末では通知が使えません");
  }
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("通知が許可されませんでした");
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(VAPID_PUBLIC_KEY) });
  }
  await saveSubscription(sub);
}

// すでに許可ずみなら、この端末の登録がサーバーにあるか確かめる
async function syncPush() {
  try {
    if (!pushConfigured || !pushSupported() || Notification.permission !== "granted") return;
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await saveSubscription(sub);
  } catch (_) { /* 次の起動でもう一度ためす */ }
}

function pushBanner() {
  if (!pushConfigured) return null;
  if (!pushSupported()) {
    if (isIos() && !isStandalone()) {
      return h("div", { class: "banner" }, "通知を使うには、共有ボタンから「ホーム画面に追加」して、そのアイコンから開いてください。");
    }
    return null;
  }
  if (Notification.permission !== "default") return null;
  const banner = h("div", { class: "banner" }, h("span", {}, "新着をお知らせします"));
  const b = h("button", { class: "mini", type: "button" }, "通知をオンにする");
  b.addEventListener("click", async () => {
    try {
      await enablePush();
      banner.remove();
      toast("通知をオンにしました");
    } catch (err) {
      toast(err.message || "通知をオンにできませんでした");
    }
  });
  banner.append(b);
  return banner;
}

/* ================================================================== */
/* ステップ2: ひろば・星・プロフィール・スタンプ                         */
/* ================================================================== */

/* ---------- 色 ---------- */

// すきな色(45色)。あわい・あざやか・ふかい × 15色
const SWATCH_HUES = [0, 15, 30, 45, 60, 90, 120, 150, 175, 195, 215, 240, 270, 300, 330];
const SWATCH_TONES = [["あわい", 80, 82], ["あざやか", 82, 65], ["ふかい", 76, 51]];
const SWATCHES = SWATCH_TONES.map(([name, s, l]) => ({ name, colors: SWATCH_HUES.map((hh) => hslToHex(hh, s, l)) }));

function colorsOf(p) {
  const list = (p && Array.isArray(p.colors) ? p.colors : []).filter((c) => /^#[0-9a-fA-F]{6}$/.test(c || ""));
  if (list.length >= 3) return list.slice(0, 3);
  const a = safeColor(p && p.color_a, "#c9a8ff");
  const b = safeColor(p && p.color_b, "#ff9ec7");
  const base = list.length ? list : [a, b];
  return [base[0], base[1] || b, base[2] || base[0]];
}

function hexToRgbArr(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// 色を白に寄せて、背景に使える淡さにする
function soften(hex, amt = 0.62) {
  const [r, g, b] = hexToRgbArr(hex);
  const m = (x) => Math.round(x + (255 - x) * amt);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
function softGradient(colors, amt) {
  return `linear-gradient(140deg,${colors.map((c) => soften(c, amt)).join(",")})`;
}

/* ---------- 写真の保存場所(ひろば・アイコン用) ---------- */

function mediaUrl(path) {
  return signedUrl(path, undefined, "media");
}

async function uploadMedia(blob, ext, contentType) {
  const path = `${S.me.id}/${newId()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, blob, { contentType });
  if (error) throw error;
  return path;
}

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("画像を作れませんでした"))), type, quality));
}

// データの置き場がまだない(まっちーのSQLがまだ)ときの見分け
function missingTable(err) {
  const m = (err && (err.message || "")) + " " + (err && err.code ? err.code : "");
  return /42P01|PGRST205|does not exist|Could not find the table|schema cache/i.test(m);
}
function notReadyPanel() {
  return h("div", { class: "panel" },
    h("h3", {}, "準備中です"),
    h("p", {}, "ひろばと星のデータの置き場が、まだ作られていません。管理している人が SETUP.md の「ステップ2」を済ませると使えるようになります。"));
}

/* ---------- 画面の共通部品 ---------- */

const TABS = [["talks", "おはなし", "#/talks"], ["galaxy", "銀河", "#/"], ["home", "つぶやき", "#/feed"], ["me", "じぶん", "#/me"]];

function tabbar(active) {
  const unread = S.convs.reduce((sum, c) => sum + c.unread, 0);
  return h("nav", { class: "tabbar", "aria-label": "メニュー" },
    TABS.map(([id, label, href]) => h("a", { class: "tab" + (id === active ? " on" : ""), href, "aria-current": id === active ? "page" : null },
      h("span", { class: "tab-dot", "aria-hidden": "true" }),
      label,
      id === "talks" && unread > 0 ? h("span", { class: "tab-badge" }, unread > 99 ? "99+" : unread) : null)));
}

function brandbar() {
  return h("div", { class: "brandbar" },
    h("a", { class: "brand", href: "#/", "aria-label": "リラ ひろばへ" },
      h("img", { class: "brand-icon", src: "../apple-touch-icon.png", alt: "" }),
      h("span", { class: "brand-word" }, "Lila")),
    h("button", { class: "me-btn", type: "button", "aria-label": "わたしのページ", onclick: () => { location.hash = "#/me"; } }, avatar(S.me, 40)));
}

function pageTitle(title, sub) {
  return h("div", { class: "page-title" }, h("h1", {}, title), sub ? h("p", {}, sub) : null);
}

function tabScreen(active, ...children) {
  return h("div", { class: "screen" }, brandbar(), h("div", { class: "page" }, ...children), tabbar(active));
}

function personById(id) {
  if (S.me && id === S.me.id) return S.me;
  return S.people.find((p) => p.id === id) || { id, name: "(名前なし)" };
}

const STAR_D = "M20,2 Q21.44,31.44 38,34 Q21.44,36.56 20,66 Q18.56,36.56 2,34 Q18.56,31.44 20,2 Z";
function starSvg(w, hgt, fill) {
  const s = document.createElementNS(SVG_NS, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 40 68", width: w, height: hgt, "aria-hidden": "true" })) s.setAttribute(k, v);
  const p = document.createElementNS(SVG_NS, "path");
  p.setAttribute("d", STAR_D);
  p.setAttribute("fill", fill);
  s.append(p);
  return s;
}

// ひろばの一番上の、横幅いっぱいのタイトル
function hero() {
  const wrap = h("section", { class: "hero", "aria-label": "高次元SNS リラ 声と色でつながる場所" });
  const t = document.createElement("template");
  const sp = (x, y, r, fill, o = 1) => {
    const a = r * 0.14;
    return `<path d="M${x},${y - r} Q${x + a},${y - a} ${x + r},${y} Q${x + a},${y + a} ${x},${y + r} Q${x - a},${y + a} ${x - r},${y} Q${x - a},${y - a} ${x},${y - r} Z" fill="${fill}" opacity="${o}"/>`;
  };
  t.innerHTML = `<svg class="hero-art" viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><linearGradient id="heroBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<g transform="rotate(-10 200 100)"><ellipse cx="200" cy="100" rx="176" ry="46" fill="none" stroke="#fff" stroke-width="1.6" opacity=".4"/><ellipse cx="200" cy="100" rx="196" ry="58" fill="none" stroke="#fff" stroke-width="1" opacity=".2"/></g>
<g transform="translate(358 26) scale(.82)"><polygon points="-10,6 10,6 26,70 -26,70" fill="url(#heroBeam)"/><path d="M-15,-2 A15,15 0 0 1 15,-2 Z" fill="#fff" opacity=".8"/><ellipse cx="0" cy="0" rx="34" ry="9.5" fill="#fff"/><ellipse cx="0" cy="3" rx="23" ry="4.5" fill="#e6dcfa"/><circle cx="-15" cy="2" r="1.9" fill="#fff3c4"/><circle cx="0" cy="4" r="1.9" fill="#fff3c4"/><circle cx="15" cy="2" r="1.9" fill="#fff3c4"/></g>
${[[40, 34, 9, 1], [78, 150, 6, 0.9], [24, 104, 5, 0.85], [120, 22, 5, 0.9], [262, 24, 6, 0.9], [372, 128, 7, 0.95], [300, 164, 5, 0.85], [196, 172, 4, 0.8], [58, 70, 3.5, 0.8]].map((s) => sp(s[0], s[1], s[2], "#fff", s[3])).join("")}
${[[338, 96, 6], [150, 160, 4.5], [96, 44, 4]].map((s) => sp(s[0], s[1], s[2], "#fff3c4")).join("")}
</svg>`;
  wrap.append(t.content.firstChild,
    h("div", { class: "hero-in", "aria-hidden": "true" },
      h("div", { class: "hero-l1" }, "高次元SNSリラ"),
      h("div", { class: "hero-name" }, "Lila", starSvg(20, 34, "#fff3c4")),
      h("div", { class: "hero-l2" }, "声と色でつながる場所")));
  return wrap;
}

/* ---------- データ(ひろば・星) ---------- */

const SOC = { clubs: [], members: [], progress: [], loaded: false, ready: true };

async function loadClubs() {
  const [c, m, p] = await Promise.all([
    supabase.from("clubs").select("*").order("created_at"),
    supabase.from("club_members").select("club_id, user_id, role"),
    supabase.from("club_progress").select("club_id, user_id, amount"),
  ]);
  const err = c.error || m.error || p.error;
  if (err) {
    if (missingTable(err)) { SOC.ready = false; return; }
    throw err;
  }
  SOC.ready = true;
  SOC.clubs = c.data || [];
  SOC.members = m.data || [];
  SOC.progress = p.data || [];
  SOC.loaded = true;
}

const clubMembers = (cid) => SOC.members.filter((x) => x.club_id === cid).map((x) => x.user_id);
const inClub = (cid) => SOC.members.some((x) => x.club_id === cid && x.user_id === S.me.id);
function clubContrib(cid) {
  const map = new Map();
  SOC.progress.filter((x) => x.club_id === cid).forEach((x) => map.set(x.user_id, (map.get(x.user_id) || 0) + x.amount));
  return map;
}
const clubDone = (cid) => [...clubContrib(cid).values()].reduce((a, b) => a + b, 0);

async function loadPosts(filter) {
  let q = supabase.from("posts").select("*").order("created_at", { ascending: false }).limit(60);
  if (filter && filter.club) q = q.eq("club_id", filter.club);
  if (filter && filter.author) q = q.eq("author_id", filter.author);
  const { data, error } = await q;
  if (error) {
    if (missingTable(error)) { SOC.ready = false; return []; }
    throw error;
  }
  const posts = data || [];
  if (posts.length) {
    const { data: lights } = await supabase.from("post_lights").select("post_id, user_id").in("post_id", posts.map((p) => p.id));
    posts.forEach((p) => { p.lights = (lights || []).filter((l) => l.post_id === p.id).map((l) => l.user_id); });
    const { data: rx } = await supabase.from("reactions").select("target_id, user_id, mark").eq("target_type", "post").in("target_id", posts.map((p) => p.id));
    posts.forEach((p) => { p.rx = (rx || []).filter((r) => r.target_id === p.id); });
  }
  return posts;
}

/* ---------- 投稿 ---------- */

async function createPost(fields) {
  const { error } = await supabase.from("posts").insert({ author_id: S.me.id, ...fields });
  if (!error) addPoint("post", newId());
  if (error) throw error;
}

function composer(club) {
  let tag = null;
  const input = h("textarea", { class: "post-in", rows: 2, maxLength: 2000, placeholder: "いまの気持ち、やってみたいこと", "aria-label": "つぶやき" });
  const tags = ["きもち", "やってみたい"].map((t) => h("button", {
    type: "button", class: "chip-btn", "aria-pressed": "false",
    onclick: () => {
      tag = tag === t ? null : t;
      tags.forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === tag)));
    },
  }, t));
  const fileIn = h("input", { type: "file", accept: "image/*", hidden: true });
  const target = club ? "club-" + club : "home";
  const sendBtn = h("button", { class: "primary small", type: "submit" }, "つぶやく");
  const photoBtn = h("button", { class: "secondary small", type: "button", onclick: () => fileIn.click() }, "写真");

  fileIn.addEventListener("change", async () => {
    const file = fileIn.files && fileIn.files[0];
    fileIn.value = "";
    if (!file) return;
    photoBtn.disabled = true;
    try {
      const blob = await downscale(file);
      const path = await uploadMedia(blob, "jpg", "image/jpeg");
      await createPost({ kind: "photo", file_path: path, body: input.value.trim(), tag, club_id: club || null });
      input.value = "";
      toast("写真を投稿しました");
      route();
    } catch (err) {
      toast("投稿できませんでした: " + jpError(err));
    } finally {
      photoBtn.disabled = false;
    }
  });

  // リラのスタンプ(えらぶ → たしかめる → つぶやく)
  let picked = "";
  const pendImg = h("img", { alt: "えらんだスタンプ" });
  const pend = h("div", { class: "stamp-pend in-card", hidden: true }, pendImg, h("span", {}, "これをおくる？"),
    h("button", { class: "secondary small", type: "button", onclick: () => { pend.hidden = true; } }, "やめる"),
    h("button", { class: "primary small", type: "button", onclick: async () => {
      pend.hidden = true; tray.hidden = true;
      try { await createPost({ kind: "sticker", body: picked, tag, club_id: club || null }); route(); }
      catch (err) { toast("投稿できませんでした: " + jpError(err)); }
    } }, "おくる"));
  const tray = h("div", { class: "stamp-tray in-card", hidden: true }, Array.from({ length: 16 }, (_, i) => {
    const k = "sp" + pad(i + 1);
    return h("button", { type: "button", "aria-label": "スタンプ" + (i + 1), onclick: () => { picked = k; pendImg.src = ART(k); pend.hidden = false; } }, h("img", { src: ART(k), alt: "", loading: "lazy" }));
  }));
  // こえ(30秒まで)
  let rec = null;
  const voiceBtn = h("button", { class: "secondary small", type: "button" }, "こえ");
  const postVoice = async (blob) => {
    voiceBtn.textContent = "こえ";
    if (!blob || blob.size < 800) return toast("うまく録れませんでした。もういちど、ためしてみてね");
    voiceBtn.disabled = true;
    try {
      const type = blob.type || "audio/mp4";
      const path = await uploadMedia(blob, /webm/.test(type) ? "webm" : /ogg/.test(type) ? "ogg" : "m4a", type);
      await createPost({ kind: "voice", file_path: path, body: input.value.trim(), tag, club_id: club || null });
      input.value = "";
      route();
    } catch (err) {
      toast("投稿できませんでした: " + jpError(err));
    } finally {
      voiceBtn.disabled = false;
    }
  };
  voiceBtn.addEventListener("click", async () => {
    if (rec) { const r = rec; rec = null; return postVoice(await r.stop()); }
    try {
      const r = await startRecording(30);
      rec = r;
      voiceBtn.textContent = "■ とめて、つぶやく";
      r.done.then((blob) => { if (rec === r) { rec = null; postVoice(blob); } });
    } catch (err) {
      toast(/denied|NotAllowed/i.test(String(err && (err.name || err.message))) ? "マイクが許可されていません。端末の設定で、マイクを許可してください" : (err.message || "録音できませんでした"));
    }
  });

  return h("form", {
    class: "panel composer-card",
    onsubmit: async (e) => {
      e.preventDefault();
      const body = input.value.trim();
      if (!body) { input.focus(); return; }
      sendBtn.disabled = true;
      try {
        await createPost({ kind: "text", body, tag, club_id: club || null });
        input.value = "";
        route();
      } catch (err) {
        toast("投稿できませんでした: " + jpError(err));
      } finally {
        sendBtn.disabled = false;
      }
    },
  },
  h("div", { class: "composer-top" }, avatar(S.me, 40), input),
  h("div", { class: "chips-row" }, h("span", { class: "chips-label" }, "しるし"), tags),
  h("div", { class: "make-row" },
    h("button", { class: "secondary small", type: "button", onclick: () => { location.hash = "#/aura/" + target; } }, "今日のイメージ"),
    h("button", { class: "secondary small", type: "button", onclick: () => { location.hash = "#/stamp/" + target; } }, "スタンプをつくる"),
    h("button", { class: "secondary small", type: "button", onclick: () => { tray.hidden = !tray.hidden; pend.hidden = true; } }, "リラのスタンプ"),
    voiceBtn,
    h("button", { class: "secondary small", type: "button", onclick: () => { location.hash = "#/draw/" + target; } }, "おえかき"),
    photoBtn,
    sendBtn),
  pend, tray,
  fileIn);
}

function postCard(p) {
  const who = personById(p.author_id);
  const club = p.club_id ? SOC.clubs.find((c) => c.id === p.club_id) : null;
  const glowColor = null;

  let media = null;
  const sticker = p.kind === "sticker" && /^sp(0[1-9]|1[0-6])$/.test(p.body || "");
  if (sticker) {
    media = h("img", { class: "post-img stamp", src: ART(p.body), alt: "スタンプ" });
  } else if (p.kind === "voice" && p.file_path) {
    const au = h("audio", { controls: true, preload: "none", class: "post-audio", "aria-label": "こえ" });
    mediaUrl(p.file_path).then((u) => { if (u) au.src = u; });
    media = au;
  } else if (p.file_path) {
    const img = h("img", { class: "post-img " + p.kind, alt: p.kind === "aura" ? "今日のイメージ" : p.kind === "stamp" ? "スタンプ" : p.kind === "draw" ? "おえかき" : "写真" });
    mediaUrl(p.file_path).then((u) => { if (u) img.src = u; });
    if (p.kind === "photo") img.addEventListener("click", () => openViewer(p.file_path, "media"));
    media = img;
  }

  const del = p.author_id === S.me.id
    ? h("button", { class: "mini-link", type: "button", onclick: async () => {
      if (!window.confirm("この投稿を消しますか？")) return;
      const { error } = await supabase.from("posts").delete().eq("id", p.id);
      if (error) return toast("消せませんでした: " + jpError(error));
      card.remove();
    } }, "消す")
    : null;

  const card = h("article", { class: "panel post", style: glowColor ? `box-shadow:0 8px 30px rgba(110,80,200,0.1),0 0 0 1.5px ${soften(glowColor, 0.3)},0 0 26px ${soften(glowColor, 0.2)}` : null },
    h("div", { class: "post-head" },
      h("a", { href: "#/u/" + who.id, class: "post-who", "aria-label": who.name + "のページ" }, avatar(who, 40)),
      h("div", { class: "post-meta" },
        h("a", { href: "#/u/" + who.id, class: "post-name" }, who.name || "(名前なし)"),
        h("span", { class: "post-time" }, listTime(p.created_at))),
      p.tag ? h("span", { class: "tag" }, p.tag) : null),
    club ? h("a", { class: "club-chip", href: "#/clubs/" + club.id }, club.name) : null,
    p.body && !sticker ? h("p", { class: "post-body" }, p.body) : null,
    media,
    postReactions(p, () => card.replaceWith(postCard(p))),
    h("div", { class: "post-foot" },
      h("span", { style: "flex:1" }),
      del));
  return card;
}

// つぶやきのリアクション(おはなしと同じ、きもちマーク)
function postReactions(p, redraw) {
  const list = p.rx || [];
  const toggle = async (mk) => {
    const mine = list.find((r) => r.user_id === S.me.id && r.mark === mk);
    const q = mine
      ? supabase.from("reactions").delete().eq("target_type", "post").eq("target_id", p.id).eq("user_id", S.me.id).eq("mark", mk)
      : supabase.from("reactions").insert({ target_type: "post", target_id: p.id, user_id: S.me.id, mark: mk });
    const { error } = await q;
    if (error) return toast("できませんでした: " + jpError(error));
    if (!mine) addPoint("react", p.id + ":" + mk);
    p.rx = mine ? list.filter((r) => r !== mine) : [...list, { target_id: p.id, user_id: S.me.id, mark: mk }];
    p.rxOpen = false;
    redraw();
  };
  const marks = [...new Set(list.map((r) => r.mark))];
  return h("div", { class: "rx post-rx" },
    marks.map((mk) => {
      const who = list.filter((r) => r.mark === mk);
      return h("button", { type: "button", class: "rx-chip" + (who.some((r) => r.user_id === S.me.id) ? " mine" : ""), "aria-label": `リアクション ${who.length}`, onclick: () => toggle(mk) }, h("img", { src: markArt(mk), alt: "" }), String(who.length));
    }),
    h("button", { type: "button", class: "rx-chip rx-add", "aria-label": "リアクションをつける", "aria-expanded": String(!!p.rxOpen), onclick: () => { p.rxOpen = !p.rxOpen; redraw(); } }, "＋"),
    p.rxOpen ? h("div", { class: "rx-pick" }, REACTS.map((mk) => h("button", { type: "button", "aria-label": "リアクション", onclick: () => toggle(mk) }, h("img", { src: markArt(mk), alt: "" })))) : null);
}

function feed(posts) {
  if (!posts.length) return h("div", { class: "empty" }, "まだ投稿がありません", h("br"), "最初のひとことを置いてみましょう");
  return h("div", { class: "feed" }, posts.map(postCard));
}

/* ---------- ひろば ---------- */

async function showHome() {
  S.view = { name: "home" };
  const nav = S.nav;
  const body = h("div", { class: "feed-wrap" }, h("div", { class: "empty" }, "読み込んでいます"));
  setScreen(tabScreen("home", pageTitle("つぶやき", "気持ちや、やってみたいことを、ぽつりと置く場所"), pushBanner(), composer(null), body));
  try {
    if (!SOC.loaded) await loadClubs();
    const posts = await loadPosts();
    if (nav !== S.nav) return;
    body.replaceChildren(SOC.ready ? feed(posts) : notReadyPanel());
  } catch (err) {
    if (nav === S.nav) body.replaceChildren(h("div", { class: "empty" }, "読み込めませんでした: " + jpError(err)));
  }
}

/* ---------- 星 ---------- */

function clubBar(c) {
  const contrib = clubContrib(c.id);
  const done = clubDone(c.id);
  return h("div", { class: "bar", role: "img", "aria-label": `${done}${c.unit} / ${c.target}${c.unit}` },
    [...contrib.entries()].map(([uid, n]) => h("i", { style: `width:${Math.min(100, (n / c.target) * 100)}%;background:${colorsOf(personById(uid))[0]}`, title: personById(uid).name + " " + n + c.unit })));
}

function memberFaces(ids, size = 30) {
  return h("div", { class: "members" }, ids.slice(0, 8).map((id) => avatar(personById(id), size)));
}

async function showClubs() {
  S.view = { name: "clubs" };
  const nav = S.nav;
  const body = h("div", { class: "feed" }, h("div", { class: "empty" }, "読み込んでいます"));
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/"; }), h("h2", {}, "星をさがす")),
    h("div", { class: "page" }, pageTitle("星をさがす", "同じ「すき」や目標であつまる場所"), body),
    tabbar("galaxy")));
  try {
    await loadClubs();
    if (nav !== S.nav) return;
    if (!SOC.ready) return body.replaceChildren(notReadyPanel());
    const name = h("input", { type: "text", maxLength: 40, placeholder: "星の名前（例：星をながめる会）", "aria-label": "星の名前" });
    const goal = h("input", { type: "text", maxLength: 80, placeholder: "いっしょの目標（例：星空を20回みる）", "aria-label": "いっしょの目標" });
    const target = h("input", { type: "number", min: 1, max: 1000, value: 20, "aria-label": "目標の数" });
    const unit = h("input", { type: "text", maxLength: 4, value: "回", "aria-label": "単位" });
    const make = h("button", { class: "primary small", type: "submit" }, "つくる");
    body.replaceChildren(
      ...SOC.clubs.map((c) => h("a", { class: "panel club-card", href: "#/clubs/" + c.id },
        h("div", { class: "club-name" }, c.name),
        c.description ? h("p", {}, c.description) : null,
        c.goal ? h("p", { class: "club-goal" }, "いっしょの目標　" + c.goal) : null,
        clubBar(c),
        h("div", { class: "club-foot" },
          memberFaces(clubMembers(c.id)),
          h("span", { class: "post-time" }, `${clubMembers(c.id).length}人　${clubDone(c.id)} / ${c.target}${c.unit}`),
          inClub(c.id) ? h("span", { class: "tag" }, "参加中") : null))),
      h("form", {
        class: "panel",
        onsubmit: async (e) => {
          e.preventDefault();
          if (!name.value.trim()) return name.focus();
          make.disabled = true;
          const { data, error } = await supabase.from("clubs").insert({
            name: name.value.trim(), goal: goal.value.trim() || "これから決める",
            target: Math.max(1, Math.min(1000, parseInt(target.value, 10) || 20)), unit: unit.value.trim() || "回",
            description: `${S.me.name}がつくった星`, created_by: S.me.id,
          }).select().single();
          make.disabled = false;
          if (error) return toast("つくれませんでした: " + jpError(error));
          addPoint("make", data.id, 3);
          SOC.loaded = false;
          location.hash = "#/clubs/" + data.id;
        },
      },
      h("h3", {}, "あたらしい星をつくる"),
      h("div", { class: "field" }, name),
      h("div", { class: "field" }, goal),
      h("div", { class: "field-row" }, h("label", {}, "目標の数", target), h("label", {}, "単位", unit)),
      make));
  } catch (err) {
    if (nav === S.nav) body.replaceChildren(h("div", { class: "empty" }, "読み込めませんでした: " + jpError(err)));
  }
}

async function showClub(cid) {
  S.view = { name: "club", cid };
  const nav = S.nav;
  const body = h("div", { class: "feed" }, h("div", { class: "empty" }, "読み込んでいます"));
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/"; }), h("h2", {}, "星")),
    h("div", { class: "page" }, body),
    tabbar("galaxy")));
  try {
    await loadClubs();
    if (nav !== S.nav) return;
    if (!SOC.ready) return body.replaceChildren(notReadyPanel());
    const c = SOC.clubs.find((x) => x.id === cid);
    if (!c) { location.hash = "#/clubs"; return; }
    const joined = inClub(c.id);
    const members = clubMembers(c.id);
    const posts = await loadPosts({ club: c.id });
    if (nav !== S.nav) return;

    const plus = h("button", { class: "primary small", type: "button" }, "＋1 すすめた");
    plus.addEventListener("click", async () => {
      if (clubDone(c.id) >= c.target) return toast("目標に届いています🎉");
      plus.disabled = true;
      const { error } = await supabase.from("club_progress").insert({ club_id: c.id, user_id: S.me.id, amount: 1 });
      if (!error) addPoint("stamp", c.id + ":" + todayKey());
      plus.disabled = false;
      if (error) return toast("記録できませんでした: " + jpError(error));
      SOC.loaded = false;
      route();
    });
    const joinBtn = h("button", { class: joined ? "secondary small" : "primary small", type: "button" }, joined ? "ぬける" : "参加する");
    joinBtn.addEventListener("click", async () => {
      joinBtn.disabled = true;
      const q = joined
        ? supabase.from("club_members").delete().eq("club_id", c.id).eq("user_id", S.me.id)
        : supabase.from("club_members").insert({ club_id: c.id, user_id: S.me.id });
      const { error } = await q;
      if (!error && !joined) addPoint("join", c.id);
      joinBtn.disabled = false;
      if (error) return toast("できませんでした: " + jpError(error));
      SOC.loaded = false;
      route();
    });

    const mix = members.length ? members.slice(0, 3).map((id) => colorsOf(personById(id))[0]) : colorsOf(S.me);
    body.replaceChildren(
      starScene(c, members),
      h("section", { class: "panel club-head", style: `background:${softGradient(mix.length >= 2 ? mix : [mix[0], mix[0]], 0.7)}` },
        h("img", { class: "club-star", src: starArt(c), alt: "" }),
        h("h1", { class: "club-title" }, c.name),
        h("div", { class: "club-grow" }, h("img", { src: growArt(1 + Math.floor(9 * Math.min(1, clubDone(c.id) / Math.max(1, c.target)))), alt: "" }), h("span", {}, `星のそだちぐあい Lv${1 + Math.floor(9 * Math.min(1, clubDone(c.id) / Math.max(1, c.target)))}`)),
        c.description ? h("p", {}, c.description) : null),
      h("section", { class: "panel" },
        h("h3", {}, "いっしょの目標"),
        h("p", { class: "club-goal-big" }, c.goal || "これから決める"),
        clubBar(c),
        h("div", { class: "club-foot" },
          h("span", { class: "post-time" }, `${clubDone(c.id)} / ${c.target}${c.unit}　色は、すすめた人の色`),
          h("span", { style: "flex:1" }),
          joined ? plus : null)),
      h("section", { class: "panel" },
        h("div", { class: "club-foot" }, memberFaces(members, 34), h("span", { class: "post-time" }, members.length + "人"), h("span", { style: "flex:1" }), joinBtn)),
      joined ? h("div", { class: "make-row" },
        h("a", { class: "primary small linkbtn", href: `#/clubs/${c.id}/talk` }, "星のおはなし"),
        h("a", { class: "secondary small linkbtn", href: `#/clubs/${c.id}/board` }, "けいじばん"),
        h("a", { class: "secondary small linkbtn", href: `#/clubs/${c.id}/tree` }, "みんなの木"),
        isClubAdmin(c.id) ? h("a", { class: "secondary small linkbtn", href: `#/clubs/${c.id}/look` }, "星のもようがえ") : null,
        isClubAdmin(c.id) ? h("a", { class: "secondary small linkbtn", href: `#/clubs/${c.id}/edit` }, "星のせってい") : null) : "",
      c.genre || c.about ? h("section", { class: "panel" },
        c.genre ? h("div", { class: "chips-row" }, h("span", { class: "tag" }, c.genre)) : null,
        c.about ? h("p", { class: "pre" }, c.about) : null) : "",
      joined ? composer(c.id) : "",
      h("h3", { class: "section-title" }, posts.length ? "この星の投稿" : "まだ投稿がありません"),
      ...posts.map(postCard));
  } catch (err) {
    if (nav === S.nav) body.replaceChildren(h("div", { class: "empty" }, "読み込めませんでした: " + jpError(err)));
  }
}

/* ---------- プロフィール ---------- */

const ICON_EMOJIS = ["🦄", "🪽", "🌸", "🐴", "🌈", "🌙", "🍀", "⭐", "🌿", "🐱", "☁️", "🔮", "🌻", "🐰", "🦋", "🐬", "🕊️", "🌷", "🍓", "🌼", "🎀", "🫧", "🐚", "🪷"];

async function showProfile(uid) {
  const mine = uid === S.me.id;
  S.view = { name: "profile", uid };
  const nav = S.nav;
  const p = personById(uid);
  const cols = colorsOf(p);
  const body = h("div", { class: "feed" });
  const td = todayOf(p);
  const lvBox = h("div", { class: "lv-box" });
  const drawLv = (pts) => {
    const lv = levelOf(pts);
    const next = lv >= 50 ? null : LVT[lv] - pts;
    const base = LVT[lv - 1];
    const span = lv >= 50 ? 1 : LVT[lv] - base;
    lvBox.replaceChildren(
      h("div", { class: "lv-line" }, h("b", {}, "Lv" + lv), h("span", { class: "lv-title" }, titleOf(lv))),
      h("div", { class: "lv-bar", role: "img", "aria-label": `あつめた星 ${pts}こ` }, h("i", { style: `width:${Math.round(Math.min(1, (pts - base) / span) * 100)}%` })),
      h("div", { class: "lv-sub" }, `あつめた星 ${pts}こ` + (next == null ? "" : `　つぎのレベルまで あと${next}こ`)));
  };
  drawLv(mine ? S.points : 0);
  if (!mine) loadPointsOf(uid).then((n) => { if (nav === S.nav) drawLv(n); });

  const head = h("section", { class: "panel profile-head", style: `background:${softGradient(cols, 0.55)}` },
    h("div", { class: "me-ufo", style: `background-image:url(${ART("sky", "jpg")})` }, ufoOf(p, 150)),
    h("h1", { class: "profile-name" }, p.name || "(名前なし)"),
    lvBox,
    td ? h("div", { class: "today-card" },
      h("div", { class: "today-label" }, "今日のきもち"),
      h("div", { class: "today-row" },
        td.color ? h("i", { class: "cdot", style: `background:${COLORS[td.color - 1]}` }) : null,
        td.mark ? h("img", { src: markArt(MOOD(td.mark)[2]), alt: MOOD(td.mark)[1], class: "today-mk" }) : null,
        td.mark ? h("span", {}, MOOD(td.mark)[1]) : null,
        Number.isInteger(td.sound) && SOUNDS[td.sound] ? h("button", { class: "sound-chip", type: "button", onclick: () => playSound(td.sound) }, "♪ " + SOUNDS[td.sound][0]) : null),
      td.word ? h("p", { class: "today-word" }, td.word) : null) : (mine ? h("p", { class: "today-none" }, "今日のきもちは、まだえらんでいないよ") : null),
    mine
      ? h("div", { class: "make-row" },
        h("button", { class: "primary small", type: "button", onclick: () => { location.hash = "#/today"; } }, "今日のきもち"),
        h("button", { class: "secondary small", type: "button", onclick: () => { location.hash = "#/closet"; } }, "きせかえ部屋"),
        h("button", { class: "secondary small", type: "button", onclick: () => { location.hash = "#/me/edit"; } }, "プロフィール"),
        h("button", { class: "secondary small", type: "button", onclick: () => { location.hash = "#/settings"; } }, "設定"))
      : h("div", { class: "make-row" },
        h("button", { class: "primary small", type: "button", onclick: () => startDm(p.id) }, "おはなしする"),
        friendButton(p)));

  const likes = Array.isArray(p.likes) ? p.likes : [];
  const extras = Array.isArray(p.extras) ? p.extras.filter((x) => x && x.label && x.value) : [];
  const rows = [["じこしょうかい", p.intro], ["いまやっていること", p.doing], ["こんなことしたい", p.together], ["こんな仲間を探している", p.want_friend], ["すきな食べもの", p.fav_food], ["ゆめ", p.dream], ...extras.map((x) => [x.label, x.value])].filter((r) => r[1]);
  const about = h("section", { class: "panel" },
    h("h3", {}, "すきな色"),
    h("div", { class: "swatch-row" }, cols.map((c) => h("i", { class: "swatch", style: `background:${c}` }))),
    h("h3", {}, "すきなこと"),
    likes.length ? h("div", { class: "chips-row" }, likes.map((l) => h("span", { class: "tag" }, l))) : h("p", {}, mine ? "まだ書いていません。「プロフィール」から足せます" : "まだ書いていません"),
    ...rows.flatMap(([label, value]) => [h("h3", {}, label), h("p", { class: "pre" }, value)]));

  const screen = mine
    ? tabScreen("me", head, about, body)
    : h("div", { class: "screen", style: `background:${softGradient(cols, 0.8)}` },
      h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => history.back()), h("h2", {}, p.name + "のページ")),
      h("div", { class: "page" }, head, about, body),
      tabbar(null));
  setScreen(screen);

  try {
    if (!SOC.loaded) await loadClubs();
    const posts = await loadPosts({ author: uid });
    if (nav !== S.nav) return;
    if (!SOC.ready) return body.replaceChildren(notReadyPanel());
    const clubs = SOC.clubs.filter((c) => SOC.members.some((m) => m.club_id === c.id && m.user_id === uid));
    body.replaceChildren(
      h("section", { class: "panel" },
        h("h3", {}, "入っている星"),
        clubs.length ? h("div", { class: "chips-row" }, clubs.map((c) => h("a", { class: "club-chip", href: "#/clubs/" + c.id }, c.name))) : h("p", {}, "まだありません")),
      h("h3", { class: "section-title" }, posts.length ? "投稿" : "まだ投稿がありません"),
      ...posts.map(postCard));
  } catch (err) {
    if (nav === S.nav) body.replaceChildren(h("div", { class: "empty" }, "読み込めませんでした: " + jpError(err)));
  }
}

function showProfileEdit() {
  S.view = { name: "profile-edit" };
  const draft = {
    name: S.me.name || "",
    colors: colorsOf(S.me).slice(),
    likes: (Array.isArray(S.me.likes) ? S.me.likes : []).join("、"),
    dream: S.me.dream || "",
    icon_kind: S.me.icon_kind || "char",
    icon_value: S.me.icon_value || "",
  };
  let slot = 0;
  const preview = h("div", { class: "edit-preview" });
  const slots = h("div", { class: "swatch-row" });
  const fileIn = h("input", { type: "file", accept: "image/*", hidden: true });
  const nameIn = h("input", { type: "text", maxLength: 20, value: draft.name, "aria-label": "名前" });
  const likesIn = h("input", { type: "text", maxLength: 200, value: draft.likes, placeholder: "阿蘇、お馬さん、きれいな色", "aria-label": "すきなこと" });
  const dreamIn = h("textarea", { rows: 2, maxLength: 300, placeholder: "自然のなかで、お馬さんと暮らすこと", "aria-label": "ゆめ" });
  dreamIn.value = draft.dream;
  const MORE = [["intro", "じこしょうかい", "阿蘇でくらしています"], ["doing", "いまやっていること", "手帳づくり"], ["together", "こんなことしたい", "みんなで星をながめたい"], ["want_friend", "こんな仲間を探している", "いっしょに歌える人"], ["fav_food", "すきな食べもの", "いちご"]];
  const moreIn = {};
  MORE.forEach(([key, label, ph]) => {
    moreIn[key] = h("textarea", { rows: 2, maxLength: 300, placeholder: ph, "aria-label": label });
    moreIn[key].value = S.me[key] || "";
  });
  // 自分で増やせる欄(名前と中身)
  const extraBox = h("div", { class: "extra-box" });
  const addExtra = (label = "", value = "") => {
    if (extraBox.children.length >= 8) return toast("欄は8つまでです");
    const row = h("div", { class: "extra-row" },
      h("input", { type: "text", maxLength: 20, value: label, placeholder: "欄の名前（例：すきな場所）", "aria-label": "欄の名前" }),
      h("textarea", { rows: 2, maxLength: 300, placeholder: "なかみ", "aria-label": "なかみ" }),
      h("button", { class: "secondary small", type: "button", onclick: () => row.remove() }, "この欄をけす"));
    row.children[1].value = value;
    extraBox.append(row);
  };
  (Array.isArray(S.me.extras) ? S.me.extras : []).forEach((x) => { if (x && typeof x === "object") addExtra(String(x.label || ""), String(x.value || "")); });
  const saveBtn = h("button", { class: "primary", type: "button" }, "保存する");

  const draw = () => {
    preview.replaceChildren(avatar({ ...S.me, ...draft, name: nameIn.value || draft.name }, 96));
    slots.replaceChildren(...draft.colors.map((c, i) => h("button", {
      type: "button", class: "swatch big" + (i === slot ? " on" : ""), style: `background:${c}`, "aria-label": `${i + 1}つめの色`, "aria-pressed": String(i === slot),
      onclick: () => { slot = i; draw(); },
    })));
  };

  fileIn.addEventListener("change", async () => {
    const file = fileIn.files && fileIn.files[0];
    fileIn.value = "";
    if (!file) return;
    try {
      const blob = await downscale(file, 480, 0.85);
      draft.icon_value = await uploadMedia(blob, "jpg", "image/jpeg");
      draft.icon_kind = "photo";
      draw();
    } catch (err) {
      toast("写真を使えませんでした: " + jpError(err));
    }
  });

  saveBtn.addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return toast("名前を入れてください");
    saveBtn.disabled = true;
    const row = {
      name,
      colors: draft.colors,
      color_a: draft.colors[0],
      color_b: draft.colors[1],
      likes: likesIn.value.split(/[、,，]/).map((x) => x.trim()).filter(Boolean).slice(0, 12),
      dream: dreamIn.value.trim(),
      icon_kind: draft.icon_kind,
      icon_value: draft.icon_value,
      extras: [...extraBox.children].map((r) => ({ label: r.children[0].value.trim(), value: r.children[1].value.trim() })).filter((x) => x.label && x.value),
    };
    MORE.forEach(([key]) => { row[key] = moreIn[key].value.trim(); });
    const { error } = await supabase.from("profiles").update(row).eq("id", S.me.id);
    saveBtn.disabled = false;
    if (error) {
      if (missingTable(error) || /column/i.test(error.message || "")) return toast("プロフィールの新しい項目は、まだ準備中です（SETUP.md の「ステップ2」）");
      return toast("保存できませんでした: " + jpError(error));
    }
    Object.assign(S.me, row);
    const pp = S.people.find((x) => x.id === S.me.id);
    if (pp) Object.assign(pp, row);
    toast("保存しました");
    location.hash = "#/me";
  });

  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/me"; }), h("h2", {}, "プロフィールを編集")),
    h("div", { class: "page" },
      h("section", { class: "panel" },
        h("h3", {}, "アイコン"),
        preview,
        h("div", { class: "make-row" },
          h("button", { class: "secondary small", type: "button", onclick: () => fileIn.click() }, "写真をえらぶ"),
          h("button", { class: "secondary small", type: "button", onclick: () => { draft.icon_kind = "char"; draft.icon_value = ""; draw(); } }, "名前の文字にする")),
        h("div", { class: "icon-grid" }, ICON_EMOJIS.map((em) => h("button", {
          type: "button", class: "emoji-btn", "aria-label": em + "をアイコンにする",
          onclick: () => { draft.icon_kind = "emoji"; draft.icon_value = em; draw(); },
        }, em))),
        fileIn),
      h("section", { class: "panel" },
        h("h3", {}, "すきな色（3つ）"),
        h("p", {}, "変えたい丸をえらんでから、下の45色からえらびます"),
        slots,
        ...SWATCHES.map((tone) => h("div", { class: "tone" },
          h("span", { class: "chips-label" }, tone.name),
          h("div", { class: "swatch-grid" }, tone.colors.map((c) => h("button", {
            type: "button", class: "swatch", style: `background:${c}`, "aria-label": tone.name + "の色",
            onclick: () => { draft.colors[slot] = c; slot = (slot + 1) % 3; draw(); },
          })))))),
      h("section", { class: "panel" },
        h("div", { class: "field" }, h("h3", {}, "名前"), nameIn),
        h("div", { class: "field" }, h("h3", {}, "すきなこと（「、」でくぎる）"), likesIn),
        h("div", { class: "field" }, h("h3", {}, "ゆめ"), dreamIn),
        ...MORE.map(([key, label]) => h("div", { class: "field" }, h("h3", {}, label), moreIn[key]))),
      h("section", { class: "panel" },
        h("h3", {}, "自分でふやす欄"),
        h("p", {}, "すきな名前の欄を、8つまで足せます"),
        extraBox,
        h("button", { class: "secondary small", type: "button", onclick: () => addExtra() }, "＋ 欄をふやす")),
      saveBtn)));
  draw();
}

/* ------------------------------------------------------------------ */
/* リラ: 今日のきもち・星あつめ・銀河・きせかえ部屋                    */
/* ------------------------------------------------------------------ */

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
// その人の「今日のきもち」(今日えらんだものだけ。きのうのものは出さない)
function todayOf(p) {
  const t = p && p.today && typeof p.today === "object" ? p.today : null;
  if (!t || t.d !== todayKey()) return null;
  const out = {
    word: typeof t.word === "string" ? t.word.slice(0, 60) : "",
    color: Number.isInteger(t.color) && t.color >= 1 && t.color <= COLORS.length ? t.color : 0,
    mark: MOODS.some((m) => m[0] === t.mark) ? t.mark : "",
    sound: Number.isInteger(t.sound) && t.sound >= 0 && t.sound < SOUNDS.length ? t.sound : null,
  };
  return out.word || out.color || out.mark || out.sound != null ? out : null;
}
// UFOに乗ったその人(今日の色がオーラ、マークがそばに出る)
function ufoOf(p, W) {
  const t = todayOf(p);
  return ufo(lookOf(p), W, t ? { color: t.color ? COLORS[t.color - 1] : "", mark: t.mark ? MOOD(t.mark)[2] : 0 } : null);
}

/* ---------- 星あつめ(レベルと称号) ---------- */

S.points = 0;
const levelOf = (pts) => Math.max(1, LVT.filter((x) => x <= pts).length);
async function loadPointsOf(uid) {
  const { data, error } = await supabase.from("star_points").select("amount").eq("user_id", uid).limit(10000);
  if (error) return 0;
  return (data || []).reduce((n, r) => n + (r.amount || 0), 0);
}
async function loadPoints() {
  S.points = await loadPointsOf(S.me.id);
}
// 何かをしたら、星を1つ(ref が同じものは、2回もらえない)
async function addPoint(kind, ref, amount = 1) {
  try {
    const before = levelOf(S.points);
    const { data, error } = await supabase.from("star_points")
      .upsert({ user_id: S.me.id, kind, ref: String(ref).slice(0, 80), amount }, { onConflict: "user_id,kind,ref", ignoreDuplicates: true })
      .select();
    if (error || !data || !data.length) return;
    S.points += amount;
    const after = levelOf(S.points);
    if (after > before) toast(`レベルアップ！ Lv${after}「${titleOf(after)}」`);
  } catch (_) { /* 星が記録できなくても、ほかは動く */ }
}

/* ---------- 銀河 ---------- */

// 自分のUFOがまんなか。入っている星がまわりに。にぎやかな星ほど手前に大きく
const HOMEPOS = [[50, 80, 1], [19, 67, .88], [81, 67, .88], [15, 43, .74], [85, 43, .74], [28, 25, .6], [72, 25, .6], [50, 16, .5], [11, 21, .42], [89, 21, .42], [37, 10, .36], [63, 10, .36]];
const FARPOS = [[6, 9], [94, 9], [50, 6], [22, 12], [78, 12], [5, 31], [95, 31], [4, 56], [96, 57]];

async function showGalaxy() {
  S.view = { name: "galaxy" };
  const nav = S.nav;
  const sky = h("div", { class: "galaxy", style: `background-image:url(${ART("sky", "jpg")})` });
  setScreen(h("div", { class: "screen" }, sky, tabbar("galaxy")));
  const draw = () => {
    const mine = SOC.clubs.filter((c) => inClub(c.id)).sort((a, b) => clubDone(b.id) - clubDone(a.id));
    const far = SOC.clubs.filter((c) => !inClub(c.id));
    sky.replaceChildren(
      h("div", { class: "galaxy-top" },
        h("span", { class: "brand-word galaxy-logo" }, "Lila"),
        h("span", { style: "flex:1" }),
        h("a", { class: "galaxy-chip", href: "#/clubs" }, "星をさがす")));
    far.slice(0, FARPOS.length).forEach((c, i) => {
      const [x, y] = FARPOS[i];
      sky.append(h("a", { class: "gstar far", href: "#/clubs/" + c.id, style: `left:${x}%;top:${y}%;width:${24 + (i % 3) * 5}px`, "aria-label": c.name + "(まだ入っていない星)" },
        h("img", { src: starArt(c), alt: "" })));
    });
    mine.slice(0, HOMEPOS.length).forEach((c, i) => {
      const [x, y, k] = HOMEPOS[i];
      const grow = Math.min(1, clubDone(c.id) / Math.max(1, c.target));
      const w = (78 + grow * 44) * k;
      sky.append(h("a", { class: "gstar" + (i < 5 ? " near" : ""), href: "#/clubs/" + c.id, style: `left:${x}%;top:${y}%;width:${w}px;z-index:${20 - i};animation-delay:${-i * 1.1}s` },
        h("img", { src: starArt(c), alt: "" }),
        h("span", { class: "gstar-n", style: `font-size:${Math.max(11, 13 * Math.min(1, k + 0.15))}px` }, c.name),
        k > 0.55 ? h("span", { class: "gstar-s" }, clubMembers(c.id).length + "人") : null));
    });
    const me = h("a", { class: "gme", href: "#/me", "aria-label": "じぶんのページへ" }, ufoOf(S.me, 92), h("span", { class: "gme-n" }, S.me.name || "わたし"));
    sky.append(me, h("div", { class: "talk-hint galaxy-hint" },
      mine.length
        ? (mine.length > HOMEPOS.length ? `ほかに${mine.length - HOMEPOS.length}この星は「星をさがす」から。` : "") + "すすんでいる星ほど、近くに大きく見えるよ"
        : "まだ星に入っていないよ。「星をさがす」で探してみよう"));
  };
  draw();
  try {
    await loadClubs();
    if (nav !== S.nav) return;
    if (!SOC.ready) return sky.append(notReadyPanel());
    draw();
  } catch (err) {
    if (nav === S.nav) toast("星を読み込めませんでした: " + jpError(err));
  }
}

/* ---------- 今日のきもち ---------- */

function showToday() {
  S.view = { name: "today" };
  const cur = todayOf(S.me) || { word: "", color: 0, mark: "", sound: null };
  const draft = { ...cur };
  const preview = h("div", { class: "today-preview", style: `background-image:url(${ART("sky", "jpg")})` });
  const word = h("input", { type: "text", maxLength: 40, value: draft.word, placeholder: "きょうは、どんな感じ？", "aria-label": "今日のひとこと" });
  const colorBox = h("div", { class: "pick-grid colors" });
  const markBox = h("div", { class: "pick-grid" });
  const soundBox = h("div", { class: "pick-grid sounds" });
  const draw = () => {
    preview.replaceChildren(ufo(lookOf(S.me), 130, { color: draft.color ? COLORS[draft.color - 1] : "", mark: draft.mark ? MOOD(draft.mark)[2] : 0 }));
    colorBox.replaceChildren(...CORDER.map((n) => h("button", { type: "button", class: "cpick" + (draft.color === n ? " on" : ""), style: `background:${COLORS[n - 1]}`, "aria-label": `色${n}`, "aria-pressed": String(draft.color === n), onclick: () => { draft.color = draft.color === n ? 0 : n; draw(); } })));
    markBox.replaceChildren(...MOODS.map((m) => h("button", { type: "button", class: "mpick" + (draft.mark === m[0] ? " on" : ""), "aria-pressed": String(draft.mark === m[0]), onclick: () => { draft.mark = draft.mark === m[0] ? "" : m[0]; draw(); } },
      h("img", { src: markArt(m[2]), alt: "" }), h("span", {}, m[1]))));
    soundBox.replaceChildren(...SOUNDS.map((sd, i) => h("button", { type: "button", class: "spick" + (draft.sound === i ? " on" : ""), "aria-pressed": String(draft.sound === i), onclick: () => { playSound(i); draft.sound = i; draw(); } }, "♪ " + sd[0])));
  };
  const save = h("button", { class: "primary", type: "button" }, "これにする");
  save.addEventListener("click", async () => {
    save.disabled = true;
    const today = { d: todayKey(), word: word.value.trim(), color: draft.color, mark: draft.mark, sound: draft.sound };
    const { error } = await supabase.from("profiles").update({ today }).eq("id", S.me.id);
    save.disabled = false;
    if (error) return toast("保存できませんでした: " + jpError(error));
    S.me.today = today;
    const pp = S.people.find((x) => x.id === S.me.id);
    if (pp) pp.today = today;
    // えらんだものごとに星を1つ(1日4つまで)
    if (today.word) addPoint("today", today.d + ":word");
    if (today.color) addPoint("today", today.d + ":color");
    if (today.mark) addPoint("today", today.d + ":mark");
    if (today.sound != null) addPoint("today", today.d + ":sound");
    toast("今日のきもちを、えらびました");
    location.hash = "#/me";
  });
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/me"; }), h("h2", {}, "今日のきもち")),
    h("div", { class: "page" },
      preview,
      h("section", { class: "panel" }, h("h3", {}, "ひとこと"), word),
      h("section", { class: "panel" }, h("h3", {}, "今日の色"), h("p", {}, "えらんだ色が、UFOのまわりのオーラになるよ"), colorBox),
      h("section", { class: "panel" }, h("h3", {}, "今日のマーク"), markBox),
      h("section", { class: "panel" }, h("h3", {}, "今日の音"), h("p", {}, "おすと音がなるよ"), soundBox),
      save)));
  draw();
}

/* ---------- きせかえ部屋 ---------- */

// ならび順: レベルが上がると、うしろのものが選べるようになる
const mixin = (a, b) => { const o = []; let j = 0; a.forEach((x, i) => { o.push(x); if (i % 2 === 1 && j < b.length) o.push(b[j++]); }); return o.concat(b.slice(j)); };
const nums = (n) => Array.from({ length: n }, (_, i) => i + 1);
const CLOSET = {
  h: mixin([1, 25, 26, 2, 27, 28, 7, 30, 3, 5, 29, 31, 8, 11, 32, 33, 4, 6, 9, 10, 34, 35, 12, 36, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24], [43, 37, 45, 44, 38, 46, 39, 40, 47, 41, 42, 48]).filter((n) => n <= HEAD_COUNT),
  b: mixin(nums(24), [31, 25, 33, 32, 26, 35, 27, 28, 34, 29, 30, 36]).filter((n) => n <= BODY_COUNT),
  ufo: mixin(nums(24), [25, 28, 33, 26, 29, 34, 27, 30, 35, 31, 36, 32]).filter((n) => n <= UFO_COUNT),
  ex: nums(FACE_COUNT),
  hand: HANDS,
  back: BACKS,
};

function showCloset() {
  S.view = { name: "closet" };
  const look = { ...lookOf(S.me) };
  const lv = levelOf(S.points);
  let tab = "skin";
  const preview = h("div", { class: "today-preview closet-preview", style: `background-image:url(${ART("sky", "jpg")})` });
  const tabs = h("div", { class: "talk-fil closet-tabs", role: "group", "aria-label": "きせかえの種類" });
  const grid = h("div", { class: "closet-grid" });
  const TABS2 = [["skin", "はだの色"], ["ex", "ひょうじょう"], ["h", "あたま"], ["b", "ふく"], ["hand", "もちもの"], ["back", "せなか"], ["ufo", "UFO"]];
  const draw = () => {
    const a = alien(look, 120);
    preview.replaceChildren(a, ufo(look, 130));
    tabs.replaceChildren(...TABS2.map(([k, label]) => h("button", { type: "button", class: "talk-chip" + (tab === k ? " on" : ""), "aria-pressed": String(tab === k), onclick: () => { tab = k; draw(); } }, label)));
    if (tab === "skin") {
      grid.className = "closet-grid";
      grid.replaceChildren(...Object.entries(SKINS).map(([k, v]) => h("button", { type: "button", class: "closet-item" + (look.skin === k ? " on" : ""), "aria-pressed": String(look.skin === k), onclick: () => { look.skin = k; draw(); } },
        h("i", { class: "cdot big", style: `background:rgb(${v[1].join(",")})` }), h("span", {}, v[0]))));
      return;
    }
    const list = CLOSET[tab];
    grid.replaceChildren(...list.map((n, idx) => {
      const req = need(idx, list.length);
      const locked = req > lv;
      const btn = h("button", { type: "button", class: "closet-item" + (look[tab] === n ? " on" : "") + (locked ? " lock" : ""), "aria-pressed": String(look[tab] === n), "aria-label": locked ? `Lv${req}から` : null,
        onclick: () => { if (locked) return toast(`Lv${req}から、えらべるよ`); look[tab] = n; draw(); } },
        partArt(tab, n, look.skin), locked ? h("span", { class: "lock-lv" }, `Lv${req}から`) : null);
      return btn;
    }));
  };
  const save = h("button", { class: "primary", type: "button" }, "できた");
  save.addEventListener("click", async () => {
    save.disabled = true;
    const { error } = await supabase.from("profiles").update({ look }).eq("id", S.me.id);
    save.disabled = false;
    if (error) return toast("保存できませんでした: " + jpError(error));
    S.me.look = look;
    const pp = S.people.find((x) => x.id === S.me.id);
    if (pp) pp.look = look;
    toast("きせかえ、できました");
    location.hash = "#/me";
  });
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/me"; }), h("h2", {}, "きせかえ部屋")),
    h("div", { class: "page" },
      preview,
      h("p", { class: "closet-note" }, `いまは Lv${lv}「${titleOf(lv)}」。星をあつめると、えらべるものがふえるよ`),
      tabs, grid, save)));
  draw();
}

/* ---------- 星のおはなし・星のせってい ---------- */

const roleOf = (cid, uid) => (SOC.members.find((x) => x.club_id === cid && x.user_id === uid) || {}).role || "";
const isClubAdmin = (cid) => ["owner", "sub"].includes(roleOf(cid, S.me.id));
const GENRES = ["自然", "どうぶつ", "音楽", "ものづくり", "たべもの", "旅", "からだ", "こころ", "まなび", "あそび", "くらし", "そのほか"];

async function showClubTalk(cid) {
  S.view = { name: "club-talk", cid };
  const nav = S.nav;
  try { if (!SOC.loaded) await loadClubs(); } catch (_) { /* 下で判断する */ }
  if (nav !== S.nav) return;
  const c = SOC.clubs.find((x) => x.id === cid);
  if (!c || !inClub(cid)) { location.hash = "#/clubs/" + cid; return; }
  const key = "club:" + cid;
  const scroll = h("div", { class: "chat-scroll" });
  const chat = { cid: key, scroll, seen: new Set(), lastDay: "", stick: true, loaded: true, pending: [], byId: new Map(), rx: new Map(), open: null, reply: null, others: Math.max(2, clubMembers(cid).length - 1), kind: "club_message" };
  S.chat = chat;
  scroll.addEventListener("scroll", () => { chat.stick = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 140; });
  const shape = (m) => ({ ...m, conversation_id: key });
  const send = async (row) => {
    if (chat.reply) row.reply_to = chat.reply.id;
    chat.setReply(null);
    const { data, error } = await supabase.from("club_messages").insert({ club_id: cid, sender_id: S.me.id, ...row }).select().single();
    if (error) { toast("送れませんでした: " + jpError(error)); return false; }
    addPoint("send", data.id);
    renderMessage(shape(data));
    return true;
  };
  const input = h("input", { class: "text-in", type: "text", placeholder: "星のみんなへ", "aria-label": "メッセージ", autocomplete: "off", enterKeyHint: "send" });
  const replyBar = h("div", { class: "reply-bar", hidden: true });
  chat.setReply = (m) => {
    chat.reply = m;
    replyBar.hidden = !m;
    if (m) {
      replyBar.replaceChildren(h("span", {}, personById(m.sender_id).name + " に返信：" + previewOf(m).slice(0, 30)),
        h("button", { type: "button", class: "secondary small", onclick: () => chat.setReply(null) }, "やめる"));
      input.focus();
    }
  };
  let picked = "";
  const pendImg = h("img", { alt: "えらんだスタンプ" });
  const pend = h("div", { class: "stamp-pend", hidden: true }, pendImg, h("span", {}, "これをおくる？"),
    h("button", { class: "secondary small", type: "button", onclick: () => { pend.hidden = true; } }, "やめる"),
    h("button", { class: "primary small", type: "button", onclick: () => { pend.hidden = true; tray.hidden = true; send({ kind: "stamp", body: picked }); } }, "おくる"));
  const tray = h("div", { class: "stamp-tray", hidden: true }, Array.from({ length: 16 }, (_, i) => {
    const k = "sp" + pad(i + 1);
    return h("button", { type: "button", "aria-label": "スタンプ" + (i + 1), onclick: () => { picked = k; pendImg.src = ART(k); pend.hidden = false; } }, h("img", { src: ART(k), alt: "", loading: "lazy" }));
  }));
  const form = h("form", { class: "composer", onsubmit: async (e) => {
    e.preventDefault();
    const body = input.value.trim();
    if (!body) return;
    input.value = "";
    if (!(await send({ kind: "text", body }))) input.value = body;
  } },
  h("button", { class: "icon-btn", type: "button", "aria-label": "リラのスタンプ", onclick: () => { tray.hidden = !tray.hidden; pend.hidden = true; } }, h("img", { src: ART("sp01"), alt: "", style: "width:30px" })),
  input, h("button", { class: "send-btn", type: "submit", "aria-label": "送る" }, svg(ICON.send)));
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/clubs/" + cid; }), h("img", { src: starArt(c), alt: "", style: "width:42px" }), h("h2", {}, c.name)),
    scroll, replyBar, pend, tray, form));
  const { data, error } = await supabase.from("club_messages").select("*").eq("club_id", cid).order("created_at", { ascending: false }).limit(100);
  if (nav !== S.nav) return;
  if (error) return scroll.append(h("div", { class: "empty" }, missingTable(error) ? "星のおはなしは、まだ準備中です" : "読み込めませんでした"));
  (data || []).reverse().forEach((m) => renderMessage(shape(m)));
  if (!chat.seen.size) scroll.append(h("div", { class: "empty", id: "empty-chat" }, "星のみんなに、最初のひとことを送ってみましょう"));
  scrollBottom();
  loadReactions(chat);
  S.clubChannel = supabase.channel("club-" + cid)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "club_messages", filter: "club_id=eq." + cid }, (payload) => { if (S.chat === chat) renderMessage(shape(payload.new)); })
    .subscribe();
}

async function showClubEdit(cid) {
  S.view = { name: "club-edit", cid };
  const nav = S.nav;
  try { await loadClubs(); } catch (_) { /* 下で判断する */ }
  if (nav !== S.nav) return;
  const c = SOC.clubs.find((x) => x.id === cid);
  if (!c || !isClubAdmin(cid)) { location.hash = "#/clubs/" + cid; return; }
  const owner = roleOf(cid, S.me.id) === "owner";
  const draft = { genre: c.genre || "", theme: c.theme || 0 };
  const name = h("input", { type: "text", maxLength: 40, value: c.name, "aria-label": "星の名前" });
  const about = h("textarea", { rows: 4, maxLength: 600, placeholder: "どんな星？ どんな人に来てほしい？", "aria-label": "星のこと" });
  about.value = c.about || "";
  const goal = h("input", { type: "text", maxLength: 80, value: c.goal || "", "aria-label": "いっしょの目標" });
  const target = h("input", { type: "number", min: 1, max: 1000, value: c.target, "aria-label": "目標の数" });
  const unit = h("input", { type: "text", maxLength: 4, value: c.unit || "回", "aria-label": "単位" });
  const genreBox = h("div", { class: "chips-row" });
  const themeBox = h("div", { class: "closet-grid" });
  const roleBox = h("div", { class: "role-list" });
  const draw = () => {
    genreBox.replaceChildren(...GENRES.map((g) => h("button", { type: "button", class: "talk-chip" + (draft.genre === g ? " on" : ""), "aria-pressed": String(draft.genre === g), onclick: () => { draft.genre = draft.genre === g ? "" : g; draw(); } }, g)));
    themeBox.replaceChildren(...Array.from({ length: 12 }, (_, i) => h("button", { type: "button", class: "closet-item" + (draft.theme === i + 1 ? " on" : ""), "aria-label": `星の見た目${i + 1}`, "aria-pressed": String(draft.theme === i + 1), onclick: () => { draft.theme = i + 1; draw(); } },
      h("img", { src: starArt({ theme: i + 1 }), alt: "" }))));
    roleBox.replaceChildren(...clubMembers(cid).map((uid) => {
      const r = roleOf(cid, uid);
      const label = r === "owner" ? "代表" : r === "sub" ? "副代表" : "なかま";
      const btn = owner && r !== "owner" ? h("button", { type: "button", class: "secondary small", onclick: async () => {
        const { error } = await supabase.from("club_members").update({ role: r === "sub" ? "member" : "sub" }).eq("club_id", cid).eq("user_id", uid);
        if (error) return toast("変えられませんでした: " + jpError(error));
        await loadClubs();
        draw();
      } }, r === "sub" ? "副代表をはずす" : "副代表にする") : null;
      return h("div", { class: "role-row" }, h("span", { class: "role-name" }, personById(uid).name), h("span", { class: "tag" }, label), btn);
    }));
  };
  const save = h("button", { class: "primary", type: "button" }, "保存する");
  save.addEventListener("click", async () => {
    if (!name.value.trim()) return name.focus();
    save.disabled = true;
    const row = { name: name.value.trim(), about: about.value.trim(), genre: draft.genre, theme: draft.theme, goal: goal.value.trim() || "これから決める",
      target: Math.max(1, Math.min(1000, parseInt(target.value, 10) || 20)), unit: unit.value.trim() || "回" };
    const { error } = await supabase.from("clubs").update(row).eq("id", cid);
    save.disabled = false;
    if (error) return toast("保存できませんでした: " + jpError(error));
    SOC.loaded = false;
    toast("保存しました");
    location.hash = "#/clubs/" + cid;
  });
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/clubs/" + cid; }), h("h2", {}, "星のせってい")),
    h("div", { class: "page" },
      h("section", { class: "panel" }, h("div", { class: "field" }, h("h3", {}, "星の名前"), name), h("div", { class: "field" }, h("h3", {}, "星のこと"), about), h("h3", {}, "ジャンル"), genreBox),
      h("section", { class: "panel" }, h("h3", {}, "星の見た目"), themeBox),
      h("section", { class: "panel" }, h("div", { class: "field" }, h("h3", {}, "いっしょの目標"), goal), h("div", { class: "field-row" }, h("label", {}, "目標の数", target), h("label", {}, "単位", unit))),
      h("section", { class: "panel" }, h("h3", {}, "代表と副代表"), h("p", {}, owner ? "副代表は、星のせっていを変えられます" : "副代表を決められるのは、代表だけです"), roleBox),
      save)));
  draw();
}

/* ---------- 星のけしき・もようがえ ---------- */

const BGS = [["island", "うかぶ島"], ["field", "草原"], ["sea", "うみ"], ["night", "よぞら"], ["sky", "そら"]];
const DECO_SETS = [["dc", "かざり", 16], ["an", "どうぶつ", 16], ["pl", "しょくぶつ", 16]];
const DECO_MAX = 24;
const bgOf = (c) => (BGS.some((b) => b[0] === c.bg) ? c.bg : "island");
// 置いたもの。変なデータが入っていても、こわれないように整える
function decoOf(c) {
  return (Array.isArray(c.deco) ? c.deco : [])
    .filter((d) => d && typeof d === "object" && /^(dc|an|pl)(0[1-9]|1[0-6])$/.test(d.a || ""))
    .slice(0, DECO_MAX)
    .map((d) => ({ a: d.a, x: Math.max(4, Math.min(96, Number(d.x) || 50)), y: Math.max(30, Math.min(92, Number(d.y) || 70)) }));
}
function decoNode(d) {
  const sc = 0.55 + (d.y - 30) / 62 * 0.6; // 手前(下)ほど大きい
  return h("img", { class: "deco", src: ART(d.a), alt: "", style: `left:${d.x}%;top:${d.y}%;width:${56 * sc}px;z-index:${Math.round(d.y)}` });
}
// 星のけしき: 背景 + 置いたもの + なかまのUFO
function starScene(c, members) {
  const scene = h("div", { class: "scene", style: `background-image:url(${ART(bgOf(c), "jpg")})`, role: "img", "aria-label": c.name + " のけしき" });
  decoOf(c).forEach((d) => scene.append(decoNode(d)));
  const spots = [[50, 30], [22, 24], [78, 24], [36, 14], [64, 14], [10, 38], [90, 38]];
  members.slice(0, spots.length).forEach((uid, i) => {
    const u = ufoOf(personById(uid), i ? 44 : 58);
    u.style.cssText += `;position:absolute;left:${spots[i][0]}%;top:${spots[i][1]}%;transform:translate(-50%,-50%);z-index:200`;
    if (i > 2) u.firstChild.style.animation = "none";
    scene.append(u);
  });
  return scene;
}

async function showClubLook(cid) {
  S.view = { name: "club-look", cid };
  const nav = S.nav;
  try { await loadClubs(); } catch (_) { /* 下で判断する */ }
  if (nav !== S.nav) return;
  const c = SOC.clubs.find((x) => x.id === cid);
  if (!c || !isClubAdmin(cid)) { location.hash = "#/clubs/" + cid; return; }
  const draft = { bg: bgOf(c), deco: decoOf(c) };
  let sel = -1;
  let set = "dc";
  const scene = h("div", { class: "scene edit" });
  const bgBox = h("div", { class: "talk-fil closet-tabs", role: "group", "aria-label": "背景" });
  const setBox = h("div", { class: "talk-fil closet-tabs", role: "group", "aria-label": "置くものの種類" });
  const grid = h("div", { class: "closet-grid" });
  const note = h("p", { class: "closet-note" });
  const removeBtn = h("button", { class: "secondary small", type: "button", onclick: () => { if (sel >= 0) { draft.deco.splice(sel, 1); sel = -1; draw(); } } }, "えらんだものを、かたづける");
  const draw = () => {
    scene.style.backgroundImage = `url(${ART(draft.bg, "jpg")})`;
    scene.replaceChildren(...draft.deco.map((d, i) => {
      const n = decoNode(d);
      n.classList.toggle("sel", i === sel);
      n.setAttribute("role", "button");
      n.setAttribute("aria-label", "置いたもの。ゆびで動かせます");
      n.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        sel = i;
        n.setPointerCapture(e.pointerId);
        const box = scene.getBoundingClientRect();
        const move = (ev) => {
          d.x = Math.max(4, Math.min(96, (ev.clientX - box.left) / box.width * 100));
          d.y = Math.max(30, Math.min(92, (ev.clientY - box.top) / box.height * 100));
          const sc = 0.55 + (d.y - 30) / 62 * 0.6;
          n.style.left = d.x + "%"; n.style.top = d.y + "%"; n.style.width = 56 * sc + "px"; n.style.zIndex = Math.round(d.y);
        };
        const up = () => { n.removeEventListener("pointermove", move); n.removeEventListener("pointerup", up); n.removeEventListener("pointercancel", up); draw(); };
        n.addEventListener("pointermove", move);
        n.addEventListener("pointerup", up);
        n.addEventListener("pointercancel", up);
      });
      return n;
    }));
    bgBox.replaceChildren(...BGS.map(([k, label]) => h("button", { type: "button", class: "talk-chip" + (draft.bg === k ? " on" : ""), "aria-pressed": String(draft.bg === k), onclick: () => { draft.bg = k; draw(); } }, label)));
    setBox.replaceChildren(...DECO_SETS.map(([k, label]) => h("button", { type: "button", class: "talk-chip" + (set === k ? " on" : ""), "aria-pressed": String(set === k), onclick: () => { set = k; draw(); } }, label)));
    const count = DECO_SETS.find((x) => x[0] === set)[2];
    grid.replaceChildren(...Array.from({ length: count }, (_, i) => {
      const a = set + pad(i + 1);
      return h("button", { type: "button", class: "closet-item", "aria-label": "これを置く", onclick: () => {
        if (draft.deco.length >= DECO_MAX) return toast(`置けるのは${DECO_MAX}こまでです`);
        draft.deco.push({ a, x: 20 + Math.random() * 60, y: 55 + Math.random() * 30 });
        sel = draft.deco.length - 1;
        draw();
      } }, h("img", { src: ART(a), alt: "", loading: "lazy" }));
    }));
    note.textContent = `置いたもの ${draft.deco.length} / ${DECO_MAX}こ。置いたものは、ゆびで動かせるよ`;
    removeBtn.disabled = sel < 0;
  };
  const save = h("button", { class: "primary", type: "button" }, "できた");
  save.addEventListener("click", async () => {
    save.disabled = true;
    const deco = draft.deco.map((d) => ({ a: d.a, x: Math.round(d.x * 10) / 10, y: Math.round(d.y * 10) / 10 }));
    const { error } = await supabase.from("clubs").update({ bg: draft.bg, deco }).eq("id", cid);
    save.disabled = false;
    if (error) return toast("保存できませんでした: " + jpError(error));
    SOC.loaded = false;
    toast("もようがえ、できました");
    location.hash = "#/clubs/" + cid;
  });
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/clubs/" + cid; }), h("h2", {}, "星のもようがえ")),
    h("div", { class: "page" }, scene, note, removeBtn,
      h("section", { class: "panel" }, h("h3", {}, "背景"), bgBox),
      h("section", { class: "panel" }, h("h3", {}, "置くもの"), setBox, grid),
      save)));
  draw();
}

/* ---------- けいじばん ---------- */

const BOARD_KINDS = [["album", "アルバム"], ["place", "ばしょ"], ["map", "マップ"]];
const safeUrl = (u) => (/^https?:\/\/[^\s]+$/i.test(u || "") ? u : "");

async function showClubBoard(cid) {
  S.view = { name: "club-board", cid };
  const nav = S.nav;
  try { if (!SOC.loaded) await loadClubs(); } catch (_) { /* 下で判断する */ }
  if (nav !== S.nav) return;
  const c = SOC.clubs.find((x) => x.id === cid);
  if (!c) { location.hash = "#/clubs"; return; }
  const joined = inClub(cid);
  let kind = "album";
  let items = [];
  const tabs = h("div", { class: "talk-fil closet-tabs", role: "group", "aria-label": "けいじばんの種類" });
  const list = h("div", { class: "feed" });
  const title = h("input", { type: "text", maxLength: 60, "aria-label": "タイトル" });
  const text = h("textarea", { rows: 2, maxLength: 600, "aria-label": "ひとこと" });
  const url = h("input", { type: "url", maxLength: 400, placeholder: "https://", "aria-label": "リンク" });
  const fileIn = h("input", { type: "file", accept: "image/*", hidden: true });
  const fileNote = h("span", { class: "post-time" });
  let file = null;
  fileIn.addEventListener("change", () => { file = (fileIn.files && fileIn.files[0]) || null; fileNote.textContent = file ? "写真をえらびました" : ""; });
  const add = h("button", { class: "primary small", type: "button" }, "はる");
  add.addEventListener("click", async () => {
    const link = url.value.trim();
    if (!title.value.trim() && !file) return title.focus();
    if (link && !safeUrl(link)) return toast("リンクは https:// からはじめてね");
    add.disabled = true;
    try {
      const path = file ? await uploadMedia(await downscale(file), "jpg", "image/jpeg") : null;
      const { data, error } = await supabase.from("club_board").insert({ club_id: cid, user_id: S.me.id, kind, title: title.value.trim(), body: text.value.trim(), url: link, file_path: path }).select().single();
      if (error) throw error;
      addPoint("board", data.id);
      items.unshift(data);
      title.value = ""; text.value = ""; url.value = ""; file = null; fileIn.value = ""; fileNote.textContent = "";
      draw();
    } catch (err) {
      toast("はれませんでした: " + jpError(err));
    } finally {
      add.disabled = false;
    }
  });
  const form = joined ? h("section", { class: "panel" },
    h("div", { class: "field" }, h("h3", {}, "タイトル"), title),
    h("div", { class: "field" }, h("h3", {}, "ひとこと"), text),
    h("div", { class: "field" }, h("h3", {}, "リンク（なくてもOK）"), url),
    h("div", { class: "make-row" }, h("button", { class: "secondary small", type: "button", onclick: () => fileIn.click() }, "写真をえらぶ"), fileNote, h("span", { style: "flex:1" }), add),
    fileIn) : "";
  const draw = () => {
    tabs.replaceChildren(...BOARD_KINDS.map(([k, label]) => h("button", { type: "button", class: "talk-chip" + (kind === k ? " on" : ""), "aria-pressed": String(kind === k), onclick: () => { kind = k; draw(); } }, label + " " + items.filter((x) => x.kind === k).length)));
    title.placeholder = kind === "album" ? "いつ・どこの写真？" : kind === "place" ? "おすすめのばしょの名前" : "マップの名前";
    url.placeholder = kind === "map" ? "Googleマップなどのリンク" : "https://";
    const shown = items.filter((x) => x.kind === kind);
    list.replaceChildren(...(shown.length ? shown.map((it) => {
      const img = it.file_path ? h("img", { class: "post-img photo", alt: it.title || "写真" }) : null;
      if (img) { mediaUrl(it.file_path).then((u) => { if (u) img.src = u; }); img.addEventListener("click", () => openViewer(it.file_path, "media")); }
      const link = safeUrl(it.url);
      const card = h("article", { class: "panel post" },
        it.title ? h("h3", {}, it.title) : null,
        img,
        it.body ? h("p", { class: "post-body" }, it.body) : null,
        link ? h("a", { class: "club-chip", href: link, target: "_blank", rel: "noopener noreferrer" }, kind === "map" ? "マップをひらく" : "リンクをひらく") : null,
        h("div", { class: "post-foot" }, h("span", { class: "post-time" }, personById(it.user_id).name + "　" + listTime(it.created_at)), h("span", { style: "flex:1" }),
          it.user_id === S.me.id || isClubAdmin(cid) ? h("button", { class: "mini-link", type: "button", onclick: async () => {
            if (!window.confirm("これを、はがしますか？")) return;
            const { error } = await supabase.from("club_board").delete().eq("id", it.id);
            if (error) return toast("はがせませんでした: " + jpError(error));
            items = items.filter((x) => x !== it);
            draw();
          } }, "はがす") : null));
      return card;
    }) : [h("div", { class: "empty" }, "まだ、なにもはられていません")]));
  };
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/clubs/" + cid; }), h("h2", {}, "けいじばん")),
    h("div", { class: "page" }, tabs, form, list)));
  draw();
  const { data, error } = await supabase.from("club_board").select("*").eq("club_id", cid).order("created_at", { ascending: false }).limit(200);
  if (nav !== S.nav) return;
  if (error) return list.replaceChildren(h("div", { class: "empty" }, "読み込めませんでした: " + jpError(error)));
  items = data || [];
  draw();
}

/* ---------- みんなの木 ---------- */

async function showClubTree(cid) {
  S.view = { name: "club-tree", cid };
  const nav = S.nav;
  try { if (!SOC.loaded) await loadClubs(); } catch (_) { /* 下で判断する */ }
  if (nav !== S.nav) return;
  const c = SOC.clubs.find((x) => x.id === cid);
  if (!c) { location.hash = "#/clubs"; return; }
  const joined = inClub(cid);
  let seeds = [];
  const tree = h("div", { class: "tree", style: `background-image:url(${ART("field", "jpg")})` });
  const list = h("div", { class: "seed-list" });
  const input = h("input", { type: "text", maxLength: 60, placeholder: "みんなでやりたいこと（例：草千里でピクニック）", "aria-label": "たね" });
  const add = h("button", { class: "primary small", type: "submit" }, "たねをまく");
  const form = joined ? h("form", { class: "panel seed-form", onsubmit: async (e) => {
    e.preventDefault();
    const t = input.value.trim();
    if (!t) return input.focus();
    add.disabled = true;
    const { data, error } = await supabase.from("club_seeds").insert({ club_id: cid, user_id: S.me.id, title: t }).select().single();
    add.disabled = false;
    if (error) return toast("まけませんでした: " + jpError(error));
    addPoint("seed", data.id, 2);
    input.value = "";
    seeds.unshift(data);
    draw();
  } }, input, add) : "";
  const draw = () => {
    const done = seeds.filter((x) => x.done).length;
    // かなった数で、木が5段階に育つ(0こ=芽、1こ〜=苗、3こ〜=若木、6こ〜=しげった木、10こ〜=花と実の木)
    const stage = done >= 10 ? 5 : done >= 6 ? 4 : done >= 3 ? 3 : done >= 1 ? 2 : 1;
    const nextAt = [1, 3, 6, 10][stage - 1];
    tree.replaceChildren(
      h("img", { class: "tree-img", src: ART("tr" + pad(stage)), alt: `みんなの木(${stage}だんかいめ)`, style: `height:${[46, 86, 130, 170, 200][stage - 1]}px` }),
      ...seeds.filter((x) => !x.done).slice(0, 8).map((x, i) => h("img", { class: "tree-seed", src: ART("pl" + pad(9 + (i % 4))), alt: "", style: `left:${12 + (i * 11) % 78}%;width:34px` })),
      h("div", { class: "tree-cap" }, (done ? `${done}このたねが、かなったよ。` : "たねをまいて、かなったら「かなった！」をおしてね。") + (stage < 5 ? `あと${nextAt - done}こで、木がそだつよ` : "りっぱな木になったね")));
    list.replaceChildren(...(seeds.length ? seeds.map((sd) => h("div", { class: "panel seed" + (sd.done ? " done" : "") },
      h("div", { class: "seed-main" }, h("b", {}, sd.title), h("span", { class: "post-time" }, personById(sd.user_id).name + "　" + listTime(sd.created_at))),
      joined ? h("button", { class: sd.done ? "secondary small" : "primary small", type: "button", "aria-pressed": String(!!sd.done), onclick: async () => {
        const { error } = await supabase.from("club_seeds").update({ done: !sd.done }).eq("id", sd.id);
        if (error) return toast("できませんでした: " + jpError(error));
        sd.done = !sd.done;
        draw();
      } }, sd.done ? "かなった！✓" : "かなった！") : (sd.done ? h("span", { class: "tag" }, "かなった") : null),
      sd.user_id === S.me.id || isClubAdmin(cid) ? h("button", { class: "mini-link", type: "button", onclick: async () => {
        if (!window.confirm("このたねを、けしますか？")) return;
        const { error } = await supabase.from("club_seeds").delete().eq("id", sd.id);
        if (error) return toast("けせませんでした: " + jpError(error));
        seeds = seeds.filter((x) => x !== sd);
        draw();
      } }, "けす") : null)) : [h("div", { class: "empty" }, "まだ、たねがありません")]));
  };
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/clubs/" + cid; }), h("h2", {}, "みんなの木")),
    h("div", { class: "page" }, tree, form, list)));
  draw();
  const { data, error } = await supabase.from("club_seeds").select("*").eq("club_id", cid).order("created_at", { ascending: false }).limit(200);
  if (nav !== S.nav) return;
  if (error) return list.replaceChildren(h("div", { class: "empty" }, "読み込めませんでした: " + jpError(error)));
  seeds = data || [];
  draw();
}

/* ---------- おえかき(つぶやき用) ---------- */

function showDraw(target) {
  const t = auraTarget(target);
  if (!t || t.kind !== "post") { location.hash = "#/feed"; return; }
  S.view = { name: "draw" };
  const cv = h("canvas", { class: "draw-pad", width: 600, height: 640, "aria-label": "ここに、ゆびで描く" });
  const cx = cv.getContext("2d");
  const st = { tool: "pen", color: "#6d5fc9", size: 8, undo: [] };
  const clear = () => { cx.fillStyle = "#fffaf2"; cx.fillRect(0, 0, 600, 640); };
  clear();
  const snap = () => { st.undo.push(cx.getImageData(0, 0, 600, 640)); if (st.undo.length > 12) st.undo.shift(); };
  const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 600, (e.clientY - r.top) / r.height * 640]; };
  const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  // ぬりつぶし
  const fill = (x0, y0) => {
    const im = cx.getImageData(0, 0, 600, 640), d = im.data, W = 600, H = 640;
    const i0 = (Math.floor(y0) * W + Math.floor(x0)) * 4;
    const from = [d[i0], d[i0 + 1], d[i0 + 2]], to = hex(st.color);
    if (Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1]) + Math.abs(from[2] - to[2]) < 12) return;
    const same = (i) => Math.abs(d[i] - from[0]) + Math.abs(d[i + 1] - from[1]) + Math.abs(d[i + 2] - from[2]) < 60;
    const stack = [[Math.floor(x0), Math.floor(y0)]];
    const seen = new Uint8Array(W * H);
    while (stack.length) {
      const [x, y] = stack.pop();
      if (x < 0 || y < 0 || x >= W || y >= H || seen[y * W + x]) continue;
      const i = (y * W + x) * 4;
      if (!same(i)) continue;
      seen[y * W + x] = 1;
      d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2]; d[i + 3] = 255;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    cx.putImageData(im, 0, 0);
  };
  let last = null;
  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    snap();
    const [x, y] = at(e);
    if (st.tool === "fill") return fill(x, y);
    cv.setPointerCapture(e.pointerId);
    last = [x, y];
    cx.lineCap = "round"; cx.lineJoin = "round";
    cx.strokeStyle = st.tool === "eraser" ? "#fffaf2" : st.color;
    cx.lineWidth = st.tool === "eraser" ? st.size * 2.5 : st.size;
    cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + 0.1, y + 0.1); cx.stroke();
  });
  cv.addEventListener("pointermove", (e) => {
    if (!last) return;
    const [x, y] = at(e);
    cx.beginPath(); cx.moveTo(last[0], last[1]); cx.lineTo(x, y); cx.stroke();
    last = [x, y];
  });
  const end = () => { last = null; };
  cv.addEventListener("pointerup", end);
  cv.addEventListener("pointercancel", end);
  const toolBox = h("div", { class: "talk-fil closet-tabs", role: "group", "aria-label": "どうぐ" });
  const colorBox = h("div", { class: "pick-grid colors" });
  const sizeBox = h("div", { class: "talk-fil closet-tabs", role: "group", "aria-label": "ふとさ" });
  const PEN = ["#55507a", "#6d5fc9", "#f29bb7", "#f6b93b", "#ffe27a", "#8fd3a8", "#7ec8e8", "#c9a7f0", "#f08a6c", "#a07855", "#ffffff", "#2b2640", "#bfe3c0", "#ffd6ea"];
  const draw = () => {
    toolBox.replaceChildren(...[["pen", "ペン"], ["fill", "ぬる"], ["eraser", "けしゴム"]].map(([k, label]) => h("button", { type: "button", class: "talk-chip" + (st.tool === k ? " on" : ""), "aria-pressed": String(st.tool === k), onclick: () => { st.tool = k; draw(); } }, label)),
      h("button", { type: "button", class: "talk-chip", onclick: () => { const u = st.undo.pop(); if (u) cx.putImageData(u, 0, 0); } }, "もどす"),
      h("button", { type: "button", class: "talk-chip", onclick: () => { snap(); clear(); } }, "まっさらに"));
    colorBox.replaceChildren(...PEN.map((c) => h("button", { type: "button", class: "cpick" + (st.color === c ? " on" : ""), style: `background:${c}`, "aria-label": "色", "aria-pressed": String(st.color === c), onclick: () => { st.color = c; if (st.tool === "eraser") st.tool = "pen"; draw(); } })));
    sizeBox.replaceChildren(...[[4, "ほそい"], [8, "ふつう"], [16, "ふとい"], [30, "ごくぶと"]].map(([n, label]) => h("button", { type: "button", class: "talk-chip" + (st.size === n ? " on" : ""), "aria-pressed": String(st.size === n), onclick: () => { st.size = n; draw(); } }, label)));
  };
  const caption = h("input", { class: "draw-cap", type: "text", maxLength: 100, placeholder: "ひとこと（なくてもOK）", "aria-label": "ひとこと" });
  const send = h("button", { class: "primary", type: "button" }, "この絵を、つぶやく");
  send.addEventListener("click", async () => {
    if (!st.undo.length) return toast("まずは、なにか描いてみてね");
    send.disabled = true;
    try {
      const path = await uploadMedia(await canvasBlob(cv, "image/png"), "png", "image/png");
      await createPost({ kind: "draw", file_path: path, body: caption.value.trim(), club_id: t.club });
      location.hash = t.back;
    } catch (err) {
      toast("投稿できませんでした: " + jpError(err));
      send.disabled = false;
    }
  });
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("とじる", ICON.back, () => { location.hash = t.back; }), h("h2", {}, "おえかき")),
    h("div", { class: "page" }, cv, toolBox, sizeBox, colorBox, caption, send)));
  draw();
}

/* ---------- ともだち・おしらせ ---------- */

S.friends = [];
async function loadFriends() {
  const { data, error } = await supabase.from("friendships").select("*").limit(1000);
  S.friends = error ? [] : data || [];
  // ともだちになったら、星を2つ(相手がうけとってくれた分も、ここでもらう)
  S.friends.filter((f) => f.status === "accepted").forEach((f) => addPoint("friend", f.id, 2));
}
const friendWith = (uid) => S.friends.find((f) => (f.from_id === uid && f.to_id === S.me.id) || (f.to_id === uid && f.from_id === S.me.id));
const pendingToMe = () => S.friends.filter((f) => f.to_id === S.me.id && f.status === "pending");
const newsCount = () => pendingToMe().length;

function friendButton(p) {
  const f = friendWith(p.id);
  if (f && f.status === "accepted") return h("span", { class: "tag" }, "ともだち");
  if (f && f.from_id === S.me.id) return h("span", { class: "tag" }, "ともだち申請を送ったよ");
  if (f) return h("a", { class: "secondary small linkbtn", href: "#/news" }, "申請がきているよ");
  const btn = h("button", { class: "secondary small", type: "button" }, "ともだち申請");
  btn.addEventListener("click", () => {
    const note = h("input", { type: "text", maxLength: 100, placeholder: "ひとことそえる（例：なかよくしてね）", "aria-label": "ひとこと" });
    const go = h("button", { class: "primary small", type: "button" }, "おくる");
    const box = h("div", { class: "friend-ask" }, note, go);
    btn.replaceWith(box);
    note.focus();
    go.addEventListener("click", async () => {
      go.disabled = true;
      const { data, error } = await supabase.from("friendships").insert({ from_id: S.me.id, to_id: p.id, note: note.value.trim() }).select().single();
      if (error) { go.disabled = false; return toast("送れませんでした: " + jpError(error)); }
      S.friends.push(data);
      box.replaceWith(h("span", { class: "tag" }, "ともだち申請を送ったよ"));
    });
  });
  return btn;
}

async function showNews() {
  S.view = { name: "news" };
  const nav = S.nav;
  const body = h("div", { class: "feed" }, h("div", { class: "empty" }, "読み込んでいます"));
  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("もどる", ICON.back, () => { location.hash = "#/talks"; }), h("h2", {}, "おしらせ")),
    h("div", { class: "page" }, body), tabbar("talks")));
  await loadFriends();
  if (nav !== S.nav) return;
  const reqs = pendingToMe();
  const friends = S.friends.filter((f) => f.status === "accepted");
  body.replaceChildren(
    h("h3", { class: "section-title" }, reqs.length ? "ともだち申請がきているよ" : "いまは、あたらしいおしらせはないよ"),
    ...reqs.map((f) => {
      const p = personById(f.from_id);
      const card = h("section", { class: "panel news-card" },
        h("div", { class: "news-head" }, h("a", { href: "#/u/" + p.id, class: "top-ufo", "aria-label": p.name + "のページ" }, ufoOf(p, 56)), h("div", {}, h("h3", {}, p.name), f.note ? h("p", {}, f.note) : null)),
        h("div", { class: "make-row" },
          h("button", { class: "primary small", type: "button", onclick: async () => {
            const { error } = await supabase.from("friendships").update({ status: "accepted" }).eq("id", f.id);
            if (error) return toast("できませんでした: " + jpError(error));
            f.status = "accepted";
            addPoint("friend", f.id, 2);
            toast(p.name + " と、ともだちになりました");
            showNews();
          } }, "ともだちになる"),
          h("button", { class: "secondary small", type: "button", onclick: async () => {
            const { error } = await supabase.from("friendships").delete().eq("id", f.id);
            if (error) return toast("できませんでした: " + jpError(error));
            S.friends = S.friends.filter((x) => x !== f);
            showNews();
          } }, "いまは、そっとしておく")));
      return card;
    }),
    h("h3", { class: "section-title" }, `ともだち ${friends.length}人`),
    friends.length ? h("section", { class: "panel" }, h("div", { class: "chips-row" }, friends.map((f) => {
      const p = personById(f.from_id === S.me.id ? f.to_id : f.from_id);
      return h("a", { class: "club-chip", href: "#/u/" + p.id }, p.name);
    }))) : "");
}

/* ---------- スタンプを作る ---------- */

// target: トークのID、または "home" / "club-<星のID>"
function auraTarget(target) {
  if (target === "home") return { kind: "post", club: null, back: "#/feed" };
  if (target.startsWith("club-")) return { kind: "post", club: target.slice(5), back: "#/clubs/" + target.slice(5) };
  const conv = S.convs.find((c) => c.id === target);
  return conv ? { kind: "dm", conv, back: "#/chat/" + conv.id } : null;
}

function showStamp(target) {
  const t = auraTarget(target);
  if (!t) { location.hash = "#/talks"; return; }
  S.view = { name: "stamp" };
  const st = { strokes: [], mode: "kata", kata: "neko", face: "niko", deco: "hane", border: "white", cands: [] };
  const pad = h("canvas", { class: "stamp-pad", width: 500, height: 500, "aria-label": "ここに描く" });
  const out = h("canvas", { class: "stamp-out", width: 360, height: 360, role: "img", "aria-label": "できあがりのスタンプ" });
  const pctx = pad.getContext("2d");
  const hint = h("p", { class: "hint" }, "ねこ・ハート・星などを、指でかんたんに描いてみてね");
  const kataRow = h("div", { class: "chips-row" });
  const faceRow = h("div", { class: "chips-row" });
  const decoRow = h("div", { class: "chips-row" });
  const borderRow = h("div", { class: "chips-row" });
  const tabKata = h("button", { class: "seg-btn on", type: "button" }, "型にする");
  const tabTidy = h("button", { class: "seg-btn", type: "button" }, "線を整える");
  const kataBox = h("div", {}, h("span", { class: "chips-label" }, "これかな？（ちがったら選び直せます）"), kataRow);
  const sendBtn = h("button", { class: "primary", type: "button", style: "flex:2" }, "送る");
  const clearBtn = h("button", { class: "secondary", type: "button", style: "flex:1" }, "ぜんぶ消す");

  const colors = colorsOf(S.me);
  const opts = () => ({ mode: st.mode, kata: st.kata, face: st.face, deco: st.deco, border: st.border, strokes: st.strokes, colors });

  function drawPad() {
    pctx.clearRect(0, 0, 500, 500);
    pctx.lineCap = "round"; pctx.lineJoin = "round"; pctx.lineWidth = 6; pctx.strokeStyle = "#5a5080";
    for (const s of st.strokes) {
      pctx.beginPath();
      s.forEach((q, i) => pctx[i ? "lineTo" : "moveTo"](q[0], q[1]));
      if (s.length === 1) pctx.lineTo(s[0][0] + 0.1, s[0][1]);
      pctx.stroke();
    }
  }
  function chipRow(el, items, key) {
    el.replaceChildren(...items.map(([id, label, guess]) => h("button", {
      type: "button", class: "chip-btn" + (guess ? " guess" : ""), "aria-pressed": String(st[key] === id),
      onclick: () => { st[key] = id; sync(); },
    }, label)));
  }
  function sync() {
    const order = st.cands.length ? st.cands.map((c) => c.id) : TEMPLATES.map((x) => x.id);
    chipRow(kataRow, order.map((id, i) => [id, TEMPLATES.find((x) => x.id === id).name, i < 3 && st.strokes.length]), "kata");
    chipRow(faceRow, FACES, "face");
    chipRow(decoRow, DECOS, "deco");
    chipRow(borderRow, BORDERS, "border");
    kataBox.hidden = st.mode !== "kata";
    tabKata.classList.toggle("on", st.mode === "kata");
    tabTidy.classList.toggle("on", st.mode === "tidy");
    drawStamp(out.getContext("2d"), 360, opts());
    sendBtn.disabled = st.mode === "tidy" && !st.strokes.length;
  }
  function afterDraw() {
    st.cands = recognize(st.strokes);
    if (st.strokes.length) st.kata = st.cands[0].id;
    sync();
  }
  const pos = (e) => {
    const r = pad.getBoundingClientRect();
    return [((e.clientX - r.left) * 500) / r.width, ((e.clientY - r.top) * 500) / r.height];
  };
  let drawing = null;
  pad.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    try { pad.setPointerCapture(e.pointerId); } catch (_) { /* なくても描ける */ }
    drawing = [pos(e)];
    st.strokes.push(drawing);
    drawPad();
  });
  pad.addEventListener("pointermove", (e) => { if (!drawing) return; e.preventDefault(); drawing.push(pos(e)); drawPad(); });
  const end = () => { if (!drawing) return; drawing = null; afterDraw(); };
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);
  clearBtn.addEventListener("click", () => { st.strokes = []; drawPad(); afterDraw(); });
  tabKata.addEventListener("click", () => { st.mode = "kata"; sync(); });
  tabTidy.addEventListener("click", () => { st.mode = "tidy"; sync(); });

  sendBtn.addEventListener("click", async () => {
    sendBtn.disabled = true;
    try {
      const big = document.createElement("canvas");
      big.width = big.height = 512;
      drawStamp(big.getContext("2d"), 512, opts());
      const blob = await canvasBlob(big, "image/png");
      if (t.kind === "dm") {
        const path = `${t.conv.id}/${newId()}.png`;
        const up = await supabase.storage.from("chat").upload(path, blob, { contentType: "image/png" });
        if (up.error) throw up.error;
        const { data, error } = await supabase.from("messages")
          .insert({ conversation_id: t.conv.id, sender_id: S.me.id, kind: "image", file_path: path, body: "stamp" })
          .select().single();
        if (error) throw error;
        onNewMessage(data);
      } else {
        const path = await uploadMedia(blob, "png", "image/png");
        await createPost({ kind: "stamp", file_path: path, club_id: t.club });
      }
      location.hash = t.back;
    } catch (err) {
      toast("送れませんでした: " + jpError(err));
      sendBtn.disabled = false;
    }
  });

  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" }, iconBtn("とじる", ICON.back, () => { location.hash = t.back; }), h("h2", {}, "スタンプを作る")),
    h("div", { class: "aura-body" },
      h("div", { class: "stamp-top" },
        h("div", { class: "stamp-pad-wrap" }, pad),
        h("div", { class: "stamp-out-wrap" }, out, h("span", { class: "chips-label" }, "できあがり"))),
      hint,
      h("div", { class: "seg" }, tabKata, tabTidy),
      kataBox,
      h("div", {}, h("span", { class: "chips-label" }, "かお"), faceRow),
      h("div", {}, h("span", { class: "chips-label" }, "かざり"), decoRow),
      h("div", {}, h("span", { class: "chips-label" }, "ふち"), borderRow),
      h("p", { class: "hint" }, "色は、プロフィールの「すきな色」で染まります")),
    h("div", { class: "aura-actions" }, clearBtn, sendBtn)));
  drawPad();
  sync();
}

/* ---------- 今日のイメージ(なぞる・絵文字・声) ---------- */

function showAura(target) {
  const t = auraTarget(target);
  if (!t) { location.hash = "#/talks"; return; }
  S.view = { name: "aura" };

  const st = { mode: "draw", picks: [], seed: Math.floor(Math.random() * 1e9), colors: [], voice: null, rec: null };

  const canvas = h("canvas", { class: "aura-canvas", role: "img", "aria-label": "今日のイメージ" });
  const hint = h("p", { class: "hint" });
  const chips = h("div", { class: "chips" });
  const ring = h("input", { type: "checkbox", checked: true });
  const sendBtn = h("button", { class: "primary", type: "button", style: "flex:2" }, "送る");
  const redoBtn = h("button", { class: "secondary", type: "button", style: "flex:1" }, "やり直す");
  const grid = h("div", { class: "emoji-grid", hidden: true });
  const tabDraw = h("button", { class: "seg-btn on", type: "button" }, "なぞる");
  const tabEmoji = h("button", { class: "seg-btn", type: "button" }, "絵文字");
  const tabVoice = h("button", { class: "seg-btn", type: "button" }, "声");
  const recBtn = h("button", { class: "primary small", type: "button" }, "● 録音する");
  const fileIn = h("input", { type: "file", accept: "audio/*,video/mp4,.m4a,.mp3,.wav,.aac", hidden: true });
  const fileBtn = h("button", { class: "secondary small", type: "button", onclick: () => fileIn.click() }, "音声ファイルから");
  const playBtn = h("button", { class: "secondary small", type: "button", hidden: true }, "声をきく");
  const voiceInfo = h("p", { class: "hint" });
  const voiceBox = h("div", { class: "voice-box", hidden: true }, h("div", { class: "make-row" }, recBtn, fileBtn, playBtn), voiceInfo, fileIn);
  const caption = t.kind === "post" ? h("input", { class: "caption-in", type: "text", maxLength: 200, placeholder: "ひとこと（なくてもOK）", "aria-label": "ひとこと" }) : null;

  const editor = createStrokeEditor(canvas, () => {
    if (st.mode === "draw") { st.colors = editor.palette(); sync(); }
  });

  function sync() {
    chips.replaceChildren(
      h("span", { class: "chips-label" }, "今日の色"),
      ...st.colors.map((c) => h("span", { class: "chip", style: `background:${safeColor(c, "#c9a8ff")};box-shadow:0 0 10px ${safeColor(c, "#c9a8ff")}cc` })),
    );
    sendBtn.disabled = st.colors.length === 0;
    hint.textContent = st.mode === "draw"
      ? "指でなぞると、今日の色が生まれます。何度でも重ねられます"
      : st.mode === "emoji"
        ? (st.picks.length ? "絵文字をえらびなおすと、光も変わります(3つまで)" : "絵文字を2〜3個えらんでください(3つまで)")
        : "「あー」と声を出してみてね。高い声はピンク、低い声は青むらさきになります";
    grid.querySelectorAll("button").forEach((b) => {
      const on = st.picks.some((p) => p.e === b.dataset.e);
      b.setAttribute("aria-pressed", String(on));
      b.classList.toggle("on", on);
    });
  }

  function stopRec() {
    if (st.rec) { st.rec.stop(); st.rec = null; }
  }

  function setMode(mode) {
    stopRec();
    st.mode = mode;
    tabDraw.classList.toggle("on", mode === "draw");
    tabEmoji.classList.toggle("on", mode === "emoji");
    tabVoice.classList.toggle("on", mode === "voice");
    grid.hidden = mode !== "emoji";
    voiceBox.hidden = mode !== "voice";
    editor.setEnabled(mode === "draw");
    if (mode === "draw") {
      editor.reset();
      st.colors = [];
    } else if (mode === "emoji") {
      st.colors = renderEmojiAura(canvas, st.picks, st.seed);
    } else {
      editor.reset();
      st.colors = st.voice ? paintVoice(canvas, st.voice) : [];
    }
    sync();
  }

  async function useAudio(blob) {
    try {
      voiceInfo.textContent = "読みこんでいます";
      const buffer = await decodeAudio(blob);
      const v = analyzeVoice(buffer.getChannelData(0), buffer.sampleRate);
      if (!v.hues.length) {
        voiceInfo.textContent = "声をうまく読みとれませんでした。もう少し長く、はっきり「あー」と出してみてね";
        return;
      }
      st.voice = v;
      st.voiceBuffer = buffer;
      st.colors = paintVoice(canvas, v);
      voiceInfo.textContent = `声の高さ 約${v.pitch}Hz　長さ ${v.duration.toFixed(1)}秒`;
      playBtn.hidden = false;
      sync();
    } catch (err) {
      voiceInfo.textContent = err.message || "この音声は読みこめませんでした";
    }
  }

  recBtn.addEventListener("click", async () => {
    if (st.rec) {
      const r = st.rec;
      st.rec = null;
      recBtn.textContent = "● 録音する";
      useAudio(await r.stop());
      return;
    }
    try {
      const r = await startRecording(8);
      st.rec = r;
      recBtn.textContent = "■ とめる";
      voiceInfo.textContent = "録音中…（8秒で自動でとまります）";
      r.done.then((blob) => {
        if (st.rec !== r) return;
        st.rec = null;
        recBtn.textContent = "● 録音する";
        useAudio(blob);
      });
    } catch (err) {
      voiceInfo.textContent = /denied|NotAllowed/i.test(String(err && (err.name || err.message)))
        ? "マイクが許可されていません。端末の設定で、このアプリのマイクを許可してください"
        : (err.message || "録音できませんでした");
    }
  });
  fileIn.addEventListener("change", () => {
    const f = fileIn.files && fileIn.files[0];
    fileIn.value = "";
    if (f) useAudio(f);
  });
  playBtn.addEventListener("click", () => { if (st.voiceBuffer) playBuffer(st.voiceBuffer); });

  EMOJIS.forEach((item) => {
    grid.append(h("button", {
      type: "button", class: "emoji-btn", "aria-label": item.n, "aria-pressed": "false", "data-e": item.e,
      onclick: () => {
        const i = st.picks.findIndex((p) => p.e === item.e);
        if (i >= 0) st.picks.splice(i, 1);
        else if (st.picks.length < 3) st.picks.push(item);
        else return toast("絵文字は3つまでです");
        st.colors = renderEmojiAura(canvas, st.picks, st.seed);
        sync();
      },
    }, item.e));
  });

  tabDraw.addEventListener("click", () => { if (st.mode !== "draw") setMode("draw"); });
  tabEmoji.addEventListener("click", () => { if (st.mode !== "emoji") setMode("emoji"); });
  tabVoice.addEventListener("click", () => { if (st.mode !== "voice") setMode("voice"); });
  redoBtn.addEventListener("click", () => {
    if (st.mode === "draw") {
      editor.reset();
      st.colors = [];
    } else if (st.mode === "emoji") {
      st.seed = Math.floor(Math.random() * 1e9);
      st.colors = renderEmojiAura(canvas, st.picks, st.seed);
    } else {
      stopRec();
      st.voice = null;
      editor.reset();
      st.colors = [];
      playBtn.hidden = true;
      voiceInfo.textContent = "";
    }
    sync();
  });

  sendBtn.addEventListener("click", async () => {
    if (!st.colors.length) return;
    stopRec();
    sendBtn.disabled = true;
    redoBtn.disabled = true;
    try {
      const blob = await canvasBlob(canvas, "image/jpeg", 0.9);
      if (t.kind === "dm") {
        const path = `${t.conv.id}/${newId()}.jpg`;
        const up = await supabase.storage.from("chat").upload(path, blob, { contentType: "image/jpeg" });
        if (up.error) throw up.error;
        const { data, error } = await supabase
          .from("messages")
          .insert({ conversation_id: t.conv.id, sender_id: S.me.id, kind: "image", file_path: path, body: "aura" })
          .select()
          .single();
        if (error) throw error;
        onNewMessage(data);
      } else {
        const path = await uploadMedia(blob, "jpg", "image/jpeg");
        await createPost({ kind: "aura", file_path: path, body: caption.value.trim(), tag: "きもち", club_id: t.club });
      }
      if (ring.checked) await applyRingColors(st.colors);
      location.hash = t.back;
    } catch (err) {
      toast("送れませんでした: " + jpError(err));
      sendBtn.disabled = false;
      redoBtn.disabled = false;
    }
  });

  setScreen(h("div", { class: "screen" },
    h("div", { class: "topbar" },
      iconBtn("とじる", ICON.back, () => { stopRec(); location.hash = t.back; }),
      h("h2", {}, "今日のイメージ")),
    h("div", { class: "aura-body" },
      h("div", { class: "seg" }, tabDraw, tabEmoji, tabVoice),
      hint,
      h("div", { class: "aura-wrap" }, canvas),
      voiceBox,
      chips,
      grid,
      caption,
      h("label", { class: "check" }, ring, h("span", {}, "アイコンの縁も、今日の色にする"))),
    h("div", { class: "aura-actions" }, redoBtn, sendBtn)));
  sync();
}

/* ---------- Netlify のバッジと重ならないようにする ---------- */
// 無料プランでは、画面の右下に「Powered by Netlify」のバッジが出る。
// バッジがあるあいだだけ、アプリの下にその分のすき間をあけて、タブや入力欄と重ならないようにする。
function watchHostBadge() {
  const root = document.documentElement;
  const update = () => {
    const el = document.getElementById("nl-badge-frame");
    const r = el ? el.getBoundingClientRect() : null;
    const visible = r && r.height > 0 && r.width > 0 && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden";
    const space = visible ? Math.max(0, Math.round(window.innerHeight - r.top)) : 0;
    root.style.setProperty("--host-badge-space", space + "px");
  };
  new MutationObserver(update).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden"] });
  window.addEventListener("resize", update);
  update();
}

watchHostBadge();
boot();
