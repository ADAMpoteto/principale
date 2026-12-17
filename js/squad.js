/* 選手・スタッフ一覧（共通の部品も） */

/* キャプテン・副キャプテン（選手推移シートの役職。シーズン未選択なら最新シーズン） */
function capRole(name, se) { se = se || D.seasonList[0]; const x = (D.capRows || []).find(r => r.se === se && same(r.name, name)); return !x ? "" : /副/.test(x.r) ? "副キャプテン" : "キャプテン"; }
const capTag = (name, se, cls) => { const r = capRole(name, se); return r ? `<span class="${cls} ${r === "キャプテン" ? "c1" : "c2"}">${r}</span>` : ""; };

const POSCAT = p => /GK/.test(p) ? "GK" : /(CB|LB|RB|WB|SW)/.test(p) ? "DF" : /(ST|CF|LW|RW|LF|RF|LS|RS)/.test(p) ? "FW" : p ? "MF" : "他";
/* 選手カードの成績：出場（うち途中出場）・得点・アシスト。GKは先発（途中出場）・クリーンシート */
const sqStats = L => `<div class="sq-st">${L.map(([v, sub, k]) => `<span><b>${v}${sub ? `<i>${sub}</i>` : ""}</b><em>${k}</em></span>`).join("")}</div>`;
function vSquad() {
  const s = ST.season, P = playerAgg(ofSeason(s)), byN = {}; P.forEach(p => byN[nameKey(p.name)] = p);
  let list = D.players.filter(p => !gone(p));
  if (!list.length) list = P.map(p => ({ name: p.name, pos: p.pos || "", status: "在籍" }));
  const loan = list.filter(onLoan); list = list.filter(p => !onLoan(p));
  const G = { GK: [], DF: [], MF: [], FW: [], 他: [] };
  list.forEach(p => G[POSCAT(p.pos)].push(p));
  const lbl = { GK: ["GK", "ゴールキーパー"], DF: ["DF", "ディフェンダー"], MF: ["MF", "ミッドフィルダー"], FW: ["FW", "フォワード"], 他: ["OTHERS", "その他"] };
  /* 今いるクラブ（レンタル先・移籍先）：エンブレム＋クラブ名＋リーグ */
  /* 紺のバーに、相手クラブのチームカラーの帯・英字ラベル・クラブ名・リーグ・エンブレム */
  const clubBox = (lab, c, sub) => { const col = (hexRGB(clubInfo(c).color) && clubInfo(c).color) || "#7cc0e8";
    return `<div class="sq-club" style="--cc:${esc(col)}"><span class="sq-c-t"><em>${lab}</em><b>${esc(c || "")}</b>${sub ? `<small>${sub}</small>` : ""}</span>${c ? `<span class="sq-c-l">${logo(c)}</span>` : ""}</div>`; };
  const lgOf = c => { const x = clubInfo(c); return esc(x.league || x.country || ""); };
  /* レンタル期間：開始日（なければ日付）から契約の月数ぶん。例 2027.1.1〜2027.6.30 */
  const loanTerm = name => { const t = D.trans.filter(x => same(x.name, name) && x.kind === "レンタル移籍").pop(), st = t && (t.start || t.date); if (!st) return "";
    const ed = t.months ? new Date(st.getFullYear(), st.getMonth() + t.months, st.getDate() - 1) : null, f = d => `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
    return `<div class="sq-per"><span>レンタル期間</span><b>${f(st)}〜${ed ? f(ed) : ""}</b></div>`; };
  const card = (p, isLoan) => { const a = byN[nameKey(p.name)] || {}, lc = isLoan ? loanClub(p.name) : "", ls = isLoan ? D.loans.filter(x => same(x.name, p.name) && (!s || x.season === s)).pop() : null;
    return `<a class="pcard${isLoan ? " loan" : ""}" href="#/player/${pslug(p.name)}">
      <div class="ph-wrap">${p.no != null && !isLoan ? `<span class="no">${p.no}</span>` : ""}${isYouth(p) ? `<span class="acad">ACADEMY</span>` : ""}${face(p.name, "", null, true)}<span class="pos">${esc(p.pos || "")}</span>${isLoan ? "" : `<span class="ph-tags">${injAt(p.name) ? `<span class="injb">${ICON_INJ}負傷中</span>` : ""}${capTag(p.name, s, "cap-tag")}</span>`}</div>
      <div class="info"><b>${flag(p.nat)}${esc(p.name)}</b>${isLoan ? (lc ? clubBox("ON LOAN", lc, lgOf(lc)) : `<small>レンタル中</small>`) + loanTerm(p.name) : ""}${isLoan ? (ls ? sqStats([[ls.apps ?? 0, "", "APPS"], [ls.g ?? 0, "", "GOALS"], [ls.a ?? 0, "", "ASSISTS"]]) : "")
        : sqStats([[a.apps || 0, a.apps - a.starts ? `(${a.apps - a.starts})` : "", "APPS"], ...(/GK/.test(p.pos || a.pos || "") ? [[a.cs || 0, "", "CLEAN SHEETS"]] : [[a.g || 0, "", "GOALS"], [a.a || 0, "", "ASSISTS"]])])}</div></a>`; };
  const out = D.players.filter(gone), C = {}; playerAgg(D.played).forEach(p => C[nameKey(p.name)] = p);
  /* 過去に在籍した選手：在籍期間・移籍先と、Principaleでの通算成績 */
  const outCard = p => { const a = C[nameKey(p.name)] || {}, t = D.trans.filter(x => same(x.name, p.name) && isLeave(x.kind)).pop() || {};
    const per = [p.joined, t.season].filter(Boolean), pt = per.length === 2 && per[0] !== per[1] ? per.join("–") : per[0] || "";
    /* 移籍後の成績（選手推移シートに入れた分の合計） */
    const af = D.loans.filter(x => x.perm && same(x.name, p.name)), sm = k => af.reduce((n, x) => n + (x[k] || 0), 0);
    const after = af.length ? `移籍後 ${sm("apps")}試合 ${sm("g")}得点` : "";
    const now = (af.filter(x => x.moved).pop() || {}).club || (t.kind === "退団" ? t.club : "");  /* その後さらに移籍していれば、そのクラブ */
    const dest = now ? clubBox("NOW AT", now, after || lgOf(now))
      : `<div class="sq-club none"><span class="sq-c-t"><em>${t.kind === "引退" ? "RETIRED" : "LEFT"}</em><b>${t.kind === "引退" ? "現役引退" : t.kind === "契約満了" ? "契約満了で退団" : "退団"}</b></span></div>`;
    return `<a class="pcard out" href="#/player/${pslug(p.name)}">
      <div class="ph-wrap">${isYouth(p) ? `<span class="acad">ACADEMY</span>` : ""}${face(p.name, "", null, true)}<span class="pos">${esc(p.pos || "")}</span></div>
      <div class="info"><b>${flag(p.nat)}${esc(p.name)}</b>${pt ? `<small>${esc(pt)}在籍</small>` : ""}${dest}${sqStats([[a.apps || 0, a.apps - a.starts ? `(${a.apps - a.starts})` : "", "APPS"], ...(/GK/.test(p.pos || a.pos || "") ? [[a.cs || 0, "", "CLEAN SHEETS"]] : [[a.g || 0, "", "GOALS"], [a.a || 0, "", "ASSISTS"]])])}</div></a>`; };
  const jl = [["GK", "GK"], ["DF", "DF"], ["MF", "MF"], ["FW", "FW"], ["他", "その他"]].filter(([k]) => G[k].length).map(([k, t]) => [`sq-${k}`, t]);
  if (loan.length) jl.push(["sq-loan", "レンタル"]);
  if (staffList().length) jl.push(["sq-staff", "スタッフ"]);
  if (out.length) jl.push(["sq-out", "OB"]);
  const jump = jl.length > 1 ? `<nav class="sq-jump">${jl.map(([id, t]) => `<button type="button" data-id="${id}" onclick="sqJump('${id}')">${t}</button>`).join("")}</nav>` : "";
  return band("SQUAD", "選手・スタッフ", true) + jump + `<div class="wrap">
    ${["GK", "DF", "MF", "FW", "他"].filter(k => G[k].length).map(k => `<div id="sq-${k}" class="sq-anc"></div>` + sec(lbl[k][0], lbl[k][1]) + `<div class="pgrid">${G[k].sort((a, b) => (a.no ?? 999) - (b.no ?? 999)).map(p => card(p)).join("")}</div>`).join("") || `<div class="panel">${empty("選手情報はまだありません。")}</div>`}
    ${loan.length ? `<div id="sq-loan" class="sq-anc"></div>` + sec("ON LOAN", "レンタル中の選手") + `<div class="pgrid">${loan.map(p => card(p, true)).join("")}</div>` : ""}
    <div id="sq-staff" class="sq-anc"></div>${staffBlock()}
    ${out.length ? `<div id="sq-out" class="sq-anc"></div>` + sec("FORMER PLAYERS", "過去に在籍した選手") + `<p class="sq-note">成績は${esc(clubName())}での公式戦通算</p><div class="pgrid">${out.map(outCard).join("")}</div>` : ""}</div>`;
}

function sqJump(id) { const el = document.getElementById(id); if (!el) return; const top = document.querySelector(".top").offsetHeight + (document.querySelector(".sq-jump")?.offsetHeight || 0) + 8; window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - top, behavior: "smooth" }); }
