/* ニュースの自動生成（試合・移籍・記録から記事を作る） */

/* 記録達成（選手・チーム）。区切りの数字に届いた試合で1件 */
const MS_P = { g: { u: "ゴール", en: "GOALS", th: [1, 10, 20, 30, 40, 50, 100], step: 50, first: "初ゴール", fe: "FIRST GOAL" }, a: { u: "アシスト", en: "ASSISTS", th: [1, 10, 20, 30, 40, 50, 100], step: 50, first: "初アシスト", fe: "FIRST ASSIST" },
  apps: { u: "試合出場", en: "APPS", th: [1, 50, 100], step: 50, first: "トップチームデビュー", fe: "DEBUT" }, cs: { u: "クリーンシート", en: "CLEAN SHEETS", th: [1, 10, 20, 30, 40, 50, 100], step: 50, first: "初クリーンシート", fe: "FIRST CLEAN SHEET" } };
/* クラブはプロ化（記録開始）以前から活動しているので「クラブ初〇〇」は出さない */
const MS_T = { w: { u: "勝利", en: "WINS", th: [50], step: 50 }, g: { u: "ゴール", en: "GOALS", th: [100], step: 100 },
  n: { u: "試合", en: "MATCHES", th: [100], step: 100 }, cs: { u: "クリーンシート", en: "CLEAN SHEETS", th: [25, 50], step: 50 } };
const hit = (def, before, after) => { const out = []; for (let v = before + 1; v <= after; v++) if (def.th.includes(v) || (v > def.th[def.th.length - 1] && v % def.step === 0)) out.push(v); return out; };
/* 記録の期間中にトップチームへ来た選手か（ユース昇格・加入）。それ以前からいる選手の「初〇〇」は本当の初ではない */
function newcomer(name) { return D.trans.some(t => same(t.name, name) && /ユース昇格|^加入|レンタル加入/.test(t.kind)); }
function milestones() {
  const N = [], P = {}, T = { w: 0, g: 0, n: 0, cs: 0 };
  D.played.forEach(m => {
    const add = {};
    const inc = (name, k, v) => { if (!name || /オウン/.test(name) || !v) return; const key = nameKey(name); (add[key] = add[key] || { name, g: 0, a: 0, apps: 0, cs: 0 })[k] += v; };
    m.scorers.forEach(x => inc(x.name, "g", x.n)); m.assists.forEach(x => inc(x.name, "a", x.n));
    m.lu.forEach(l => { inc(l.name, "apps", 1); if (/GK/.test(l.pos) && l.role === "先発" && m.ga === 0) inc(l.name, "cs", 1); });
    Object.values(add).forEach(x => { const p = P[nameKey(x.name)] || (P[nameKey(x.name)] = { g: 0, a: 0, apps: 0, cs: 0 });
      Object.keys(MS_P).forEach(k => { const nw = newcomer(x.name);
        hit(MS_P[k], p[k], p[k] + x[k]).filter(v => v > 1 || !MS_P[k].first).forEach(v => N.push({ id: `r-${k}-${nameKey(x.name)}-${v}`, d: m.date, cat: "RECORD", m0: m, ms: { who: x.name, k, v, def: MS_P[k], pro: !nw },
        t: `${x.name}選手 公式戦通算${v}${MS_P[k].u}達成` }));
        if (nw && MS_P[k].first && p[k] === 0 && x[k] > 0) (x.fs = x.fs || []).push(k); p[k] += x[k]; });
      /* 初記録（デビュー・初ゴールなど）：同じ試合でも1つずつ別の記事にする */
      if (x.fs) ["cs", "a", "g", "apps"].filter(k => x.fs.includes(k)).forEach(k => {
        const txt = `${x.name}選手が${MS_P[k].first}${k === "apps" ? "を果たしました" : "を記録しました"}。`;
        N.push({ id: `r-first-${k}-${nameKey(x.name)}-${m.id}`, d: m.date, cat: "RECORD", m0: m, ms: { who: x.name, k, v: 1, def: MS_P[k], firsts: [k], txt }, t: `${x.name}選手 ${MS_P[k].first}` }); }); });
    const tx = { w: m.res === "W" ? 1 : 0, g: m.gf, n: 1, cs: m.ga === 0 ? 1 : 0 };
    Object.keys(MS_T).forEach(k => { hit(MS_T[k], T[k], T[k] + tx[k]).forEach(v => N.push({ id: `r-t${k}-${v}`, d: m.date, cat: "RECORD", m0: m, ms: { club: true, k, v, def: MS_T[k], pro: true },
      t: `公式戦通算${v}${MS_T[k].u}達成` })); T[k] += tx[k]; });
  });
  return N.concat(milestones2(), milestones3());
}
/* リーグの格（イングランド。数字が小さいほど上） */
function tier(lg) { const s = String(lg || "");
  if (/カップ|トロフィー|ヴァーズ|シールド|杯/.test(s)) return null;
  const lv = s.match(/地区リーグ\s*(\d+)\s*部/); if (lv) return 14 + +lv[1];
  if (/ジンガリ/.test(s)) return 14;
  if (/LCPL|カウンティ/.test(s)) return /プレミア/.test(s) ? 11 : /2/.test(s) ? 13 : 12;
  if (/NWCFL/.test(s)) return /プレミア/.test(s) ? 9 : 10;
  if (/NPL|ノーザン/.test(s)) return /プレミア/.test(s) ? 7 : 8;
  if (/ナショナルリーグ/.test(s)) return /ノース|サウス/.test(s) ? 6 : 5;
  return /プレミア/.test(s) ? 1 : /チャンピオンシップ/.test(s) ? 2 : /リーグ\s*1$/.test(s) ? 3 : /リーグ\s*2$/.test(s) ? 4 : null; }
function leagueOfSeason(se) {
  const t = D.table.filter(r => r.season === se && isMe(r.club)).sort((a, b) => b.p - a.p)[0]; if (t) return t.comp;
  const s = D.seasons.find(x => x.season === se); if (s && s.league) return s.league;
  const c = {}; D.matches.filter(m => m.season === se && tier(m.comp)).forEach(m => c[m.comp] = (c[m.comp] || 0) + 1);
  const top = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; if (top) return top;
  /* まだリーグ戦がない今シーズンは、クラブシートの所属リーグ */
  return se === curSeason() || se === D.seasonList[0] ? clubInfo(clubName()).league || "" : "";
}
/* 最多得点差・連敗ストップ・1シーズンのクラブ記録・月間ベストプレーヤー・シーズン終了・昇格／優勝／降格 */
function milestones3() {
  const N = [], push = (m, id, t, ms, d) => N.push({ id, d: d || m.date, cat: "RECORD", m0: m, ms, t });
  let bigM = 0, lose = 0; const best = { g: 0, a: 0 }, cur = {}; let curSe = null;
  D.played.forEach(m => {
    /* 最多得点差の勝利（4点差以上でクラブ記録を更新） */
    const mg = m.gf - m.ga; if (m.res === "W" && mg >= 4 && bigM > 0 && mg > bigM) push(m, `r-big-${m.id}`, `クラブ史上最多得点差での勝利`, { club: true, big: `+${mg}`, en: "RECORD WIN", txt: `${clubName()}は${m.gf}-${m.ga}で勝利し、${clubName()}史上最多得点差（${mg}点差）の勝利を記録しました。` });
    if (m.res === "W") bigM = Math.max(bigM, mg);
    /* 連敗ストップ */
    if (m.res === "L") lose++; else { if (lose >= 4) push(m, `r-ls-${m.id}`, `連敗を${lose}でストップ`, { club: true, big: lose, en: "STREAK ENDED", txt: `${clubName()}は${m.res === "W" ? "勝利" : "引き分け"}で、連敗を${lose}で止めました。` }); lose = 0; }
    /* 1シーズンのクラブ記録（ゴール・アシスト）。過去のシーズンの記録を超えたとき1回だけ */
    if (m.season !== curSe) { Object.values(cur).forEach(p => { best.g = Math.max(best.g, p.g); best.a = Math.max(best.a, p.a); }); Object.keys(cur).forEach(k => delete cur[k]); curSe = m.season; }
    [["g", m.scorers, "ゴール"], ["a", m.assists, "アシスト"]].forEach(([k, L, u]) => L.forEach(x => { if (/オウン/.test(x.name)) return; const key = nameKey(x.name), p = cur[key] || (cur[key] = { g: 0, a: 0, done: {} });
      p[k] += x.n; if (best[k] > 0 && p[k] > best[k] && !p.done[k]) { p.done[k] = 1; push(m, `r-sr-${k}-${m.season}-${key}`, `${x.name}選手 クラブシーズン最多${u}記録を更新`, { who: x.name, big: p[k], en: k === "g" ? "GOALS" : "ASSISTS", srec: true, txt: `${x.name}選手が今シーズン${p[k]}${u}目を記録し、クラブの1シーズン最多${u}記録（${best[k]}）を更新しました。` }); } }));
  });
  /* TOTW（チーム・オブ・ザ・ウィーク）選出。自チームの選手のみ、1試合で1記事、試合の5日後に発表 */
  const TW = {};
  D.played.forEach(m => { const L = m.lu.filter(l => l.totw); if (!L.length) return;
    const d = m.date, when = `${d.getMonth() + 1}月${d.getDate()}日（${WD[d.getDay()]}）の${esc(roundTxt(m))} ${esc(m.opp)}戦`;
    const P = L.map(l => { const k = nameKey(l.name); TW[k] = (TW[k] || 0) + 1; return { name: l.name, pos: l.pos, rating: l.rating, ovr: l.rating != null ? Math.round(l.rating * 10) : null, c: TW[k], g: l.s["得点"] || 0, a: l.s["アシスト"] || 0 }; });
    const t = P.length === 1 ? `${P[0].name}選手 TOTW選出` : P.length === 2 ? `${P[0].name}選手・${P[1].name}選手 TOTW選出` : `TOTWに${P.length}選手が選出`;
    const li = P.map(x => `<li><span>${esc(x.pos || "")}</span><b><a href="#/player/${pslug(x.name)}">${esc(x.name)}</a></b></li>`).join("");
    push(m, `r-totw-${m.id}`, t, { who: P[0].name, en: "TOTW", totw: P,
      html: `<p>${when}での活躍が評価され、${P.length === 1 ? `${esc(P[0].name)}選手が` : `${P.length}選手が`}チーム・オブ・ザ・ウィーク（TOTW）に選ばれました。</p><ul class="srev">${li}</ul><p class="nbtn"><a class="btn" href="#/match/${m.id}">MATCH REPORT</a></p>` }, new Date(m.date.getFullYear(), m.date.getMonth(), m.date.getDate() + 5)); });
  /* 月間ベストプレーヤー：月が変わった時点（ゲーム内の日付が翌月に入ったら）、翌月1日付けで発表 */
  const byM = {}; D.played.forEach(m => { if (m.date) (byM[`${m.date.getFullYear()}-${pad(m.date.getMonth() + 1)}`] = byM[`${m.date.getFullYear()}-${pad(m.date.getMonth() + 1)}`] || []).push(m); });
  const months = Object.keys(byM).sort();
  const gt = gameToday(), nowK = `${gt.getFullYear()}-${pad(gt.getMonth() + 1)}`;
  months.filter(k => k < nowK).forEach(k => { const L = byM[k], R = {};
    L.forEach(m => m.lu.forEach(l => { if (l.rating == null) return; const r = R[nameKey(l.name)] || (R[nameKey(l.name)] = { name: l.name, s: 0, n: 0, g: 0, a: 0 }); r.s += l.rating; r.n++; r.g += l.s["得点"] || 0; r.a += l.s["アシスト"] || 0; }));
    const need = Math.max(1, Math.ceil(L.length / 2)), rk = Object.values(R).filter(r => r.n >= need).sort((a, b) => b.s / b.n - a.s / a.n), top = rk[0]; if (!top) return;
    const rank3 = rk.slice(0, 3).map(r => ({ name: r.name, n: r.n, g: r.g, a: r.a, avg: r.s / r.n }));
    const last = L[L.length - 1], mo = parseInt(k.slice(5), 10);
    const st = [`公式戦${top.n}試合に出場`, top.g ? `${top.g}ゴール` : "", top.a ? `${top.a}アシスト` : ""].filter(Boolean).join("、");
    push(last, `r-mvp-${k}`, `${top.name}選手 ${mo}月度クラブ月間MVP受賞`, { who: top.name, en: "MONTHLY MVP", club_mvp: mo, rank3, st: { n: top.n, g: top.g, a: top.a, avg: top.s / top.n },
      html: `<p>${esc(clubName())}の${mo}月のクラブ月間MVPに、${esc(top.name)}選手が選ばれました。${mo}月は${st}しました。</p><p class="nbtn"><a class="btn" href="#/player/${pslug(top.name)}">PLAYER PROFILE</a></p>` }, new Date(parseInt(k, 10), mo, 1)); });
  /* シーズン途中の優勝決定・昇格決定（data.js の D.clinch） */
  const UP = { 4: "EFLリーグ1", 3: "EFLチャンピオンシップ", 2: "プレミアリーグ" };
  Object.entries(D.clinch || {}).forEach(([k, C]) => { const [se, lg] = k.split("\t"), up = UP[tier(lg)] || "上のリーグ";
    const base = x => x.m || D.played.filter(m => m.date <= x.d).pop(); if (!C.title && !C.promo) return;
    const lead = x => `${esc(clubName())}は、${x.m ? `${jd(x.m.date)}の${esc(x.m.opp)}戦の結果、` : `${jd(x.d)}の他会場の結果により、`}リーグ戦を${x.left}試合残して`;
    const rec = x => `（ここまで${x.w}勝${x.dr}分${x.l}敗・勝点${x.pts}）`;
    const both = C.title && C.promo && +C.title.d === +C.promo.d, jd = d => `${d.getMonth() + 1}月${d.getDate()}日`, nx2 = x => { const y = parseInt(x, 10) + 1; return `${y}-${String(y + 1).slice(2)}`; };
    if (C.promo && !both && base(C.promo)) push(base(C.promo), `r-promo-${se}`, `${up}への昇格が決定`, { club: true, big: "", en: "PROMOTED", lg, cr: C.promo, up,
      html: `<p>${lead(C.promo)}、${esc(nx2(se))}シーズンの${esc(up)}昇格が決まりました！${rec(C.promo)}</p><p>たくさんのご声援、ありがとうございます。優勝に向けて、残りの試合も応援よろしくお願いします。</p><p class="nbtn"><a class="btn" href="#/table">STANDINGS</a></p>` }, C.promo.d);
    if (C.title && base(C.title)) push(base(C.title), `r-clinch-${se}`, `${lg} 優勝決定`, { club: true, big: "", en: "CHAMPIONS", lg, cr: C.title,
      html: `<p>${lead(C.title)}、${esc(se)}シーズンの${esc(lg)}優勝${both && UP[tier(lg)] ? `と${esc(up)}への昇格` : ""}が決まりました！${rec(C.title)}</p><p>たくさんのご声援、ありがとうございました。残りの試合も応援よろしくお願いします。</p><p class="nbtn"><a class="btn" href="#/table">STANDINGS</a></p>` }, C.title.d);
  });
  /* シーズン終了のまとめと、昇格／優勝／降格（次のシーズンの試合が入ったら） */
  const SS = [...new Set(D.matches.map(m => m.season).filter(Boolean))].sort();
  SS.forEach((se, i) => {
    const nx = SS[i + 1]; if (!nx) return;
    const L = ofSeason(se); if (!L.length) return;
    const last = L[L.length - 1], r = record(L), lg = leagueOfSeason(se), nlg = leagueOfSeason(nx);
    const me = D.table.find(t => t.season === se && t.comp === lg && isMe(t.club));
    const P = playerAgg(L), top = M => (ranked(P, M)[0] || {}).p, tg = top(PM[0]), ta = top(PM[1]), tr = top(PM[3]);
    const t1 = tier(lg), t2 = tier(nlg);
    const mv = t1 && t2 && t1 !== t2 ? (t2 < t1 ? "up" : "down") : "";
    if (me && me.rank === 1) push(last, `r-ch-${se}`, `${lg} 優勝のお知らせ`, { club: true, big: "", en: "CHAMPIONS", html: `<p>${esc(clubName())}は、${esc(se)}シーズンの${esc(lg)}で優勝しました！（${me.w}勝${me.d}分${me.l}敗・勝点${me.pts}）</p><p class="nbtn"><a class="btn" href="#/table">STANDINGS</a></p>` });
    const pre = (D.clinch || {})[se + "\t" + lg] || {};
    if (mv && !(mv === "up" && (pre.promo || pre.title))) push(last, `r-mv-${se}`, mv === "up" ? `${nlg}への昇格が決定` : `${nlg}への降格が決定`, { club: true, big: "", en: mv === "up" ? "PROMOTED" : "RELEGATED",
      html: `<p>${esc(clubName())}は、${esc(se)}シーズンの${esc(lg)}を${me ? me.rank + "位" : ""}で終え、${esc(nx)}シーズンは${esc(nlg)}で戦うことが決まりました${mv === "up" ? "！" : "。"}</p><p class="nbtn"><a class="btn" href="#/table">STANDINGS</a></p>` });
    const li = (k, p, v) => p ? `<li><span>${k}</span><b>${esc(p.name)}</b>${v}</li>` : "";
    push(last, `r-ss-${se}`, `${se}シーズン 全日程終了のお知らせ`, { club: true, big: "", en: "SEASON REVIEW",
      html: `<p>${esc(clubName())}の${esc(se)}シーズンの全日程が終了しました。</p>
        <ul class="srev">${me ? `<li><span>${esc(lg)}</span><b>${me.rank}位</b>勝点${me.pts}</li>` : ""}<li><span>公式戦</span><b>${r.n}試合 ${r.w}勝${r.d}分${r.l}敗</b>得点${r.gf} 失点${r.ga}</li>
        ${li("チーム得点王", tg, `${ranked(P, PM[0])[0] ? ranked(P, PM[0])[0].v : ""}ゴール`)}${li("アシスト王", ta, `${ranked(P, PM[1])[0] ? ranked(P, PM[1])[0].v : ""}アシスト`)}${li("平均評価1位", tr, ranked(P, PM[3])[0] ? fmtN(ranked(P, PM[3])[0].v, 2) : "")}</ul>
        <p>今シーズンも応援ありがとうございました。</p><p class="nbtn"><a class="btn" href="#/stats">STATS</a></p>` }, last.date);
  });
  return N;
}
/* ハットトリック・連勝／無敗・クラブ最年少・MOM */
function ageTxt(birth, d) {
  let y = d.getFullYear() - birth.getFullYear(); const b = new Date(d.getFullYear(), birth.getMonth(), birth.getDate()); if (b > d) { y--; b.setFullYear(b.getFullYear() - 1); }
  return { y, days: Math.round((d - b) / 864e5), ms: d - birth };
}
function milestones2() {
  const N = [], mom = {}, ht = {}, rec = { win: 0, unb: 0 }, yng = { debut: null, goal: null }, seen = new Set();
  let win = 0, unb = 0;
  const push = (m, id, t, ms) => N.push({ id, d: m.date, cat: "RECORD", m0: m, ms, t });
  D.played.forEach((m, mi) => {
    /* 通算ハットトリック回数（1試合ごとの記事は出さない）。MOMと同じく5回目・10回目、以降10回ごと */
    m.scorers.filter(x => x.n >= 3 && !/オウン/.test(x.name)).forEach(x => { const k = nameKey(x.name), c = (ht[k] = (ht[k] || 0) + 1);
      if (c === 5 || (c >= 10 && c % 10 === 0)) push(m, `r-hts-${k}-${c}`, `${x.name}選手 公式戦通算${c}回目のハットトリック`,
        { who: x.name, big: c, en: "HAT-TRICKS", txt: `${x.name}選手が公式戦通算${c}回目のハットトリックを達成しました。` }); });
    /* 連勝・無敗 */
    win = m.res === "W" ? win + 1 : 0; unb = m.res === "L" ? 0 : unb + 1;
    const ws = [5, 7, 10, 15, 20].includes(win);
    if (ws) { const nr = win > rec.win && rec.win >= 3; push(m, `r-ws-${m.id}`, `公式戦${win}連勝${nr ? "（クラブ新記録）" : ""}`, { club: true, big: win, en: "WINS IN A ROW", txt: `${clubName()}は${nr ? "クラブ新記録となる" : ""}${win}連勝を達成しました。` }); }
    if (!ws && unb >= 10 && unb % 5 === 0) { const nr = unb > rec.unb && rec.unb >= 10; push(m, `r-ub-${m.id}`, `公式戦${unb}試合無敗${nr ? "（クラブ新記録）" : ""}`, { club: true, big: unb, en: "UNBEATEN", txt: `${clubName()}は${nr ? "クラブ新記録となる" : ""}公式戦${unb}試合無敗となりました。` }); }
    rec.win = Math.max(rec.win, win); rec.unb = Math.max(rec.unb, unb);
    /* クラブ最年少（デビュー・ゴール）。最初の記録は20歳以下のときだけ記事にする */
    /* 1試合につき、その試合で一番若い選手だけを比べる（同じ試合で記録が何度も更新されないように） */
    const chk = (kind, names) => { let best = null;
      names.forEach(name => { const p = prof(name); if (!p || !p.birth || !m.date) return; const a = ageTxt(p.birth, m.date); if (!best || a.ms < best.a.ms) best = { name, a }; });
      if (!best) return; const { name, a } = best, cur = yng[kind];
      if (!cur || a.ms < cur) { if (cur || a.y < 21) push(m, `r-yg-${kind}-${m.id}-${nameKey(name)}`, `${name}選手 クラブ史上最年少${kind === "debut" ? "デビュー" : "ゴール"}`,
        { who: name, big: a.y, en: "YEARS OLD", sub: `${a.y}歳${a.days}日`, txt: `${name}選手が${a.y}歳${a.days}日で${kind === "debut" ? "トップチームデビュー" : "ゴール"}を記録し、${clubName()}史上最年少記録を更新しました。` });
        yng[kind] = a.ms; } };
    const deb = [];
    m.lu.filter(l => l.role !== "ベンチ").forEach(l => { const k = nameKey(l.name); if (!seen.has(k)) { seen.add(k); if (newcomer(l.name)) deb.push(l.name); } });
    chk("debut", deb);
    chk("goal", m.scorers.filter(x => !/オウン/.test(x.name)).map(x => x.name));
    /* MOM */
    if (m.mom && !(m.momL && m.momL.side === "opp")) { const k = nameKey(m.mom), c = (mom[k] = (mom[k] || 0) + 1);
      if (c === 5 || (c >= 10 && c % 10 === 0)) { const pp = newcomer(m.mom) ? "" : clubName() + "での"; push(m, `r-mom-${k}-${c}`, `${m.mom}選手 通算${c}回目のMOM`, { who: m.mom, big: c, en: "MOM", txt: `${m.mom}選手が${pp}通算${c}回目のMOMに選ばれました。` }); } }
  });
  return N;
}
function buildNews() {
  const N = [];
  D.played.forEach(m => N.push({ id: "m" + m.id, d: m.date, cat: "MATCH", m, kind: "result", t: `${roundTitle(m)} vs ${m.opp}` }));
  const nx = D.matches.find(m => !m.played), lp = D.played[D.played.length - 1];
  /* 試合情報：試合が終わっても記事は残す。発表日は前の試合の日（最初の試合は試合の7日前） */
  const MS = [...D.matches].filter(m => m.date).sort((a, b) => a.date - b.date);
  MS.forEach((m, i) => { if (!m.played && m !== nx) return; const pv = MS[i - 1], d = pv ? pv.date : new Date(m.date.getFullYear(), m.date.getMonth(), m.date.getDate() - 7);
    N.push({ id: "n" + m.id, d, cat: "MATCH", m, kind: "info", top: m === nx ? 1 : 0, t: `${roundTitle(m)} vs ${m.opp}` }); });
  const TT = { 加入: n => `${n}選手 加入のお知らせ`, レンタル加入: n => `${n}選手 レンタル加入のお知らせ`, レンタル復帰: n => `${n}選手 レンタル移籍からの復帰のお知らせ`,
    ユース昇格: n => `${n}選手 トップチーム昇格のお知らせ`, 契約延長: n => `${n}選手 契約更新のお知らせ`,
    退団: (n, c) => c ? `${n}選手 ${c}へ完全移籍のお知らせ` : `${n}選手 退団のお知らせ`, 契約満了: n => `${n}選手 契約満了のお知らせ`, 引退: n => `${n}選手 現役引退のお知らせ`, レンタル移籍: (n, c) => `${n}選手 ${c ? c + "へ" : ""}レンタル移籍のお知らせ` };
  const YO = D.trans.filter(t => t.kind === "ユース昇格").sort((x, y) => (x.date || 0) - (y.date || 0) || x.i - y.i);
  /* 昇格の記録がないアカデミー出身（初期メンバー）を先に数える */
  const Y0 = D.players.filter(p => !YO.some(t => same(t.name, p.name)) && seniorFrom(prof(p.name) || p) && (p.schools || []).some(x => x[0] === "高校" && x[1] && x[1].includes(clubName()))).length;
  D.trans.forEach(t => N.push({ id: "t" + t.i, d: t.date, cat: "TRANSFER", tr: t, yno: t.kind === "ユース昇格" ? Y0 + YO.indexOf(t) + 1 : 0, t: (TT[t.kind] || (n => `${n}選手 ${t.kind}のお知らせ`))(t.name, t.club) }));
  D.seasons.forEach(s => {
    const last = D.played.filter(m => m.season === s.season).pop();
    String(s.titles || "").split(/[、,，\/／]/).map(x => x.trim()).filter(Boolean).forEach((t, k) => N.push({ id: "c" + s.season + "-" + k, d: last && last.date, cat: "CLUB", title: t, season: s.season, top: 1, t: `${t} 優勝のお知らせ` }));
  });
  /* 個人タイトル（リーグの月間MVPなど）：発表日が入っている行をニュースに */
  (D.awards || []).forEach((a, i) => { if (!a.date) return; const mon = parseInt(String(a.month).replace(/\D/g, ""), 10), lg = a.comp || "", mo = mon ? `${mon}月の` : "";
    const monthly = /月間/.test(a.title);
    N.push({ id: "aw" + i, d: a.date, cat: "RECORD", ms: { who: a.name, en: monthly ? "MONTHLY MVP" : "AWARD", awm: monthly && mon ? { mon, y: a.date.getMonth() + 1 >= mon ? a.date.getFullYear() : a.date.getFullYear() - 1, comp: lg } : null, tag: [lg, mon && monthly ? MON_EN[mon - 1] : ""].filter(Boolean).join("　"),
      html: `<p>${esc(a.name)}選手が、${esc(lg)}${lg ? "の" : ""}${mo}${esc(a.title)}に選ばれました。${a.memo ? esc(a.memo) : ""}</p><p class="nbtn"><a class="btn" href="#/player/${pslug(a.name)}">PLAYER PROFILE</a></p>` },
      t: `${a.name}選手 ${lg ? lg + " " : ""}${mon ? `${mon}月度` : ""}${a.title}受賞のお知らせ` }); });
  /* 買収・クラブ名変更（最初のニュース） */
  if (oldName() && renameDate()) N.push({ id: "rename", d: renameDate(), cat: "CLUB", rename: true, t: `クラブ名変更のお知らせ` });
  (D.inj || []).forEach(x => N.push({ id: "i" + x.i, d: x.date, cat: "CLUB", inj: x, t: `${x.name}選手の負傷について` }));
  /* 移籍報道：クラブの「一部報道について」。同じ選手・同じクラブの報道は最初の1回だけ記事にする */
  const RS = new Set();
  (D.rumors || []).forEach(x => { const k = nameKey(x.name) + "|" + nameKey(x.club); if (RS.has(k)) return; RS.add(k);
    N.push({ id: "u" + x.i, d: x.date, cat: "TRANSFER", rm: x, t: `${x.name}選手に関する一部報道について` }); });
  birthdays().forEach(b => N.push({ id: b.id, d: b.d, cat: "CLUB", bd: b, t: `${b.p.name}選手 誕生日のお知らせ` }));
  N.push(...milestones());
  N.forEach(n => { if (n.d) n.at = newsAt(n); });
  /* ゲーム内の日付より先のもの（試合の5日後に発表するTOTWなど）は、その日になるまで出さない。Twitterも同じ */
  const lim = new Date(gameToday().getFullYear(), gameToday().getMonth(), gameToday().getDate(), 23, 59);
  return N.filter(n => n.d && n.at <= lim).sort((a, b) => b.at - a.at || (b.top || 0) - (a.top || 0) || (a.cat === "MATCH" ? -1 : 0));
}

/* 誕生日：トップチームに上がってからの誕生日（在籍中・レンタル中・退団後）。ニュースとTwitterで使う */
const posGroup = pos => { const p = pos || ""; return !p ? "" : p === "GK" ? "GK" : /B$|CB|SW/.test(p) ? "DF" : /M$|CM|DM|AM/.test(p) ? "MF" : "FW"; };
function birthdays() {
  const st0 = renameDate() || (D.played[0] && D.played[0].date), now = gameToday(), R = [];
  if (!st0) return R;
  D.players.forEach(p => {
    if (!p.birth) return;
    for (let y = st0.getFullYear(); y <= now.getFullYear(); y++) {
      const d = new Date(y, p.birth.getMonth(), p.birth.getDate()); if (d < st0 || d > now) continue;
      const T = D.trans.filter(t => same(t.name, p.name)), ed = t => t.start || t.date;
      if (T.some(t => /^(ユース昇格|加入|レンタル加入)$/.test(t.kind) && ed(t) > d)) continue;  // まだトップチームにいない
      const lv = T.filter(t => isLeave(t.kind) && ed(t) <= d).pop();
      const loan = !lv && T.filter(t => t.kind === "レンタル移籍" && ed(t) <= d).find(t => { const e2 = t.months ? loanEnd(ed(t), t.months) : null; return !e2 || e2 >= d; });
      const nowClub = lv ? (D.loans.filter(x => same(x.name, p.name) && x.moved).pop() || {}).club || (lv.kind === "退団" ? lv.club : "") : "";
      R.push({ id: `bd-${nameKey(p.name)}-${y}`, d, p, ag: y - p.birth.getFullYear(), lv, ly: lv ? ed(lv).getFullYear() : 0, loan, nowClub, pos: posGroup(p.pos) });
    }
  });
  return R;
}

/* ---------- 時刻（ニュースとTwitterで同じ時刻を使う） ---------- */
const atHM = (d, hh, mm) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm || 0);
const addMin = (d, min) => new Date(d.getTime() + min * 6e4);
const kickAt = m => { const [h, mi] = String(kickoff(m) || "15:00").split(":").map(Number); return atHM(m.date, isNaN(h) ? 15 : h, mi || 0); };
/* 試合の長さ（分）：出場選手の一番長い出場時間（アディショナルタイム込み）。なければ90分（延長は120分）。最後の出来事の分より短くはしない */
const playMin = m => { const ET = (m.ev || []).some(e => e.kind === "延長開始");
  const mx = Math.max(0, ...[...(m.lu || []), ...(m.luOpp || [])].map(l => (l.s && l.s["出場時間"]) || 0), ...(m.ev || []).filter(e => !/^PK戦/.test(e.kind) && e.mn > 0 && e.mn <= 130).map(e => e.mn));
  return mx >= 60 ? mx : ET ? 120 : 90; };
/* 試合の中の時刻：「45+2」は前半のアディショナルタイム。後半は前半の追加分（2分）とハーフタイム20分、延長はさらに休み5分を足す */
const HT_BREAK = 20, ET_BREAK = 5, FH_ADD = 2;
/* 前半の追加タイム：最低2分。前半の最後の出来事（45+2など）より1分は長くとる */
const fhAdd = m => Math.max(FH_ADD, ...(m.ev || []).filter(e => e.mn >= 45 && e.mn < 45.5).map(e => Math.round((e.mn - 45) * 100) + 1));
const matchClock = (m, mn) => { const b = Math.floor(mn), ad = Math.round((mn - b) * 100), ET = (m.ev || []).some(e => e.kind === "延長開始");
  return addMin(kickAt(m), b + ad + (b > 45 ? fhAdd(m) + HT_BREAK : 0) + (b > 90 && ET ? ET_BREAK : 0)); };
/* 試合終了：キックオフ＋試合の長さ＋ハーフタイム。最後の出来事より後になるようにする（PK戦があれば＋10分） */
const ftAt = m => { const ev = (m.ev || []).filter(e => !/^PK戦/.test(e.kind) && e.mn > 0 && e.mn <= 130);
  const t = Math.max(addMin(kickAt(m), playMin(m) + HT_BREAK + ((m.ev || []).some(e => e.kind === "延長開始") ? ET_BREAK : 0)), ...ev.map(e => matchClock(m, e.mn)));
  return addMin(new Date(t), 2 + (m.pk ? 10 : 0)); };
/* ハーフタイム：前半終了（45分＋追加タイム）の1分後 */
const htAt = m => addMin(matchClock(m, 45 + fhAdd(m) / 100), 1);
function newsAt(n) {
  if (n.cat === "MATCH" && n.kind === "result") return addMin(ftAt(n.m), 15);  // 試合結果：試合終了の15分後
  if (n.cat === "MATCH" && n.kind === "info") { const pv = D.played.filter(m => m.date && dKey(m.date) === dKey(n.d)).pop();
    return pv ? addMin(ftAt(pv), 90) : atHM(n.d, 12); }  // 試合情報：前の試合が終わった1時間半後（前の試合がない日は12時）
  if (n.bd || (n.tr && n.tr.kind === "ユース昇格")) return atHM(n.d, 9);  // 誕生日・トップ昇格：朝9時
  if (n.m0 && dKey(n.m0.date) !== dKey(n.d)) return atHM(n.d, 12);  // 試合の何日か後に発表するもの（TOTWなど）：その日の12時
  if (n.m0) return addMin(ftAt(n.m0), 40);  // 試合での記録：試合終了の40分後
  return atHM(n.d, 18);  // そのほか：18時
}
