/* 小物（文字・日付・数値）とスプシの読み込み */

/* ---------- 小物 ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const half = s => String(s == null ? "" : s).replace(/[０-９．－，＋％：]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
const F = (o, k) => (o && o[k] != null) ? String(o[k]).trim() : "";
function num(s) { const t = half(s).replace(/[,\s%€¥$円万人]/g, ""); if (t === "") return null; const n = Number(t); return isFinite(n) ? n : null; }
function pDate(s) { const m = half(s).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
const pad = n => String(n).padStart(2, "0");
const dKey = d => d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : "";
const WD = ["日", "月", "火", "水", "木", "金", "土"];
const fmtD = d => d ? `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}` : "";
const fmtMD = d => d ? `${d.getMonth() + 1}/${d.getDate()}` : "";
const fmtDW = d => d ? `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${WD[d.getDay()]}）` : "";
const nameKey = s => String(s || "").replace(/[\s　・.]/g, "").toLowerCase();
const same = (a, b) => nameKey(a) === nameKey(b);
const sum = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0);
const fmtN = (v, d = 0) => v == null || !isFinite(v) ? "-" : Number(v).toLocaleString("ja-JP", { minimumFractionDigits: d, maximumFractionDigits: d });
const empty = msg => `<div class="empty">${esc(msg)}</div>`;
/* 金額：万・億を使う（8万€、130万€、1.2億€）。単位は設定シート「通貨の単位」 */
function money(v) {
  if (v == null) return "";
  const u = D.conf["通貨の単位"] || "€", w = u, a = Math.abs(v);
  const d = x => (Math.round(x * 10) / 10) % 1 ? 1 : 0;
  const s = a >= 1e8 ? fmtN(a / 1e8, d(a / 1e8)) + "億" : a >= 1e4 ? fmtN(a / 1e4, d(a / 1e4)) + "万" : fmtN(a);
  return (v < 0 ? "-" : "") + s + w;
}
const moneyFull = money;
const eurJpy = () => num(D.conf["1ユーロの円"]) || 185;
/* 移籍金の表示：1,100万€（約20.4億円） */
const feeTxt = v => v == null ? "" : `${money(v)}（約${yen(v)}）`;
function yen(v) {
  if (v == null) return "";
  const y = v * eurJpy();
  return y >= 1e8 ? fmtN(y / 1e8, y % 1e8 ? 1 : 0) + "億円" : y >= 1e4 ? fmtN(y / 1e4) + "万円" : fmtN(y) + "円";
}
/* スローガン：前半はベタ、後半は縁取り（「,」「、」で区切る） */
function slogan(t) {
  t = String(t || "").trim(); if (!t) return "";
  let i = t.search(/[,、，]/), a, b;
  if (i >= 0) { a = t.slice(0, i + 1); b = t.slice(i + 1).trim(); } else { const w = t.split(/\s+/); a = w.slice(0, Math.ceil(w.length / 2)).join(" "); b = w.slice(Math.ceil(w.length / 2)).join(" "); }
  return `<span class="slg"><b>${esc(a)}</b>${b ? ` <i>${esc(b)}</i>` : ""}</span>`;
}
/* ゲーム内の今日：設定の「ゲーム内の日付」、なければ記録の中で一番新しい日付 */
let GAME_TODAY = null;
function gameToday() {
  if (GAME_TODAY) return GAME_TODAY;
  const c = typeof D !== "undefined" && D.conf ? pDate(D.conf["ゲーム内の日付"] || "") : null;
  if (c) return GAME_TODAY = c;
  if (typeof D === "undefined" || !D.played) return new Date();
  const ds = [...(D.played || []), ...(D.trans || []), ...(D.growth || []), ...(D.inj || []), ...(D.rumors || []), ...(D.awards || [])].map(x => x.date)  /* ニュースになるデータ全部の一番新しい日付 */.filter(d => d && !isNaN(d));
  return GAME_TODAY = ds.length ? new Date(Math.max(...ds)) : new Date();
}
function age(birth, at) { if (!birth) return null; const t = at || gameToday(); let a = t.getFullYear() - birth.getFullYear(); if (t.getMonth() < birth.getMonth() || (t.getMonth() === birth.getMonth() && t.getDate() < birth.getDate())) a--; return a; }

/* ---------- 読み込み ---------- */
function sheetUrls(key) {
  const [name, gid] = SHEETS[key];
  if (DEMO) return [`demo/${encodeURIComponent(name)}.csv`];
  return [
    `https://docs.google.com/spreadsheets/d/e/${PUB_ID}/pub?gid=${gid}&single=true&output=csv`,
    `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(name)}`
  ];
}
function cleanRows(rows) {
  return (rows || []).map(o => { const n = {}; Object.keys(o).forEach(k => { n[String(k).replace(/^﻿/, "").replace(/\s+/g, "")] = o[k]; }); return n; })
    .filter(o => Object.values(o).some(v => String(v == null ? "" : v).trim() !== ""));
}
async function fetchSheet(key) {
  let last;
  for (const url of sheetUrls(key)) {
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      const text = await r.text();
      if (/^\s*<(!doctype|html)/i.test(text)) throw new Error("HTML");
      return cleanRows(Papa.parse(text, { header: true, skipEmptyLines: "greedy" }).data);
    } catch (e) { last = e; }
  }
  throw last;
}

/* レンタルの終了日：開始日から月数ぶん（前日まで）。FCではシーズン終わり（6/30）か年末（12/31）で終わるので、
   その区切りを過ぎて2か月以内なら区切りの日にそろえる（例：1/31から6ヵ月 → 6/30） */
const loanEnd = (st, m) => { const e = new Date(st.getFullYear(), st.getMonth() + m, st.getDate() - 1);
  for (const b of [new Date(e.getFullYear(), 5, 30), new Date(e.getFullYear(), 11, 31), new Date(e.getFullYear() - 1, 11, 31)])
    if (b <= e && b > st && e - b <= 62 * 864e5) return b;
  return e; };
