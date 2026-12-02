// リラ: 画面(ui.js)と、本物のデータ(Supabase)をつなぐところ
// ui.js は試作版そのまま。ここで「読みこむ(hydrate)」と「変わったところを保存する(sync)」をする。
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY } from "./config.js";

/* global PEOPLE, P, STARS, THREADS, FEED, RECS, DECO, NEWS, MOODS, COLORS, EXS, GENRES, BGS, HANDS, SKINS,
   show, cur, curThread, curStar, badges, bootUI, sheet, closeSheet, h, today, drawTalks */

const $ = (s) => document.querySelector(s);
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
let myId = null;
let booted = false;
const loc = (id) => (id === myId ? "me" : id);
const db = (id) => (id === "me" ? myId : id);
const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(String(s || ""));
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); }));
const dayKey = () => new Date().toDateString();
const sameDay = (iso) => new Date(iso).toDateString() === dayKey();

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("on"), 3200);
}
const jp = (err) => {
  const m = String((err && (err.message || err.error_description)) || err || "");
  if (/Invalid login/i.test(m)) return "メールアドレスかパスワードがちがうようです";
  if (/already registered/i.test(m)) return "このメールアドレスは、もう登録されています";
  if (/Failed to fetch|NetworkError/i.test(m)) return "通信できませんでした。電波をたしかめてね";
  return m || "うまくいきませんでした";
};

/* ------------------------------------------------------------------ */
/* ログイン                                                             */
/* ------------------------------------------------------------------ */

let signup = false;
function showAuth(on) {
  $("#auth").classList.toggle("on", on);
  if (on) $("#loading").classList.add("off");
}
$("#au-switch").addEventListener("click", () => {
  signup = !signup;
  $("#au-name").hidden = !signup;
  $("#au-name").required = signup;
  $("#au-go").textContent = signup ? "はじめる" : "ログイン";
  $("#au-switch").textContent = signup ? "もうアカウントがある人は、こちら" : "はじめての人は、こちら";
  $("#au-pass").autocomplete = signup ? "new-password" : "current-password";
  $("#au-note").textContent = "";
});
$("#authform").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#au-go"), note = $("#au-note");
  btn.disabled = true;
  note.textContent = "";
  try {
    const email = $("#au-mail").value.trim(), password = $("#au-pass").value;
    if (signup) {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name: $("#au-name").value.trim() } } });
      if (error) throw error;
      if (!data.session) note.textContent = "確認メールを送りました。メールのリンクを開いてから、ログインしてね";
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
  } catch (err) {
    note.textContent = jp(err);
  } finally {
    btn.disabled = false;
  }
});

window.lilaLogout = async () => {
  if (!window.confirm("ログアウトしますか？")) return;
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg && (await reg.pushManager.getSubscription());
      if (sub) await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    }
  } catch (_) { /* 通知の登録が消せなくても、ログアウトはする */ }
  await supabase.auth.signOut();
  location.reload();
};

/* ------------------------------------------------------------------ */
/* 通知                                                                 */
/* ------------------------------------------------------------------ */

const b64 = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4); return Uint8Array.from(atob((s + p).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)); };
async function saveSub(sub) {
  const j = sub.toJSON();
  await supabase.from("push_subscriptions").upsert({ user_id: myId, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: "endpoint" });
}
window.lilaPush = async () => {
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      return toast(/iPhone|iPad/.test(navigator.userAgent) ? "iPhoneでは、ホーム画面に追加してから開いてね" : "この端末では通知が使えません");
    }
    if ((await Notification.requestPermission()) !== "granted") return toast("通知が許可されませんでした");
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC_KEY) }));
    await saveSub(sub);
    toast("通知をオンにしました");
  } catch (err) {
    toast("通知をオンにできませんでした: " + jp(err));
  }
};
async function syncPush() {
  try {
    if (!("serviceWorker" in navigator) || !("Notification" in window) || Notification.permission !== "granted") return;
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await saveSub(sub);
  } catch (_) { /* つぎの起動でもう一度ためす */ }
}

/* ------------------------------------------------------------------ */
/* 星あつめ                                                             */
/* ------------------------------------------------------------------ */

window.LILA_PTS = 0;
window.lilaPoint = async (kind, ref, amount = 1) => {
  try {
    if (!myId) return;
    const before = levelOf(window.LILA_PTS);
    const { data, error } = await supabase.from("star_points")
      .upsert({ user_id: myId, kind, ref: String(ref).slice(0, 80), amount }, { onConflict: "user_id,kind,ref", ignoreDuplicates: true }).select();
    if (error || !data || !data.length) return;
    window.LILA_PTS += amount;
    P("me").pts = window.LILA_PTS;
    const after = levelOf(window.LILA_PTS);
    if (after > before) toast(`レベルアップ！ Lv${after}「${titleOf(after)}」`);
  } catch (_) { /* 星が記録できなくても、ほかは動く */ }
};
const point = window.lilaPoint;
/* global LVT, titleOf */
const levelOf = (n) => Math.max(1, LVT.filter((x) => x <= n).length);

/* ------------------------------------------------------------------ */
/* こえの録音                                                           */
/* ------------------------------------------------------------------ */

window.lilaRecord = async (done) => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return toast("この端末では、録音が使えません");
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    return toast("マイクが使えませんでした。端末の設定で、マイクを許可してね");
  }
  const rec = new MediaRecorder(stream), chunks = [];
  let cancelled = false;
  rec.addEventListener("dataavailable", (e) => { if (e.data && e.data.size) chunks.push(e.data); });
  rec.addEventListener("stop", () => {
    stream.getTracks().forEach((t) => t.stop());
    clearTimeout(timer);
    closeSheet();
    if (cancelled) return;
    const blob = new Blob(chunks, { type: rec.mimeType || "audio/mp4" });
    if (blob.size < 800) return toast("うまく録れませんでした。もういちど、ためしてね");
    done(URL.createObjectURL(blob));
  });
  rec.start();
  const timer = setTimeout(() => { if (rec.state === "recording") rec.stop(); }, 30000);
  sheet(h("div", { class: "center" },
    h("h2", { style: "margin:0;color:var(--purple);font-size:17px" }, "● 録音しているよ"),
    h("p", { style: "font-size:12px" }, "30秒まで。おわったら「とめる」をおしてね"),
    h("div", { style: "display:flex;gap:8px;justify-content:center;margin-top:12px" },
      h("button", { class: "btn ghost", onclick: () => { cancelled = true; if (rec.state === "recording") rec.stop(); } }, "やめる"),
      h("button", { class: "btn", onclick: () => { if (rec.state === "recording") rec.stop(); } }, "■ とめる"))));
};

/* ------------------------------------------------------------------ */
/* ファイル(写真・おえかき・こえ)                                        */
/* ------------------------------------------------------------------ */

async function blobOf(url) {
  return await (await fetch(url)).blob();
}
// 写真は、長いほうを1600pxまでにちぢめる
async function shrink(blob) {
  try {
    const bmp = await createImageBitmap(blob);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement("canvas");
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
    return await new Promise((res) => cv.toBlob((b) => res(b || blob), "image/jpeg", 0.86));
  } catch (_) {
    return blob;
  }
}
const extOf = (type) => (/png/.test(type) ? "png" : /jpe?g/.test(type) ? "jpg" : /webm/.test(type) ? "webm" : /ogg/.test(type) ? "ogg" : /mp4|m4a|aac/.test(type) ? "m4a" : "bin");
// m.t / m.v から、送るファイルを用意して保存場所に置く。返すのは path
async function upload(m, bucket, folder) {
  const src = m.t === "voice" ? m.v && m.v.url : m.v;
  let blob = await blobOf(src);
  if (m.t === "photo") blob = await shrink(blob);
  const type = blob.type || (m.t === "voice" ? "audio/mp4" : "image/png");
  const path = `${folder}/${uuid()}.${extOf(type)}`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: type });
  if (error) throw error;
  return path;
}
async function signMany(bucket, paths) {
  const out = {};
  const list = [...new Set(paths.filter(Boolean))];
  for (let i = 0; i < list.length; i += 80) {
    const { data } = await supabase.storage.from(bucket).createSignedUrls(list.slice(i, i + 80), 86400);
    (data || []).forEach((d) => { if (d && d.signedUrl) out[d.path] = d.signedUrl; });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* データの形をそろえる                                                  */
/* ------------------------------------------------------------------ */

function hash(str) {
  let x = 2166136261;
  for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); }
  return () => { x = Math.imul(x ^ (x >>> 15), 2246822507) ^ 0x9e3779b9; return (x >>> 0) / 4294967296; };
}
const num = (v, min, max, d) => (Number.isInteger(v) && v >= min && v <= max ? v : d);

function personOf(row, pts) {
  const L = row.look && typeof row.look === "object" ? row.look : {};
  const T = row.today && typeof row.today === "object" ? row.today : {};
  const r = hash(row.id);
  const skins = Object.keys(SKINS);
  const auto = { skin: skins[Math.floor(r() * skins.length)], h: 1 + Math.floor(r() * 36), b: 1 + Math.floor(r() * 24), ufo: 1 + Math.floor(r() * 24) };
  const ex = typeof L.ex === "number" ? (EXS[L.ex - 1] || [""])[0] : (EXS.some((e) => e[0] === L.ex) ? L.ex : "");
  const fav = num(parseInt(row.fav_color, 10), 1, COLORS.length, 0);
  const extras = Array.isArray(row.extras) ? row.extras : [];
  const mood = T.mood || T.mark;
  return {
    id: loc(row.id), name: row.name || "ななし",
    skin: SKINS[L.skin] ? L.skin : auto.skin, h: num(L.h, 1, 48, auto.h), b: num(L.b, 1, 36, auto.b), ufo: num(L.ufo, 1, 36, auto.ufo),
    ex, hand: HANDS.includes(L.hand) ? L.hand : 0, back: num(L.back, 1, 48, 0),
    color: num(T.color, 1, COLORS.length, fav || 1 + Math.floor(r() * 16)), mood: MOODS.some((m) => m[0] === mood) ? mood : "poka",
    word: typeof T.word === "string" ? T.word : "", sound: num(T.sound, 0, 15, 0), todayD: T.d || "",
    fav: fav || undefined,
    likes: Array.isArray(row.likes) ? row.likes.join("・") : "", wish: row.dream || "",
    intro: row.intro || "", now: row.doing || "", together: row.together || "", wantf: row.want_friend || "",
    hobby: (extras.find((x) => x && x.label === "すきなこと") || {}).value || "",
    pts: pts || 0,
  };
}
function meRow() {
  const me = P("me");
  return {
    name: (me.name || "").trim() || "ななし",
    look: { skin: me.skin, h: me.h, b: me.b, ufo: me.ufo, ex: me.ex || "", hand: me.hand || 0, back: me.back || 0 },
    today: { d: me.todayD || "", word: me.word || "", color: me.color, mood: me.mood, mark: me.mood, sound: me.sound || 0 },
    intro: me.intro || "", doing: me.now || "", together: me.together || "", want_friend: me.wantf || "", dream: me.wish || "",
    likes: String(me.likes || "").split(/[・、,，]/).map((s) => s.trim()).filter(Boolean).slice(0, 12),
    fav_color: me.fav ? String(me.fav) : "",
    extras: me.hobby ? [{ label: "すきなこと", value: me.hobby }] : [],
  };
}

const GKEYS = () => GENRES.map((g) => g[0]).filter((k) => k !== "all");
const BGK = () => BGS.map((b) => b[0]);
function starOf(c, members, progress, seeds) {
  const X = c.questions && !Array.isArray(c.questions) && typeof c.questions === "object" ? c.questions : {};
  const mem = members.filter((m) => m.club_id === c.id);
  const ids = mem.map((m) => loc(m.user_id));
  if (ids.includes("me")) { ids.splice(ids.indexOf("me"), 1); ids.unshift("me"); }
  const prog = progress.filter((p) => p.club_id === c.id);
  const stamps = prog.length;
  const owner = mem.find((m) => m.role === "owner");
  return {
    id: c.id, name: c.name, th: num(c.theme, 0, 12, 0), lv: Math.max(1, Math.min(10, 1 + Math.floor(stamps / 6))),
    bg: BGK().includes(c.bg) ? c.bg : BGK()[0], hue: num(X.hue, 0, 20, 0), mem: ids,
    owner: owner ? loc(owner.user_id) : (c.created_by ? loc(c.created_by) : null), subs: mem.filter((m) => m.role === "sub").map((m) => loc(m.user_id)),
    q: Array.isArray(X.q) && X.q.length === 2 ? X.q : undefined,
    genre: GKEYS().includes(c.genre) ? c.genre : "body",
    about: c.about || c.description || "これからみんなでつくる星", welcome: X.welcome || "きょうみがある人ならだれでも", promise: X.promise || "やさしいきもちで",
    wish: c.goal || "これからみんなで決める", act: X.act || "きょうもたのしんだよ",
    stamps, today: [...new Set(prog.filter((p) => sameDay(p.created_at)).map((p) => loc(p.user_id)))],
    stampDay: prog.some((p) => p.user_id === myId && sameDay(p.created_at)) ? today() : null,
    seeds: seeds.filter((s) => s.club_id === c.id).map((s) => ({
      id: s.id, t: s.title, n: s.note || "", by: loc(s.user_id),
      mem: (Array.isArray(s.joiners) ? s.joiners : [s.user_id]).map(loc), stage: num(s.stage, 0, 3, s.done ? 3 : 0),
    })),
    rest: !!X.rest,
  };
}
const starAdminRow = (s) => ({
  name: s.name, theme: s.th || 0, bg: s.bg, about: s.about || "", goal: s.wish || "", genre: s.genre || "",
  deco: (DECO[s.id] || []).map((d) => ({ k: d.k, i: d.i, x: Math.round(d.x * 10) / 10, y: Math.round(d.y * 10) / 10 })),
  questions: { q: s.q || null, hue: s.hue || 0, welcome: s.welcome || "", promise: s.promise || "", act: s.act || "", rest: !!s.rest },
});
function decoOf(c) {
  return (Array.isArray(c.deco) ? c.deco : []).map((d) => {
    if (!d || typeof d !== "object") return null;
    let k = d.k, i = d.i;
    const m = /^(dc|an|pl)(\d\d)$/.exec(d.a || "");
    if (m) { k = m[1]; i = +m[2]; }
    if (!["dc", "an", "pl"].includes(k) || !(i >= 1 && i <= 16)) return null;
    return { k, i, x: Math.max(2, Math.min(98, +d.x || 50)), y: Math.max(2, Math.min(98, +d.y || 62)) };
  }).filter(Boolean);
}

// メッセージ(おはなし・星のおはなし・つぶやき)を、画面の形に
function msgOf(row, urls, opt) {
  const f = loc(row.sender_id || row.author_id);
  const m = { id: row.id, f, ts: new Date(row.created_at).getTime(), read: false, t: "text", v: row.body || "" };
  const body = row.body || "";
  const kind = row.kind;
  const file = row.file_path ? urls[row.file_path] || "" : "";
  let x;
  if (kind === "stamp" || kind === "sticker") {
    if ((x = /^sp(\d\d)$/.exec(body)) && +x[1] >= 1 && +x[1] <= 16) { m.t = "stamp"; m.v = +x[1]; }
    else if ((x = /^self:([a-z]+)$/.exec(body))) { m.t = "self"; m.v = x[1]; }
    else if ((x = /^color:(\d+)$/.exec(body)) && +x[1] >= 1 && +x[1] <= COLORS.length) { m.t = "color"; m.v = +x[1]; }
    else if (file) { m.t = "photo"; m.v = file; }
    else { m.t = "text"; m.v = "スタンプ"; }
  } else if (kind === "image" || kind === "photo" || kind === "aura" || kind === "draw") {
    m.t = body === "draw" || kind === "draw" ? "draw" : "photo";
    m.v = file;
    if (opt && opt.caption && body && body !== "draw") m.cap = body;
  } else if (kind === "voice") {
    m.t = "voice"; m.v = { c: (PEOPLE.find((p) => p.id === f) || {}).color || 1, url: file };
  } else if (kind === "file") {
    m.t = "text"; m.v = "ファイル";
  }
  return m;
}
// 画面のメッセージを、保存する形に
function rowOf(m, path) {
  if (m.t === "stamp") return { kind: "stamp", body: "sp" + String(m.v).padStart(2, "0") };
  if (m.t === "self") return { kind: "stamp", body: "self:" + m.v };
  if (m.t === "color") return { kind: "stamp", body: "color:" + m.v };
  if (m.t === "photo") return { kind: "image", body: "", file_path: path };
  if (m.t === "draw") return { kind: "image", body: "draw", file_path: path };
  if (m.t === "voice") return { kind: "voice", body: null, file_path: path };
  return { kind: "text", body: String(m.v).slice(0, 2000) };
}
const needsFile = (m) => ["photo", "draw", "voice"].includes(m.t);
function applyReactions(msgs, rows) {
  const by = {};
  rows.forEach((r) => { ((by[r.target_id] = by[r.target_id] || {})[String(r.mark)] = (by[r.target_id][String(r.mark)] || [])).push(loc(r.user_id)); });
  msgs.forEach((m) => { m.re = by[m.id] || null; rxSnap.set(m.id, myMarks(m)); });
}
const myMarks = (m) => Object.keys(m.re || {}).filter((k) => (m.re[k] || []).includes("me")).sort().join(",");

/* ------------------------------------------------------------------ */
/* 読みこむ                                                             */
/* ------------------------------------------------------------------ */

const snap = { me: "", stars: new Map(), joined: new Set(), subs: new Map(), sp: new Map(), seeds: new Map(), reqOut: new Set(), readAt: new Map() };
const rxSnap = new Map();
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const ok = (res) => { if (res.error) throw res.error; return res.data || []; };

async function hydrate() {
  const [profiles, points, friends, clubs, members, progress, seeds, board, myConvs] = await Promise.all([
    supabase.from("profiles").select("*").then(ok),
    supabase.from("star_points").select("user_id, amount").limit(50000).then(ok),
    supabase.from("friendships").select("*").limit(2000).then(ok),
    supabase.from("clubs").select("*").order("created_at").then(ok),
    supabase.from("club_members").select("club_id, user_id, role, answers, joined_at").order("joined_at").then(ok),
    supabase.from("club_progress").select("club_id, user_id, created_at").limit(20000).then(ok),
    supabase.from("club_seeds").select("*").order("created_at").then(ok),
    supabase.from("club_board").select("*").order("created_at", { ascending: false }).limit(500).then(ok),
    supabase.from("conversation_members").select("conversation_id, last_read_at, conversations(id, kind, title, created_at)").eq("user_id", myId).then(ok),
  ]);
  const convIds = myConvs.map((c) => c.conversation_id);
  const myClubIds = members.filter((m) => m.user_id === myId).map((m) => m.club_id);
  const [convMembers, msgLists, clubMsgLists, posts] = await Promise.all([
    convIds.length ? supabase.from("conversation_members").select("conversation_id, user_id, last_read_at").in("conversation_id", convIds).then(ok) : [],
    Promise.all(convIds.map((id) => supabase.from("messages").select("*").eq("conversation_id", id).order("created_at", { ascending: false }).limit(80).then(ok))),
    Promise.all(myClubIds.map((id) => supabase.from("club_messages").select("*").eq("club_id", id).order("created_at", { ascending: false }).limit(80).then(ok))),
    supabase.from("posts").select("*").order("created_at", { ascending: false }).limit(80).then(ok),
  ]);
  const allMsgs = msgLists.flat(), allClubMsgs = clubMsgLists.flat();
  const [chatUrls, mediaUrls, rx1, rx2, rx3] = await Promise.all([
    signMany("chat", allMsgs.map((m) => m.file_path)),
    signMany("media", [...allClubMsgs.map((m) => m.file_path), ...posts.map((p) => p.file_path), ...board.map((b) => b.file_path)]),
    Promise.all(chunk(allMsgs.map((m) => m.id), 150).map((ids) => supabase.from("reactions").select("target_id, user_id, mark").eq("target_type", "message").in("target_id", ids).then(ok))).then((a) => a.flat()),
    Promise.all(chunk(allClubMsgs.map((m) => m.id), 150).map((ids) => supabase.from("reactions").select("target_id, user_id, mark").eq("target_type", "club_message").in("target_id", ids).then(ok))).then((a) => a.flat()),
    Promise.all(chunk(posts.map((m) => m.id), 150).map((ids) => supabase.from("reactions").select("target_id, user_id, mark").eq("target_type", "post").in("target_id", ids).then(ok))).then((a) => a.flat()),
  ]);

  // ひと
  const ptsBy = {};
  points.forEach((p) => { ptsBy[p.user_id] = (ptsBy[p.user_id] || 0) + (p.amount || 0); });
  window.LILA_PTS = ptsBy[myId] || 0;
  const keep = P("me");
  const people = profiles.map((r) => personOf(r, ptsBy[r.id]));
  const meNew = people.find((p) => p.id === "me");
  if (!meNew) throw new Error("プロフィールが見つかりませんでした");
  const meRowDb = profiles.find((r) => r.id === myId);
  const L = meRowDb.look && typeof meRowDb.look === "object" ? meRowDb.look : {};
  if (!L.h) Object.assign(meNew, { skin: "c", h: 1, b: 1, ufo: 1 }); // まだきせかえていない人は、はじめの見た目
  Object.assign(meNew, { days: keep.days || 0, lvTest: 0, picks: 0, pressed: 0, reqMsg: {}, sp: {} });
  members.filter((m) => m.user_id === myId).forEach((m) => { if (m.answers && typeof m.answers === "object" && (m.answers.why || m.answers.ideal)) meNew.sp[m.club_id] = { why: m.answers.why || "", ideal: m.answers.ideal || "" }; });
  // ともだち
  const acc = friends.filter((f) => f.status === "accepted").map((f) => loc(f.from_id === myId ? f.to_id : f.from_id));
  meNew.reqOut = friends.filter((f) => f.status === "pending" && f.from_id === myId).map((f) => f.to_id);
  PEOPLE.splice(0, PEOPLE.length, meNew, ...people.filter((p) => p.id !== "me"));
  window.LILA_ANSWERS = {};
  members.forEach((m) => { if (m.answers && typeof m.answers === "object") (window.LILA_ANSWERS[m.club_id] = window.LILA_ANSWERS[m.club_id] || {})[loc(m.user_id)] = m.answers; });

  // 星
  STARS = clubs.map((c) => starOf(c, members, progress, seeds));
  Object.keys(RECS).forEach((k) => delete RECS[k]);
  const dec = {};
  clubs.forEach((c) => {
    dec[c.id] = decoOf(c);
    RECS[c.id] = board.filter((b) => b.club_id === c.id).map((b) => ({
      id: b.id, k: b.kind === "album" ? "photo" : b.kind === "map" ? "place" : b.kind, t: b.title || "しゃしん", n: b.body || "", by: loc(b.user_id), ph: b.file_path ? mediaUrls[b.file_path] || null : null,
    }));
  });
  DECO = dec;

  // おはなし
  const threads = [];
  myConvs.forEach((mc) => {
    const c = mc.conversations;
    if (!c) return;
    const mem = convMembers.filter((m) => m.conversation_id === c.id);
    const who = mem.filter((m) => m.user_id !== myId).map((m) => m.user_id).filter((id) => PEOPLE.some((p) => p.id === id));
    if (!who.length) return;
    const rows = allMsgs.filter((m) => m.conversation_id === c.id).reverse();
    const msgs = rows.map((r) => msgOf(r, chatUrls));
    const otherRead = mem.filter((m) => m.user_id !== myId && m.last_read_at).map((m) => new Date(m.last_read_at).getTime());
    msgs.forEach((m, i) => {
      if (m.f === "me") m.read = otherRead.some((t) => t >= m.ts);
      const rp = rows[i].reply_to && msgs.find((x) => x.id === rows[i].reply_to);
      if (rp) m.rp = rp;
    });
    const mine = mc.last_read_at ? new Date(mc.last_read_at).getTime() : null;
    const unread = mine == null ? 0 : msgs.filter((m) => m.f !== "me" && m.ts > mine).length;
    snap.readAt.set(c.id, msgs.length ? msgs[msgs.length - 1].ts : 0);
    threads.push({ id: c.id, cid: c.id, kind: c.kind === "group" ? "group" : "dm", who, name: c.title || "グループ", msgs, unread, made: new Date(c.created_at).getTime() });
  });
  STARS.filter((s) => s.mem.includes("me")).forEach((s) => {
    const rows = allClubMsgs.filter((m) => m.club_id === s.id).reverse();
    const msgs = rows.map((r) => msgOf(r, mediaUrls));
    msgs.forEach((m, i) => { const rp = rows[i].reply_to && msgs.find((x) => x.id === rows[i].reply_to); if (rp) m.rp = rp; m.read = false; });
    let seen = 0;
    try { seen = +localStorage.getItem("lila-seen-" + s.id) || 0; } catch (_) { /* なくても動く */ }
    threads.push({ id: "s-" + s.id, kind: "star", star: s.id, msgs, unread: seen ? msgs.filter((m) => m.f !== "me" && m.ts > seen).length : 0 });
  });
  threads.sort((a, b) => ((b.msgs.length ? b.msgs[b.msgs.length - 1].ts : b.made || 0) - (a.msgs.length ? a.msgs[a.msgs.length - 1].ts : a.made || 0)));
  THREADS = threads;
  // DMのある相手は、ともだちとしてあつかう(前からのおはなしを、つづけられるように)
  meNew.friends = [...new Set([...acc, ...threads.filter((t) => t.kind === "dm").map((t) => t.who[0])])];

  // つぶやき
  const feed = posts.map((p) => msgOf(p, mediaUrls, { caption: true }));
  feed.forEach((m) => { m.read = true; });
  FEED.splice(0, FEED.length, ...feed);
  rxSnap.clear();
  THREADS.filter((t) => t.kind !== "star").forEach((t) => applyReactions(t.msgs, rx1));
  THREADS.filter((t) => t.kind === "star").forEach((t) => applyReactions(t.msgs, rx2));
  applyReactions(FEED, rx3);

  // おしらせ(ともだち申請)
  NEWS = friends.filter((f) => f.status === "pending" && f.to_id === myId && PEOPLE.some((p) => p.id === f.from_id))
    .map((f) => ({ k: "req", from: f.from_id, msg: f.note || "ともだちになりたいです", new: 1, fid: f.id }));
  friends.filter((f) => f.status === "accepted").forEach((f) => point("friend", f.id, 2));

  // いまの状態を「保存ずみ」としておぼえる
  snap.me = JSON.stringify(meRow());
  snap.stars = new Map(STARS.map((s) => [s.id, JSON.stringify(starAdminRow(s))]));
  snap.joined = new Set(STARS.filter((s) => s.mem.includes("me")).map((s) => s.id));
  snap.subs = new Map(STARS.map((s) => [s.id, JSON.stringify(s.subs)]));
  snap.sp = new Map(Object.entries(meNew.sp).map(([k, v]) => [k, JSON.stringify(v)]));
  snap.seeds = new Map(STARS.flatMap((s) => s.seeds.map((x) => [x.id, JSON.stringify([x.stage, x.mem])])));
  snap.reqOut = new Set(meNew.reqOut);
  snap.pressed = new Set(STARS.filter((s) => s.stampDay === today()).map((s) => s.id));
}

/* ------------------------------------------------------------------ */
/* 変わったところを保存する                                              */
/* ------------------------------------------------------------------ */

let syncing = false, dirty = false, syncTimer = null;
window.lilaSync = () => { clearTimeout(syncTimer); syncTimer = setTimeout(runSync, 350); };
async function runSync() {
  if (!booted) return;
  if (syncing) { dirty = true; return; }
  syncing = true;
  try {
    await syncAll();
  } catch (err) {
    console.error(err);
    toast("保存できなかったものがあります: " + jp(err));
  } finally {
    syncing = false;
    if (dirty) { dirty = false; window.lilaSync(); }
  }
}
const must = (res) => { if (res.error) throw res.error; return res.data; };

async function syncAll() {
  const me = P("me");
  // じぶん(きせかえ・今日のきもち・プロフィール)
  const row = meRow(), j = JSON.stringify(row);
  if (j !== snap.me) {
    must(await supabase.from("profiles").update(row).eq("id", myId));
    snap.me = j;
  }
  // 星
  for (const s of STARS.slice()) {
    if (!isUuid(s.id)) {
      if (s.owner !== "me" || s._making) continue;
      s._making = true;
      const a = starAdminRow(s);
      const made = must(await supabase.from("clubs").insert({ ...a, created_by: myId, description: "", goal: a.goal || "これから決める", unit: "回", target: 20 }).select().single());
      const old = s.id;
      THREADS.forEach((t) => { if (t.star === old) { t.star = made.id; t.id = "s-" + made.id; } });
      if (RECS[old]) { RECS[made.id] = RECS[old]; delete RECS[old]; }
      if (DECO[old]) { DECO[made.id] = DECO[old]; delete DECO[old]; }
      s.id = made.id;
      delete s._making;
      snap.joined.add(s.id);
      snap.stars.set(s.id, JSON.stringify(starAdminRow(s)));
      snap.subs.set(s.id, JSON.stringify(s.subs));
      point("make", s.id, 3);
      continue;
    }
    const inNow = s.mem.includes("me"), inBefore = snap.joined.has(s.id);
    if (inNow && !inBefore) {
      must(await supabase.from("club_members").insert({ club_id: s.id, user_id: myId }));
      snap.joined.add(s.id);
      point("join", s.id);
    } else if (!inNow && inBefore) {
      must(await supabase.from("club_members").delete().eq("club_id", s.id).eq("user_id", myId));
      snap.joined.delete(s.id);
      continue;
    }
    if (!inNow) continue;
    const admin = s.owner === "me" || (s.subs || []).includes("me");
    if (admin) {
      const a = JSON.stringify(starAdminRow(s));
      if (a !== snap.stars.get(s.id)) {
        must(await supabase.from("clubs").update(starAdminRow(s)).eq("id", s.id));
        snap.stars.set(s.id, a);
      }
    }
    if (s.owner === "me") {
      const before = JSON.parse(snap.subs.get(s.id) || "[]"), now = s.subs || [];
      for (const id of now.filter((x) => !before.includes(x))) must(await supabase.from("club_members").update({ role: "sub" }).eq("club_id", s.id).eq("user_id", db(id)));
      for (const id of before.filter((x) => !now.includes(x))) must(await supabase.from("club_members").update({ role: "member" }).eq("club_id", s.id).eq("user_id", db(id)));
      snap.subs.set(s.id, JSON.stringify(now));
    }
    // スタンプ(1日1回)
    if (s.stampDay === today() && !snap.pressed.has(s.id)) {
      snap.pressed.add(s.id);
      must(await supabase.from("club_progress").insert({ club_id: s.id, user_id: myId, amount: 1 }));
      point("stamp", s.id + ":" + dayKey());
    }
    // この星でのわたし
    const sp = JSON.stringify((me.sp || {})[s.id] || {});
    if (sp !== (snap.sp.get(s.id) || "{}")) {
      must(await supabase.from("club_members").update({ answers: (me.sp || {})[s.id] || {} }).eq("club_id", s.id).eq("user_id", myId));
      snap.sp.set(s.id, sp);
    }
    // たね
    for (const sd of s.seeds) {
      const joiners = sd.mem.map(db);
      if (!sd.id) {
        if (sd._making || sd.by !== "me") continue;
        sd._making = true;
        const made = must(await supabase.from("club_seeds").insert({ club_id: s.id, user_id: myId, title: sd.t, note: sd.n || "", joiners, stage: sd.stage || 0 }).select().single());
        sd.id = made.id;
        delete sd._making;
        snap.seeds.set(sd.id, JSON.stringify([sd.stage, sd.mem]));
        point("seed", sd.id, 2);
      } else {
        const now = JSON.stringify([sd.stage, sd.mem]);
        if (now !== snap.seeds.get(sd.id)) {
          must(await supabase.from("club_seeds").update({ stage: sd.stage, joiners, done: sd.stage === 3 }).eq("id", sd.id));
          snap.seeds.set(sd.id, now);
        }
      }
    }
    // けいじばん
    for (const r of RECS[s.id] || []) {
      if (r.id || r._making || r.by !== "me") continue;
      r._making = true;
      const path = r.ph ? await upload({ t: "photo", v: r.ph }, "media", myId) : null;
      const made = must(await supabase.from("club_board").insert({ club_id: s.id, user_id: myId, kind: r.k, title: r.t || "", body: r.n || "", file_path: path }).select().single());
      r.id = made.id;
      delete r._making;
      point("board", r.id);
    }
  }
  // おはなし
  for (const t of THREADS.slice()) {
    const fresh = t.msgs.filter((m) => !m.id && m.f === "me" && !m._sending);
    if (fresh.length && t.kind !== "star" && !t.cid) {
      if (t._making) continue;
      t._making = true;
      t.cid = t.kind === "dm"
        ? must(await supabase.rpc("start_dm", { other: t.who[0] }))
        : must(await supabase.rpc("create_group", { title: t.name || "", members: t.who }));
      t.id = t.cid;
      delete t._making;
    }
    for (const m of fresh) {
      m._sending = true;
      try {
        let made;
        if (t.kind === "star") {
          const path = needsFile(m) ? await upload(m, "media", myId) : null;
          made = must(await supabase.from("club_messages").insert({ club_id: t.star, sender_id: myId, ...rowOf(m, path), reply_to: m.rp && m.rp.id ? m.rp.id : null }).select().single());
        } else {
          const path = needsFile(m) ? await upload(m, "chat", t.cid) : null;
          made = must(await supabase.from("messages").insert({ conversation_id: t.cid, sender_id: myId, ...rowOf(m, path), reply_to: m.rp && m.rp.id ? m.rp.id : null }).select().single());
          point("talk", t.cid);
        }
        m.id = made.id;
        m.ts = new Date(made.created_at).getTime();
        rxSnap.set(m.id, myMarks(m));
        point("send", m.id);
      } catch (err) {
        t.msgs.splice(t.msgs.indexOf(m), 1); // 送れなかったものは、画面からもどす
        window.lilaRepaint && window.lilaRepaint();
        throw err;
      } finally {
        delete m._sending;
      }
    }
    await syncReactions(t.msgs, t.kind === "star" ? "club_message" : "message");
    // 読んだしるし
    if (t.unread === 0 && t.msgs.length) {
      const last = t.msgs[t.msgs.length - 1].ts;
      if (t.kind === "star") {
        try { localStorage.setItem("lila-seen-" + t.star, String(last)); } catch (_) { /* なくても動く */ }
      } else if (t.cid && (snap.readAt.get(t.cid) || 0) < last || (t.cid && !snap.readDone)) {
        snap.readAt.set(t.cid, last);
        supabase.from("conversation_members").update({ last_read_at: new Date().toISOString() }).eq("conversation_id", t.cid).eq("user_id", myId).then(() => {}, () => {});
      }
    }
  }
  snap.readDone = true;
  // つぶやき
  for (const m of FEED.filter((x) => !x.id && x.f === "me" && !x._sending)) {
    m._sending = true;
    try {
      const path = needsFile(m) ? await upload(m, "media", myId) : null;
      const r = rowOf(m, path);
      const post = r.kind === "stamp" ? { kind: "sticker", body: r.body } : r.kind === "image" ? { kind: m.t === "draw" ? "draw" : "photo", body: "", file_path: path } : r.kind === "voice" ? { kind: "voice", body: "", file_path: path } : { kind: "text", body: r.body };
      const made = must(await supabase.from("posts").insert({ author_id: myId, ...post }).select().single());
      m.id = made.id;
      m.ts = new Date(made.created_at).getTime();
      m.read = true;
      rxSnap.set(m.id, myMarks(m));
      point("post", m.id);
    } catch (err) {
      FEED.splice(FEED.indexOf(m), 1);
      window.lilaRepaint && window.lilaRepaint();
      throw err;
    } finally {
      delete m._sending;
    }
  }
  await syncReactions(FEED, "post");
  // ともだち申請
  for (const id of me.reqOut.filter((x) => !snap.reqOut.has(x))) {
    snap.reqOut.add(id);
    must(await supabase.from("friendships").insert({ from_id: myId, to_id: id, note: ((me.reqMsg || {})[id] || "").slice(0, 200) }));
  }
  for (const n of NEWS.filter((x) => x.k === "req" && x.done && x.fid && !x._saved)) {
    n._saved = true;
    must(await supabase.from("friendships").update({ status: "accepted" }).eq("id", n.fid));
    point("friend", n.fid, 2);
  }
}
async function syncReactions(msgs, type) {
  for (const m of msgs) {
    if (!m.id) continue;
    const now = myMarks(m), before = rxSnap.get(m.id) || "";
    if (now === before) continue;
    rxSnap.set(m.id, now);
    const a = now ? now.split(",") : [], b = before ? before.split(",") : [];
    for (const k of a.filter((x) => !b.includes(x))) {
      must(await supabase.from("reactions").insert({ target_type: type, target_id: m.id, user_id: myId, mark: +k }));
      point("react", m.id + ":" + k);
    }
    for (const k of b.filter((x) => !a.includes(x))) must(await supabase.from("reactions").delete().eq("target_type", type).eq("target_id", m.id).eq("user_id", myId).eq("mark", +k));
  }
}

/* ------------------------------------------------------------------ */
/* あたらしく届いたもの                                                  */
/* ------------------------------------------------------------------ */

async function onIncoming(row, isClub) {
  if (row.sender_id === myId) return;
  const t = isClub ? THREADS.find((x) => x.star === row.club_id) : THREADS.find((x) => x.cid === row.conversation_id);
  if (!t) return refresh(); // 知らないおはなしが始まった
  if (t.msgs.some((m) => m.id === row.id)) return;
  const urls = row.file_path ? await signMany(isClub ? "media" : "chat", [row.file_path]) : {};
  const m = msgOf(row, urls);
  if (row.reply_to) { const rp = t.msgs.find((x) => x.id === row.reply_to); if (rp) m.rp = rp; }
  t.msgs.push(m);
  const viewing = cur === "chat" && curThread === t || (cur === "star" && isClub && curStar && curStar.id === t.star);
  if (viewing && document.visibilityState === "visible") { t.unread = 0; window.lilaRepaint && window.lilaRepaint(); window.lilaSync(); }
  else t.unread = (t.unread || 0) + 1;
  THREADS.splice(THREADS.indexOf(t), 1);
  THREADS.unshift(t);
  if (cur === "talks") drawTalks();
  badges();
}
function listen() {
  supabase.channel("lila-in")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (p) => onIncoming(p.new, false))
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "club_messages" }, (p) => onIncoming(p.new, true))
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "friendships" }, () => refresh())
    .subscribe();
}
// ぜんぶ読みなおす(おちついているときだけ)
let refreshing = false;
async function refresh() {
  if (!booted || refreshing || syncing) return;
  const busy = cur === "chat" || cur === "feed" || cur === "closet" || cur === "prof" || $("#sheet").classList.contains("on") || (cur === "star" && document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName));
  refreshing = true;
  try {
    const threadId = curThread && curThread.id, starId = curStar && curStar.id;
    if (busy) return;
    await hydrate();
    if (threadId) curThread = THREADS.find((t) => t.id === threadId) || curThread;
    if (starId) curStar = STARS.find((s) => s.id === starId) || curStar;
    show(cur);
  } catch (_) { /* つぎの機会にもう一度 */ } finally {
    refreshing = false;
  }
}

/* ------------------------------------------------------------------ */
/* 起動                                                                 */
/* ------------------------------------------------------------------ */

async function start() {
  $("#loading").classList.remove("off");
  showAuth(false);
  try {
    await hydrate();
  } catch (err) {
    console.error(err);
    $("#loading").textContent = "読みこめませんでした。ひらきなおしてみてね（" + jp(err) + "）";
    return;
  }
  booted = true;
  $("#loading").classList.add("off");
  bootUI();
  listen();
  syncPush();
  // 画面でなにかしたら、すこしあとに保存する。入力欄は、はなれたときに保存される
  document.addEventListener("click", () => window.lilaSync(), true);
  document.addEventListener("change", () => window.lilaSync(), true);
  setInterval(() => window.lilaSync(), 4000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
supabase.auth.onAuthStateChange((_event, session) => {
  const id = session && session.user ? session.user.id : null;
  if (id === myId) return;
  if (myId && id !== myId) return location.reload();
  myId = id;
  if (id) setTimeout(start, 0);
  else showAuth(true);
});
supabase.auth.getSession().then(({ data }) => { if (!data.session && !myId) showAuth(true); });
