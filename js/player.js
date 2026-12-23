/* 選手ページ・スタッフページ */

function vPlayer(name) {
  const p = prof(name) || { name, pos: "" };
  const s = ST.season, Ls = ofSeason(s), all = playerAgg(D.played).find(x => same(x.name, name));
  const a = playerAgg(Ls).find(x => same(x.name, name));
  const G = D.growth.filter(g => same(g.name, name));
  const lastG = G[G.length - 1] || {};
  const lastV = [...G].reverse().find(g => g.value != null) || {};
  const ovr = p.ovr ?? lastG.ovr, pot = p.pot ?? lastG.pot, val = p.value ?? lastV.value;
  const hw = [p.height ? p.height + "cm" : "", p.weight ? p.weight + "kg" : ""].filter(Boolean).join(" / ");
  const info = [["生年月日", p.birth ? `${fmtD(p.birth)}（${age(p.birth)}歳）` : ""], ["出身地", p.pref], ["身長 / 体重", hw], ["利き足", p.foot]].filter(x => x[1]);
  const tiles = a ? [["出場", a.apps, "試合"], ["平均評価", a.rating != null ? fmtN(a.rating, 2) : "-"],
    ...(isGK(a, p) ? [["セーブ率", (r => r != null ? fmtN(r, 1) : "-")(saveRate(a)), "%"], ["クリーンシート", a.cs, "試合"]] : [["得点", a.g], ["アシスト", a.a]])] : [];
  const statCats = a ? pStatCats(a, p) : [];
  const ratings = a ? a.list.filter(x => x.l.rating != null).map(x => ({ m: x.m, r: x.l.rating })) : [];
  const ovrChart = G.length >= 2 ? lineChart([
    { name: "総合値", color: "#2E86C8", pts: G.filter(g => g.ovr != null && g.date).map(g => ({ x: g.date, v: g.ovr })) },
    { name: "ポテンシャル", color: "#D9702A", dash: true, pts: G.filter(g => g.pot != null && g.date).map(g => ({ x: g.date, v: g.pot })) }
  ], { label: "総合値とポテンシャルの推移", start: true, legend: true, all: true }) : "";
  const GV = G.filter(g => g.value != null && g.date);
  const valChart = GV.length >= 2 ? lineChart([{ name: "市場価値", color: "#2E86C8", pts: GV.map(g => ({ x: g.date, v: g.value, tip: `<b>${fmtD(g.date)}</b><br>市場価値 ${moneyFull(g.value)}<br>（約${yen(g.value)}）` })) }], { label: "市場価値の推移", fmt: moneyFull, fmt2: yen, all: true }) : "";
  const bySeason = D.seasonList.map(se => ({ se, x: playerAgg(ofSeason(se)).find(q => same(q.name, name)) })).filter(o => o.x);
  const matches = a ? [...a.list].reverse() : [];
  /* 試合ごとの評価・出場試合・シーズン成績は、見出し右のプルダウンで選んだシーズンを表示（どれを変えても3つとも切り替わる） */
  const secS = (en, jp) => `<h2 class="sec"><b>${en}</b><small>${jp}</small><span style="margin-left:auto">${seasonSel()}</span></h2>`;
  const noApp = `<div class="panel">${empty("このシーズンの出場はありません。")}</div>`;
  const tr = D.trans.filter(t => same(t.name, name));
  return `<section class="phero"><div class="phero-in"><div>
      ${p.no != null ? `<div class="bigno">${p.no}</div>` : ""}<h1>${esc(name)}</h1>${p.roma ? `<p class="roma">${esc(p.roma)}</p>` : ""}<div class="pos">${flag(p.nat)}${esc(p.pos || "")}${onLoan(p) ? `<span class="ph-st">レンタル中</span>` : pendingOut(p) ? `<span class="ph-st">${fmtD(pendingOut(p).start)}${pendingOut(p).club ? `　${esc(pendingOut(p).club)}へ` : ""}移籍予定</span>` : gone(p) ? `<span class="ph-st">退団</span>` : ""}</div>
      ${capTag(name, ST.season, "cap-tag2")}${isYouth(p) ? `<span class="acad-tag">ACADEMY</span>` : ""}
    </div><div class="photo">${face(name, "", null, true)}</div></div></section>
  <div class="wrap">
    ${(ij => ij ? `<div class="pinj"><div class="pinj-h"><i>${ICON_INJ}</i><div><b>負傷離脱中</b>${ij.what ? `<span>${esc(ij.what)}</span>` : ""}</div></div>
      <dl>${[["負傷日", md(ij.date)], ["全治", injTerm(ij)], ["復帰予定", ij.back ? `${md(ij.back)}ごろ` : "未定"]].filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div>` : "")(injAt(name))}
    ${info.length ? sec("PROFILE", "プロフィール") + `<div class="prof p4" style="--n:${info.length}">${info.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}</div>` : ""}
    ${p.memo ? `<p style="color:var(--tx2);margin:12px 0 0">${esc(p.memo)}</p>` : ""}
    ${playerFirsts(all)}${playerTitles(p, name, bySeason)}
    ${ovrChart ? sec("GROWTH", "能力値の推移") + `<div class="chart">${ovrChart}</div>` : ""}
    ${valChart ? sec("MARKET VALUE", "市場価値の推移") + `<div class="chart">${valChart}</div>` : ""}
    ${playerHistory(p, name, bySeason)}
    ${(() => { /* シーズン別成績：Principaleと他クラブ（期限付き・完全移籍先）を1つの表に。シーズン順、同じシーズンはPrincipaleが先 */
      const me = clubName(), LL = D.loans.filter(x => same(x.name, name));
      const R = [...bySeason.map(({ se, x }) => ({ se, c: me, own: true, apps: x.apps, min: x.min, g: x.g, a: x.a, rating: x.rating, mom: x.mom })),
        ...LL.map(x => ({ se: x.season, c: x.club, note: x.moved ? "移籍" : x.perm ? "完全移籍" : "レンタル", apps: x.apps, g: x.g, a: x.a, rating: x.rating, mom: null }))]  /* 他クラブでの出場時間・MOMはゲームで見られないので「-」 */
        .sort((x, y) => (x.se || "").localeCompare(y.se || "") || (y.own ? 1 : 0) - (x.own ? 1 : 0));
      if (!R.length) return "";
      /* 通算：Principaleだけの通算と、他クラブも含めたキャリア通算を分けて出す */
      const totOf = L => { const sum = k => L.reduce((n, r) => n + (r[k] || 0), 0), wr = L.filter(r => r.rating != null && r.apps);
        return { apps: sum("apps"), g: sum("g"), a: sum("a"), mom: sum("mom"), min: sum("min"), rating: wr.length ? wr.reduce((n, r) => n + r.rating * r.apps, 0) / wr.reduce((n, r) => n + r.apps, 0) : null }; };
      const own = R.filter(r => r.own), other = R.length > own.length;
      const lg = c => (clubInfo(c) || {}).league || "";
      /* クラブはエンブレムだけ（名前は画像の説明に） */
      const td = r => `<td class="cr-c" title="${esc(r.c)}${r.note ? `（${esc(r.note)}）` : ""}">${logo(r.c, "sm")}</td>`;
      return sec("CAREER", "シーズン別成績") + `<div class="tw"><table class="t cr"><thead><tr><th class="l cr-se">シーズン</th><th>クラブ</th><th>出場</th><th><span class="cr-lg">出場</span>時間</th><th>得点</th><th>アシスト</th><th>MOM</th><th><span class="cr-lg">平均</span>評価</th></tr></thead><tbody>
        ${R.map(r => `<tr><td class="l cr-se">${esc(r.se)}</td>${td(r)}<td>${r.apps ?? ""}</td><td>${r.own ? (r.min != null ? fmtN(r.min) : "") : "-"}</td><td>${r.g ?? ""}</td><td>${r.a ?? ""}</td><td>${r.own ? r.mom ?? "" : "-"}</td><td>${rtA(r.rating)}</td></tr>`).join("")}
        ${[own.length > 1 ? [other ? "Principale通算" : "通算", own] : null, other ? ["キャリア通算", R] : null].filter(Boolean).map(([lb, L]) => { const t = totOf(L);
          return `<tr class="me"><td class="l cr-se" colspan="2">${lb}</td><td>${t.apps}</td><td>${t.min ? fmtN(t.min) : ""}</td><td>${t.g}</td><td>${t.a}</td><td>${t.mom}</td><td>${rtA(t.rating)}</td></tr>`; }).join("")}</tbody></table></div>`; })()}
    ${all ? secS("RATING", ratings.length > 20 ? "試合ごとの評価（直近20試合）" : "試合ごとの評価") + (ratings.length ? `<div class="chart">${ratingChart(ratings.slice(-20))}</div>` : noApp) : ""}
    ${all ? secS("MATCHES", "出場試合") : ""}${matches.length ? `<div class="panel">
      ${matches.map(({ m, l }, i) => { const st = [l.s["出場時間"] != null ? `${l.s["出場時間"]}分` : l.role !== "先発" ? "途中出場" : "", l.s["得点"] ? `${l.s["得点"]}得点` : "", l.s["アシスト"] ? `${l.s["アシスト"]}アシスト` : ""].filter(Boolean);
        return `<a class="pmr${i >= 5 ? " more" : ""}" href="#/match/${m.id}"><div class="pmr-d"><b>${dotD(m.date)}</b>${roundBr(m)}</div>
        <div class="pmr-m">${logo(m.opp, "md")}<div><b class="pmr-o">${esc(m.opp)}</b><span class="pmr-s"><span class="res ${m.res}">${m.gf}-${m.ga}</span>${m.pk ? `<small>PK ${m.pk.a}-${m.pk.b}</small>` : ""}</span><span class="pmr-r">${rt(l.rating)}</span>
        <small class="pmr-x"><i>${esc(playedPos(m, l) || "")}</i>${st.map(x => `<span>${x}</span>`).join("")}</small></div></div></a>`; }).join("")}${matches.length > 5 ? `<button type="button" class="pm-more" onclick="const c=this.parentNode;c.classList.toggle('open');this.textContent=c.classList.contains('open')?'閉じる':'すべて見る（${matches.length}試合）'">すべて見る（${matches.length}試合）</button>` : ""}</div>` : all ? noApp : ""}
    ${secS("SEASON STATS", "シーズン成績")}
    ${tiles.length ? `<div class="tiles t4">${tiles.map(([k, v, u]) => `<div class="tile"><span>${k}</span><b>${typeof v === "number" ? fmtN(v) : esc(v)}${u ? `<small>${u}</small>` : ""}</b></div>`).join("")}</div>
      ${statCats.length ? `<div class="pst">${statCats.map(([t, en, rows]) => `<div class="pst-c"><h3><b>${en}</b>${t}</h3>${rows.map(r => r.bar != null
        ? `<div class="pst-r rate"><span>${r.k}</span><em>${r.sub || ""}</em><b>${fmtN(r.bar, 1)}<small>%</small></b><i style="--pw:${Math.min(100, r.bar)}%"></i></div>`
        : `<div class="pst-r"><span>${r.k}</span><em>${r.sub || ""}</em><b>${r.v}${r.u ? `<small>${r.u}</small>` : ""}</b></div>`).join("")}</div>`).join("")}</div>` : ""}` : `<div class="panel">${empty("このシーズンの出場はありません。")}</div>`}
    <p class="back"><a class="btn" href="#/squad">PLAYERS</a></p></div>`;
}

/* GK判定・失点・セーブ率（失点が未入力なら出場したGK試合の失点で補う） */
const isGK = (a, p) => /GK/.test(a.pos || p.pos || "") || (a.has["セーブ"] && a.s["セーブ"] > 0);
const gkGA = a => a.has["失点"] ? a.s["失点"] || 0 : a.list.some(x => /GK/.test(x.l.pos || "")) ? sum(a.list.filter(x => /GK/.test(x.l.pos || "")), x => x.m.ga || 0) : null;
function saveRate(a) { const sv = a.has["セーブ"] ? a.s["セーブ"] || 0 : null, ga = gkGA(a); return sv == null || ga == null || sv + ga === 0 ? null : sv / (sv + ga) * 100; }
/* 選手ページのシーズン成績（カテゴリー別） */
function pStatCats(a, p) {
  const S = k => a.has[k] ? a.s[k] ?? 0 : null, min = a.min || 0;
  const p90 = v => v && min >= 90 ? `${fmtN(v / min * 90, 2)} / 90分` : "";
  const n = (k, v, o = {}) => v == null ? null : { k, v: typeof v === "number" ? fmtN(v, o.d ?? 0) : v, u: o.u || "", sub: o.sub ?? "" };
  const rate = (k, x, y, lbl) => x == null || !y ? null : { k, bar: x / y * 100, sub: `${fmtN(x)} / ${fmtN(y)}${lbl ? ` ${lbl}` : ""}` };
  const gk = isGK(a, p);
  const sh = S("シュート"), on = S("枠内シュート"), xg = S("ゴール期待値"), ps = S("パス"), pok = S("パス成功"), dr = S("ドリブル"), dok = S("ドリブル成功"), tk = S("タックル"), tok = S("タックル成功");
  const sub = a.apps - a.starts, dist = S("走行距離");
  const C = [
    ["出場", "APPEARANCES", [n("出場時間", a.has["出場時間"] ? min : null, { u: "分", sub: a.apps ? `${fmtN(min / a.apps, 0)}分 / 試合` : "" }), n("先発", a.starts, { u: "試合" }), n("途中出場", sub, { u: "試合" }), n("MOM", a.mom, { u: "回" })]],
    ["攻撃", "ATTACK", [n("得点", a.g, { sub: p90(a.g) }), n("ゴール期待値", xg, { d: 2, sub: xg != null ? `得点との差 ${a.g - xg >= 0 ? "+" : ""}${fmtN(a.g - xg, 2)}` : "" }), n("シュート", sh, { sub: p90(sh) }), n("枠内シュート", on),
      rate("枠内率", on, sh), rate("決定率", sh ? a.g : null, sh, "")]],
    ["パス", "PASSING", [n("アシスト", a.a, { sub: p90(a.a) }), n("キーパス", S("キーパス"), { sub: p90(S("キーパス")) }), n("パス", ps, { sub: p90(ps) }), rate("パス成功率", pok != null && ps && pok <= ps ? pok : null, ps)]],
    ["ドリブル", "DRIBBLING", [n("ドリブル", dr), n("ドリブル成功", dok, { sub: p90(dok) }), rate("ドリブル成功率", dok != null && dr && dok <= dr ? dok : null, dr)]],
    ["守備", "DEFENDING", [n("タックル", tk), n("タックル成功", tok, { sub: p90(tok) }), rate("タックル成功率", tok != null && tk && tok <= tk ? tok : null, tk), n("インターセプト", S("インターセプト"), { sub: p90(S("インターセプト")) }), n("ブロック", S("ブロック")), n("クリア", S("クリア"))]],
    gk ? ["ゴールキーパー", "GOALKEEPING", [n("セーブ", S("セーブ"), { sub: p90(S("セーブ")) }), (r => r == null ? null : { k: "セーブ率", bar: r, sub: `${fmtN(S("セーブ"))} / ${fmtN(S("セーブ") + gkGA(a))}` })(saveRate(a)), n("失点", gkGA(a), { sub: p90(gkGA(a)) }), n("クリーンシート", a.cs, { u: "試合" })]] : null,
    ["その他", "OTHERS", [n("走行距離", dist, { d: 1, u: "km", sub: dist != null && a.apps ? `${fmtN(dist / a.apps, 1)}km / 試合` : "" }), n("警告", a.yc), n("退場", a.rc)]]
  ];
  if (gk) C.splice(1, 0, C.splice(5, 1)[0]);
  return C.filter(Boolean).map(([t, en, rows]) => [t, en, rows.filter(Boolean)]).filter(c => c[2].length);
}

/* このチームでの初出場・初得点・初アシスト */
function playerFirsts(all) {
  if (!all) return "";
  const L = [...all.list].sort((x, y) => (x.m.date || 0) - (y.m.date || 0)), k = nameKey(all.name);
  const g = o => o.l.s["得点"] || (o.m._sc && o.m._sc[k]) || 0, as = o => o.l.s["アシスト"] || (o.m._as && o.m._as[k]) || 0;
  const F3 = [["初出場", L[0]], ["初得点", L.find(o => g(o) > 0)], ["初アシスト", L.find(o => as(o) > 0)]];
  return sec("FIRSTS", `${clubName()}での初記録`) + `<div class="firsts">${F3.map(([t, o]) => o
    ? `<a href="#/match/${o.m.id}"><span>${t}</span><b>${fmtD(o.m.date)}</b><small>${roundBr(o.m)}</small><small>vs ${esc(o.m.opp)}</small><small class="fs-sc">${o.m.gf}-${o.m.ga}${o.m.pk ? `（PK ${o.m.pk.a}-${o.m.pk.b}）` : ""}</small></a>`
    : `<div class="none"><span>${t}</span><b>-</b><small>まだ記録はありません</small></div>`).join("")}</div>`;
}
/* 在籍していたシーズン */
function memberSeasons(p, name, bySeason) {
  const S = new Set(bySeason.map(o => o.se));
  const outs = D.trans.filter(t => same(t.name, name) && isLeave(t.kind)).map(t => t.season).filter(Boolean).sort();
  const end = gone(p) && outs.length ? outs[outs.length - 1] : null;
  const promoted = D.trans.some(t => same(t.name, name) && t.kind === "ユース昇格"), sf = !promoted && seniorFrom(p);
  const from = [p.joined, sf].filter(Boolean).sort()[0];
  if (from) D.seasons.forEach(x => { if (x.season >= from && (!end || x.season <= end)) S.add(x.season); });
  return S;
}

function playerTitles(p, name, bySeason) {
  const S = memberSeasons(p, name, bySeason), team = {}, ind = {};
  D.seasons.filter(x => S.has(x.season)).forEach(x => String(x.titles || "").split(/[、,，\/／]/).map(t => t.trim()).filter(Boolean).forEach(t => (team[t] = team[t] || []).push(x.season)));
  (D.awards || []).filter(a => same(a.name, name)).forEach(a => { const t = (a.comp ? a.comp + "\u0001" : "") + a.title; (ind[t] = ind[t] || []).push((a.season || "") + (a.month ? `（${/月$/.test(a.month) ? a.month : a.month + "月"}）` : "")); });
  /* アイコン：TOTWはEA、クラブ月間MVPはエンブレムの狼、ほかはトロフィー（どれも水色の丸に青） */
  const ttlIcon = t => /TEAM OF THE WEEK/.test(t) ? `<i class="ttl-m" style="-webkit-mask-image:url(images/icon/ea.png);mask-image:url(images/icon/ea.png)"></i>` : /クラブ月間MVP/.test(t) ? `<i class="ttl-m" style="-webkit-mask-image:url(images/icon/wolf.png);mask-image:url(images/icon/wolf.png)"></i>` : ICON.cup;
  /* ほかの欄（チーム歴など）と同じ白いパネルの行：アイコン／大会・タイトル・時期／回数 */
  const box = (o, empTxt) => Object.keys(o).length ? `<div class="panel ttl">${Object.keys(o).map(t => `<div class="ttl-r"><span class="ttl-i">${ttlIcon(t)}</span><div class="ttl-t">${t.includes("\u0001") ? `<small class="ttl-c">${esc(t.split("\u0001")[0])}</small>` : ""}<b>${esc(t.split("\u0001").pop())}</b><small>${o[t].sort().map(esc).join("、")}</small></div><span class="ttl-n"><b>${o[t].n || o[t].length}</b>回</span></div>`).join("")}</div>` : `<div class="panel">${empty(empTxt)}</div>`;
  /* TOTW選出・クラブ月間MVP（発表済みのニュースから）：シーズンごとの回数・月 */
  const now = gameToday(), NW = buildNews().filter(n => n.ms && n.d && n.d <= now), se = n => (n.m0 && n.m0.season) || "";
  const tw = NW.filter(n => n.ms.totw && n.ms.totw.some(x => same(x.name, name))), mv = NW.filter(n => n.ms.club_mvp && same(n.ms.who, name));
  const bySe = (L, f) => { const o = {}; L.forEach(n => (o[se(n)] = o[se(n)] || []).push(f(n))); return o; };
  if (tw.length) { const o = bySe(tw, () => 1), lg = leagueOfSeason(se(tw[tw.length - 1])), key = (lg ? lg + "\u0001" : "") + "TEAM OF THE WEEK"; ind[key] = Object.keys(o).map(k => `${k}（${o[k].length}回）`); ind[key].n = tw.length; }
  if (mv.length) { const o = bySe([...mv].sort((x, y) => x.d - y.d), n => n.ms.club_mvp + "月");  /* 月は古い順（9月・11月） */ ind[clubName() + "\u0001クラブ月間MVP"] = Object.keys(o).map(k => `${k}（${o[k].join("・")}）`); ind[clubName() + "\u0001クラブ月間MVP"].n = mv.length; }
  return sec("TITLES", "個人タイトル") + box(ind, "まだ個人タイトルはありません。");
}
/* チーム歴 */
function playerHistory(p, name, bySeason) {
  const R = historyRows(p, name, bySeason);
  if (!R.length) return "";
  return sec("HISTORY", "チーム歴") + `<ol class="hist">${R.map(r => `<li><span>${esc(r.p)}</span>${r.school ? `<i class="hist-dot"></i>` : logo(r.lg || r.c, "sm")}<b>${esc(r.c)}${leagueOf(r.c) ? `<small>${esc(leagueOf(r.c))}</small>` : ""}</b>${r.note ? `<em${r.school ? ' class="sc"' : ""}>${esc(r.note)}</em>` : ""}</li>`).join("")}</ol>`;
}
const seasonOfYear = y => `${y}-${String(y + 1).slice(2)}`;
const proYear = () => parseInt(D.conf["最初のシーズン"], 10) || null;
/* 生え抜きの初期メンバーが、トップチーム（アマチュア含む）に上がった年 */
function seniorFrom(p) {
  if (!p || !p.birth || !(p.schools || []).some(x => x[0] === "高校" && isOwn(x[1]))) return null;
  const y0 = p.birth.getFullYear() + ((p.birth.getMonth() < 3 || (p.birth.getMonth() === 3 && p.birth.getDate() === 1)) ? 0 : 1);
  const jY = parseInt(p.joined, 10) || 9999;
  return seasonOfYear(Math.min(y0 + 18, jY));
}
function historyRows(p, name, bySeason) {
  const me = clubName(), R = [], yr = v => { const n = parseInt(v, 10); return n ? String(n) : (v || ""); };
  const T = D.trans.filter(t => same(t.name, name)).sort((a, b) => (a.date || 0) - (b.date || 0) || String(a.season).localeCompare(String(b.season)));
  const promo = T.find(t => t.kind === "ユース昇格");
  /* 小学・中学・高校（年は生年月日から。早生まれは1年早く入学） */
  const y0 = p.birth ? p.birth.getFullYear() + ((p.birth.getMonth() < 3 || (p.birth.getMonth() === 3 && p.birth.getDate() === 1)) ? 0 : 1) : null;
  const pY = promo ? parseInt(promo.season, 10) : null, jY = parseInt(p.joined, 10) || null;
  /* トップチームに上がった年：昇格の記録 → なければU-18卒業の年（加入年より遅ければ加入年） */
  const ownU18 = (p.schools || []).some(x => x[0] === "高校" && isOwn(x[1]));
  const topY = pY || (ownU18 && y0 ? Math.min(y0 + 18, jY || 9999) : null);
  (p.schools || []).forEach(([lb, v, a, n]) => { if (v) { const own = isOwn(v), end = y0 ? (lb === "高校" && own && topY ? topY : y0 + a + n) : null;
    R.push({ p: y0 ? `${y0 + a}〜${end}` : lb, c: v, lg: own ? (v.includes(me) ? me : oldName()) : "", note: own ? "" : lb, school: !own, own }); } });
  if ((/ユース/.test(p.origin || "") || promo) && !(p.schools || []).some(x => x[0] === "高校" && x[1])) R.push({ p: `${y0 ? y0 + 15 : ""}〜${yr(promo ? promo.season : p.joined)}`, c: me + " ユース", lg: me, note: "" });
  let cur = { p0: topY ? String(topY) : yr(p.joined || (bySeason.length ? bySeason[bySeason.length - 1].se : "")), c: me, note: "" };
  /* クラブ名変更前からトップチームにいた選手は、旧クラブ名の期間を分ける */
  const rnY = oldName() && renameDate() ? renameDate().getFullYear() : null;
  if (rnY && topY && topY < rnY) { R.push({ p: `${topY}〜${rnY}`, c: oldName(), lg: oldName(), note: "", own: true }); cur.p0 = String(rnY); }
  const close = (to) => { if (cur) { R.push({ p: `${cur.p0}〜${yr(to)}`, c: cur.c, note: cur.note }); cur = null; } };
  /* 移った年：開始日があればその年（2026-27シーズン中でも1月からなら2027） */
  const ty = t => t.start ? String(t.start.getFullYear()) : yr(t.season);
  T.forEach(t => {
    if (t.kind === "レンタル移籍" && t.club) { close(ty(t)); cur = { p0: ty(t), c: t.club, note: "レンタル" }; }
    else if (t.kind === "レンタル復帰") { close(ty(t)); cur = { p0: ty(t), c: me, note: "" }; }
    else if (isLeave(t.kind)) { close(ty(t)); if (t.club && t.kind === "退団") cur = { p0: ty(t), c: t.club, note: "完全移籍" }; }
  });
  /* 退団後、Principaleを通さずに移ったクラブ（選手推移の所属先（手入力））。シーズン途中なら1月、それ以外は7月の年 */
  D.loans.filter(x => same(x.name, name) && x.moved).forEach(x => { if (cur && same(cur.c, x.club)) return; const y = (parseInt(x.season, 10) || 0) + (x.mid ? 1 : 0);
    if (!y) return; close(String(y)); cur = { p0: String(y), c: x.club, note: "移籍" }; });
  D.loans.filter(x => same(x.name, name) && x.club && !x.perm && !T.some(t => t.kind === "レンタル移籍" && same(t.club, x.club)))
    .forEach(x => { if (!R.concat(cur ? [{ c: cur.c }] : []).some(r => same(r.c, x.club))) R.push({ p: yr(x.season), c: x.club, note: "レンタル" }); });
  if (cur) R.push({ p: `${cur.p0}〜`, c: cur.c, note: cur.note });
  /* 同じ年の「2026〜2026」は「2026」に */
  R.forEach(r => { r.p = String(r.p).replace(/^(\d{4})〜\1$/, "$1"); });
  return R;
}

/* ---------- スタッフ詳細 ---------- */
function vStaff(name) {
  const p = D.staff.find(x => same(x.name, name)) || staffList().find(x => same(x.name, name)) || { name, role: "" };
  const hw = [p.height ? p.height + "cm" : "", p.weight ? p.weight + "kg" : ""].filter(Boolean).join(" / ");
  const info = [["生年月日", p.birth ? `${fmtD(p.birth)}（${age(p.birth)}歳）` : ""], ["出身地", p.pref], ["身長 / 体重", hw], ["就任", p.joined ? p.joined + "シーズン" : ""]].filter(x => x[1]);
  /* 在任中の成績（就任シーズン以降） */
  const from = p.joined || "", left = /退団/.test(p.status || "");
  const M = D.played.filter(m => !from || m.season >= from).sort((a, b) => (a.date || 0) - (b.date || 0));
  const w = M.filter(m => m.res === "W").length, d = M.filter(m => m.res === "D").length, l = M.filter(m => m.res === "L").length;
  const gf = M.reduce((a, m) => a + (m.gf || 0), 0), ga = M.reduce((a, m) => a + (m.ga || 0), 0);
  const seasons = [...new Set(M.map(m => m.season))].sort().reverse();
  const S = historySeasons().filter(o => !from || o.se >= from);
  const titles = S.flatMap(o => o.titles.map(t => ({ se: o.se, t })));
  const showRec = p.role === "監督" || p.role === "ヘッドコーチ";
  return `<section class="phero"><div class="phero-in"><div>
      <div class="role-en">${esc(ROLE_EN[p.role] || "STAFF")}</div><h1>${esc(p.name)}</h1>${p.roma ? `<p class="roma">${esc(p.roma)}</p>` : ""}<div class="pos">${flag(p.nat)}${esc(p.role || "スタッフ")}${left ? "　退任" : ""}</div>
    </div><div class="photo">${face(p.name)}</div></div></section>
  <div class="wrap">
    ${(ij => ij ? `<div class="pinj"><div class="pinj-h"><i>${ICON_INJ}</i><div><b>負傷離脱中</b>${ij.what ? `<span>${esc(ij.what)}</span>` : ""}</div></div>
      <dl>${[["負傷日", md(ij.date)], ["全治", injTerm(ij)], ["復帰予定", ij.back ? `${md(ij.back)}ごろ` : "未定"]].filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div>` : "")(injAt(name))}
    ${info.length ? sec("PROFILE", "プロフィール") + `<div class="prof p4" style="--n:${info.length}">${info.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}</div>` : ""}
    ${p.memo ? `<p style="color:var(--tx2);margin:12px 0 0">${esc(p.memo)}</p>` : ""}
    ${showRec ? sec("RECORD", "在任中の成績") + (M.length ? `<div class="tiles t4"><div class="tile"><span>試合</span><b>${M.length}</b></div>
      <div class="tile"><span>成績</span><b class="rec">${w}<small>勝</small>${d}<small>分</small>${l}<small>敗</small></b></div>
      <div class="tile"><span>勝率</span><b>${Math.round(w / M.length * 100)}<small>%</small></b></div>
      <div class="tile"><span>得点 / 失点</span><b>${gf}<small> / </small>${ga}</b></div></div>
      <div class="panel" style="margin-top:12px"><table class="t"><thead><tr><th>シーズン</th><th>リーグ</th><th>順位</th><th>試合</th><th>勝</th><th>分</th><th>敗</th></tr></thead><tbody>
      ${seasons.map(se => { const X = M.filter(m => m.season === se), o = S.find(z => z.se === se) || {};
        return `<tr><td>${esc(se)}</td><td>${esc(o.lg || "")}</td><td>${o.rank ? o.rank + "位" : "-"}</td><td>${X.length}</td><td>${X.filter(m => m.res === "W").length}</td><td>${X.filter(m => m.res === "D").length}</td><td>${X.filter(m => m.res === "L").length}</td></tr>`; }).join("")}
      </tbody></table></div>` : `<div class="panel">${empty("まだ試合はありません。")}</div>`) : ""}
    ${showRec ? sec("TITLES", "在任中のタイトル") + (titles.length ? `<div class="tb"><div class="tb-h"><div class="tl-ic">${ICON.cup}</div><div class="tb-n"><b>獲得タイトル</b><small>TITLES</small></div><div class="tl-c">${titles.length}<small>回</small></div></div>
      <ol class="tb-rows">${[...titles].reverse().map(x => `<li><span>${esc(x.se)}</span><b>${esc(x.t)}</b><em>${tier(x.t) ? tier(x.t) + "部" : "カップ"}</em></li>`).join("")}</ol></div>` : `<div class="panel">${empty("まだタイトルはありません。")}</div>`) : ""}
    ${playerHistory(p, p.name, [])}
    <p style="margin-top:28px"><a class="btn" href="#/squad">選手・スタッフ一覧</a></p>
  </div>`;
}
