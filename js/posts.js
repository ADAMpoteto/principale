/* Twitter：クラブ公式アカウントのツイート（シートのデータから自動で作る） */

const xAcc = () => ({ name: String(clubName()), id: "@" + String(clubName()).replace(/[^A-Za-z0-9_]/g, "") });
/* 選手のハッシュタグ（#徳田隼人） */
const xPT = (...ns) => ns.filter(Boolean).map(n => "#" + String(n).replace(/[\s・]/g, "")).join(" ");
const xShort = c => { const x = D.clubs[nameKey(c)]; return (x && x.short) || String(c).replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase(); };
const xClubTag = () => String(clubName()).replace(/[\s・.]/g, "");
const xTag = m => { const h = homeAway(m); return `#${xShort(h.home)}${xShort(h.away)}`; };
const xAt = (d, hh, mm) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm || 0);
const xKick = m => { const [h, mi] = String(kickoff(m) || "15:00").split(":").map(Number); return xAt(m.date, isNaN(h) ? 15 : h, mi || 0); };
const xAdd = (d, min) => new Date(d.getTime() + min * 6e4);
/* 試合の中の時刻：後半はハーフタイムの15分を足す */
const xMinT = (m, mn) => xAdd(matchClock(m, mn || 0), 1);  /* 後半はハーフタイム20分を足す（news-data.js） */
const xScore = (m, g) => { const h = homeAway(m), hs = h.hs === "me" ? g.me : g.opp, as = h.hs === "me" ? g.opp : g.me; return `${h.home} ${hs}-${as} ${h.away}`; };
/* いいね数など：同じ投稿は毎回同じ数字（IDから作る）。クラブの注目度は月ごとに少しずつ上がる */
function xHash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
function xEng(p) {
  const r = k => xHash(p.id + k);
  const likes = Math.round(p.w * (xFollowers(p.t) / 6000) * (0.7 + r("l") * 0.6));  /* その時点のフォロワー数に比例 */
  return { likes, rt: Math.round(likes * (0.1 + r("r") * 0.1)), rep: Math.round(likes * (0.015 + r("p") * 0.03)), view: Math.round(likes * (16 + r("v") * 14)) };
}
/* フォロワー数：クラブの人気（試合の結果・得点・優勝・リーグの格・観客数）で増える */
const XF = {};
function xFollowers(at) {
  const now = at || xAt(gameToday(), 23, 59), key = +now; if (XF[key] != null) return XF[key]; tierK = lg => /プレミア/.test(lg) ? 12 : /チャンピオンシップ/.test(lg) ? 5 : /リーグ1/.test(lg) ? 2.2 : 1;
  let f = 1800;
  D.played.filter(m => ftAt(m) <= now).forEach(m => { const k = tierK(clubInfo(clubName()).league || "") * (/カップ|トロフィー|シールド|UEFA/.test(m.comp || "") ? 1.3 : 1);
    f += k * ({ W: 420, D: 160, L: 60 }[m.pkRes || m.res] || 0) + k * 45 * (m.gf || 0) + (m.att ? m.att * 0.02 : 0); });
  D.seasons.forEach(s => { f += String(s.titles || "").split(/[、,，\/／]/).filter(x => x.trim()).length * 25000; });
  f += D.trans.filter(t => t.date <= now && /^(加入|ユース昇格|レンタル加入)$/.test(t.kind)).length * 150;
  return XF[key] = Math.round(f);
}
const xNum = n => n >= 1e4 ? (Math.round(n / 1e3) / 10).toFixed(1).replace(/\.0$/, "") + "万" : n.toLocaleString();

function buildPosts() {
  const P = [], add = (id, t, w, text, o = {}) => { if (t && !isNaN(t)) P.push({ id, t, w, text, seq: P.length, ...o }); };  /* seq：同じ時刻なら出来事の順（後に起きたものを上に） */
  const club = clubName();
  /* ---------- 試合 ---------- */
  D.matches.filter(m => m.date).forEach(m => {
    const h = homeAway(m), rt = roundTitle(m), tag = `#${xClubTag()} #${String(m.comp || "").replace(/[\s・]/g, "")} ${xTag(m)}`.replace(/# /g, "");
    /* 前日：試合の告知 */
    add(`pv-${m.id}`, xAt(new Date(m.date.getTime() - 864e5), 18), 500,
      `【NEXT MATCH】\n明日は${rt}！\n\n🆚\uFE0F ${m.opp}（${m.ha === "A" ? "AWAY" : "HOME"}）\n🏟 ${venue(m) || "-"}\n⏰ ${kickoff(m) || "-"} KICK OFF\n\n${tag}`, { m, kind: "match", sb: { vs: true, lab: "NEXT MATCH" }, link: `#/match/${m.id}` });
    if (!m.played) return;
    /* スタメン発表：キックオフの1時間前。画像（スタメン11人と控え） */
    if (m.lu.some(l => l.role === "先発")) add(`xi-${m.id}`, xAdd(xKick(m), -60), 1300, `【STARTING XI】\n${rt}\nvs ${m.opp}\n\n本日のスターティングメンバーはこちら！\n\n${tag}`, { m, kind: "match", xi: true, link: `#/match/${m.id}` });
    add(`ko-${m.id}`, xKick(m), 350, `KICK OFF⚽️\n${h.home} vs ${h.away}\n\n${tag}`, { m, kind: "match", sb: { g: { me: 0, opp: 0 }, lab: "KICK OFF", upto: -2 } });
    /* ゴール・退場：試合経過から */
    const g = { me: 0, opp: 0 }, ev = [...m.ev].sort((a, b) => a.ord - b.ord || a.i - b.i);
    let ht = null;
    ev.forEach(e => {
      if (e.kind === "前半終了") ht = { ...g };
      if (/^PK戦/.test(e.kind) || !e.side) return;
      if (isGoal(e)) { g[e.side]++;
        const mn = e.min ? `${e.min}'` : "";
        if (e.side === "me") add(`g-${m.id}-${e.i}`, xMinT(m, e.mn), 1700, `GOOOAL!!!!⚽️🔥\n\n${mn} ${e.kind === "オウンゴール" ? "オウンゴール" : e.player}${e.rel ? `（${e.rel}）` : ""}${/PK/.test(e.kind) ? " PK" : ""}\n\n${xScore(m, g)}\n${tag}${e.kind === "オウンゴール" ? "" : " " + xPT(e.player, e.rel)}`, { m, kind: "match", hero: e.kind === "オウンゴール" ? null : { word: "GOAL", name: e.player, min: e.min }, sb: e.kind === "オウンゴール" ? { g: { ...g }, lab: "GOAL", upto: e.ord } : null });
        else add(`g-${m.id}-${e.i}`, xMinT(m, e.mn), 300, `${mn} 失点\n\n${xScore(m, g)}\n${tag}`, { m, kind: "match", sb: { g: { ...g }, lab: "GOAL", upto: e.ord, opp: true } });
      }
      /* 選手交代：同じ時間の交代はまとめて1ツイート */
      if (e.kind === "交代" && e.side === "me" && e.player) {
        const grp = ev.filter(x => x.kind === "交代" && x.side === "me" && x.player && x.mn === e.mn);
        if (grp[0] === e) {
          add(`sub-${m.id}-${e.i}`, xMinT(m, e.mn), 400, `🔄 選手交代${e.min ? ` ${e.min}'` : ""}\n\n${grp.map(x => `IN ${x.player}${x.rel ? `\nOUT ${x.rel}` : ""}`).join("\n\n")}\n\n${tag} ${xPT(...grp.flatMap(x => [x.player, x.rel].filter(Boolean)))}`, { m, kind: "match" }); }
      }
      if (e.kind === "退場" && e.side === "me") add(`rc-${m.id}-${e.i}`, xMinT(m, e.mn), 300, `${e.min ? e.min + "' " : ""}${e.player}選手が退場となりました。\n\n${xScore(m, g)}\n${tag}`, { m, kind: "match" });
    });
    if (!ht && m.ev.length) { const gg = { me: 0, opp: 0 }; m.ev.filter(e => isGoal(e) && e.mn <= 45 && !/^PK戦/.test(e.kind)).forEach(e => gg[e.side]++); ht = gg; }
    if (ht) add(`ht-${m.id}`, htAt(m), 450, `HALF TIME\n\n${xScore(m, ht)}\n\n後半も熱い応援をお願いします！\n${tag}`, { m, kind: "match", sb: { g: ht, lab: "HALF TIME", upto: 45.98 } });
    /* 試合終了 */
    const res = m.pkRes || m.res, end = ftAt(m);
    const sc = m.ev.filter(e => e.side === "me" && isGoal(e) && !/^PK戦/.test(e.kind)).map(e => `${e.min ? e.min + "' " : ""}${e.kind === "オウンゴール" ? "オウンゴール" : e.player}`);
    const msg = res === "W" ? "勝利！！\nたくさんのご声援、ありがとうございました！" : res === "D" ? "引き分けで試合終了。\nご声援ありがとうございました。" : "悔しい敗戦となりました。\n次戦も共に戦いましょう。";
    add(`ft-${m.id}`, end, res === "W" ? 2600 : res === "D" ? 1300 : 1000,
      `FULL TIME\n${rt}\n\n${h.home} ${m.ha === "A" ? m.ga : m.gf}-${m.ha === "A" ? m.gf : m.ga} ${h.away}${m.pk ? `\n（PK ${m.ha === "A" ? m.pk.b + "-" + m.pk.a : m.pk.a + "-" + m.pk.b}）` : ""}${sc.length ? `\n\n⚽️ ${sc.join("\n⚽️ ")}` : ""}\n\n${msg}\n${tag}`,
      { m, kind: "match", sb: { g: { me: m.gf, opp: m.ga }, lab: "FULL TIME", pk: m.pk, upto: 9998, ft: true }, link: `#/match/${m.id}` });
    if (m.mom && m.lu.some(l => same(l.name, m.mom))) add(`mom-${m.id}`, xAdd(end, 25), 1000,
      `🏅MAN OF THE MATCH🏅\n\n本日のマンオブザマッチは、${m.mom}選手が選出されました！\n\n${tag} ${xPT(m.mom)}`, { m, kind: "match", hero: { word: "MOM", name: m.mom, kick: "MAN OF THE MATCH" } });
    if (ytInfo(m.video)) add(`hl-${m.id}`, xAdd(end, 90), 800, `【HIGHLIGHTS】\n${rt} vs ${m.opp}\n\nハイライト動画を公開しました！\n${tag}`, { m, kind: "match", yt: m.video, link: `#/match/${m.id}` });
  });
  /* ---------- ニュース（試合以外） ---------- */
  const NW = { TRANSFER: 1800, RECORD: 1100, CLUB: 900 };
  buildNews().filter(n => n.cat !== "MATCH" && !n.bd && n.d).forEach(n => {
    const t = n.at || xAt(n.d, 18);  /* ニュースと同じ時刻 */
    const EM = { CLUB: "📢", ACADEMY: "🎓", CONTRACT: "✍️", LOAN: "✈️", TRANSFER: "👋", FIRST: "🎉", TEAMREC: "📊", RECORD: "📊", AWARD: "🏆", MEDICAL: "🏥", RUMOR: "📢" }, c = ncat(n);
    const lab = `${EM[c] || "📢"} ${NCAT[c] || "お知らせ"}`;  /* ニュースのカテゴリーと同じ名前 */
    /* 優勝決定・昇格決定：専用の文 */
    if (/^r-(clinch|promo)-/.test(n.id)) { const ch = /^r-clinch/.test(n.id), lg = String(n.t).replace(/ 優勝決定$|への昇格が決定$/, "");
      add(`n-${n.id}`, t, ch ? 6000 : 4000, ch ? `🏆🏆🏆 CHAMPIONS 🏆🏆🏆\n\n${lg} 優勝決定！！\n\nたくさんのご声援、本当にありがとうございました！\n残りの試合も応援よろしくお願いします🔥\n#${xClubTag()} #${lg.replace(/[\s・]/g, "")} #CHAMPIONS`
        : `🎉 PROMOTED 🎉\n\n来季の${lg}昇格が決定しました！\n\nたくさんのご声援、ありがとうございます！\n目指すは優勝、残りの試合も応援よろしくお願いします🔥\n#${xClubTag()}`, { kind: "news", news: n, link: `#/news/${encodeURIComponent(n.id)}` });
      return; }
    if (n.ms && n.ms.totw && n.m0) { const P = n.ms.totw, m0 = n.m0;  /* TOTW：専用の文 */
      add(`n-${n.id}`, t, 1200, `【🏆 TEAM OF THE WEEK】\n${roundTitle(m0)} ${m0.opp}戦での活躍が評価され、\n${P.map(x => `${posGroup(x.pos) ? posGroup(x.pos) + " " : ""}${x.name}選手`).join("\n")}\nがチーム・オブ・ザ・ウィークに選出されました！\n\nおめでとうございます👏\n#${xClubTag()} #TOTW ${xPT(...P.map(x => x.name))}`, { kind: "news", news: n, link: `#/news/${encodeURIComponent(n.id)}` });
      return; }
    add(`n-${n.id}`, t, (NW[n.cat] || 900) * (n.rm ? 1.4 : n.title ? 3 : 1), `【${lab}】\n${n.t}\n\n詳しくはクラブ公式サイトをご覧ください👇\n#${xClubTag()}${(() => { const w = (n.tr || n.inj || n.rm || {}).name || (n.ms || {}).who; return w ? " " + xPT(w) : ""; })()}`, { kind: "news", news: n, link: `#/news/${encodeURIComponent(n.id)}` });
  });
  /* ---------- 誕生日（在籍中の選手、退団した選手、レンタル中の選手） ---------- */
  const now = gameToday();
  birthdays().forEach(b => { const p = b.p, md = `${b.d.getMonth() + 1}月${b.d.getDate()}日`, tg = `\n#${xClubTag()} ${xPT(p.name)}`;
    const text = b.lv ? `🎂HAPPY BIRTHDAY🎂\n\n本日${md}は、${b.ly}年まで${club}でプレーした\n${p.name}選手の${b.ag}歳の誕生日です！\n${b.lv.kind !== "引退" && b.nowClub ? `\n現在は${b.nowClub}で活躍中です。\n` : ""}\nおめでとうございます🎉${tg}`
      : b.loan ? `🎂HAPPY BIRTHDAY🎂\n\n本日${md}は、${b.loan.club}へレンタル移籍中の\n${p.name}選手の${b.ag}歳の誕生日です！\n\nおめでとうございます🎉${tg}`
      : `🎂HAPPY BIRTHDAY🎂\n\n本日${md}は\n${b.pos ? b.pos + " " : ""}${p.name}選手の${b.ag}歳の誕生日です！\n\nおめでとうございます🎉\n素敵な1年になりますように！${tg}`;
    add(b.id, newsAt({ bd: b, d: b.d }), b.lv ? 700 : 1000, text, { kind: "bday", face: p.name, away: false, cardK: md, cardH: "HAPPY BIRTHDAY", cardX: `${b.ag}歳`, cardCls: "xp-bd", link: `#/news/${b.id}` });
  });
  const lim = xAt(now, 23, 59);
  return P.filter(p => p.t <= lim).sort((a, b) => b.t - a.t || b.seq - a.seq);
}

/* ---------- 表示 ---------- */
const XI = {
  ck: `<svg viewBox="0 0 24 24" aria-label="公式"><path d="M12 1.5l2.6 1.9 3.2-.2 1 3.1 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3.1-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3.1L2.5 15.9l.9-3.1-.9-3.1 2.7-1.8 1-3.1 3.2.2z"/><path d="M8 12.3l2.6 2.6L16.2 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  rep: `<svg viewBox="0 0 24 24"><path d="M4 11.5a7.5 7 0 0 1 7.5-7h1a7.5 7 0 0 1 0 15H11l-4.5 3v-4A7 7 0 0 1 4 11.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  rt: `<svg viewBox="0 0 24 24"><path d="M7 5l-3 3 3 3M4 8h11a4 4 0 0 1 4 4v1M17 19l3-3-3-3M20 16H9a4 4 0 0 1-4-4v-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  like: `<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  bm: `<svg viewBox="0 0 24 24"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  sh: `<svg viewBox="0 0 24 24"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 13v6.5h14V13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  cal: `<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  pin: `<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
  lnk: `<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  ball: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5l3.5 2.6-1.3 4.1H9.8l-1.3-4.1z" fill="currentColor"/></svg>`,
  view: `<svg viewBox="0 0 24 24"><path d="M5 20V12M10 20V6M15 20v-9M20 20V4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
};
/* リンクの表示：Twitterのように長いURLは途中で省略 */
const xUrl = h => { const u = (location.host || "principale") + location.pathname.replace(/index\.html$/, "") + h; return u.length > 34 ? u.slice(0, 33) + "…" : u; };
const xTime = d => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
/* 絵文字はカラー絵文字のフォントで出す（日本語フォントの白黒の字にならないように） */
const xText = s => esc(s).replace(/(\p{Extended_Pictographic}|[\u{1F170}-\u{1F251}])\uFE0F?/gu, m => `<span class="xe">${m.includes("\uFE0F") ? m : m + "\uFE0F"}</span>`).replace(/(#[^\s#\d][^\s#]*)/g, `<span class="xp-tag">$1</span>`).replace(/\n/g, "<br>");
function xMedia(p) { return xMedia0(p).replace(/^\s*<a (class="xp-md[^"]*")(?: href="[^"]*")?/, "<div $1").replace(/<\/a>\s*$/, "</div>"); }
function xMedia0(p) {
  if (p.yt) return `<div class="xp-md">${ytBox(p.yt, "xp-yt")}</div>`;
  if (p.xi) return xXI(p.m);
  if (p.hero) return xHero(p.m, p.hero);
  if (p.sb) return xSB(p.m, p.sb);
  if (p.card) { const m = p.m, h = homeAway(m);
    return `<a class="xp-md xp-sc" href="#/match/${m.id}"><span class="xp-sc-c">${esc(roundTitle(m))}</span><span class="xp-sc-r"><span>${logo(h.home, "")}<i>${esc(h.home)}</i></span><b>${m.ha === "A" ? m.ga : m.gf}<em>-</em>${m.ha === "A" ? m.gf : m.ga}</b><span>${logo(h.away, "")}<i>${esc(h.away)}</i></span></span><span class="xp-sc-f">FULL TIME</span></a>`; }
  if (p.news) return `<div class="xp-md xp-ln">${newsThumb(p.news)}</div>`;
  if (p.face) { const pr = prof(p.face) || {};
    return `<a class="xp-md xp-pc ${p.cardCls || ""}" href="#/player/${pslug(p.face)}"><span class="xp-pc-t"><em>${esc(p.cardK || "")}</em><b>${esc(p.cardH || "")}</b><span class="xp-pc-n">${esc(pr.roma || p.face)}</span>${pr.roma ? `<small>${esc(p.face)}</small>` : ""}${p.cardX ? `<i>${esc(p.cardX)}</i>` : ""}</span>${face(p.face, "xp-pc-f", null, p.away)}</a>`; }
  return "";
}
/* スタメン画像：GK・DF・MF・FWの順（同じ中は背番号順）に3＋4＋4人、左上に対戦カードとキックオフ、下に控え */
function xXI(m) {
  const h = homeAway(m), grp = l => { const p = l.pos || ""; return p === "GK" ? 0 : /B$|CB|SW/.test(p) ? 1 : /M$|CM|DM|AM/.test(p) ? 2 : 3; };
  const st = m.lu.filter(l => l.role === "先発").sort((a, b) => grp(a) - grp(b) || (a.no ?? 999) - (b.no ?? 999)), sub = [...m.lu.filter(l => l.role === "途中出場"), ...(m.bench || [])].sort((a, b) => grp(a) - grp(b) || (a.no ?? 999) - (b.no ?? 999));
  const nm = name => { const pr = prof(name) || {}; return `<b>${esc(name)}</b>${pr.roma ? `<small>${esc(pr.roma)}</small>` : ""}`; };
  const card = l => `<div class="xi-c"><em>${l.no ?? ""}</em>${face(l.name, "xi-f")}<span class="xi-n">${nm(l.name)}</span></div>`;
  const sc = l => `<div class="xi-s"><em>${l.no ?? ""}</em>${face(l.name, "xi-f")}<b>${esc(l.name)}</b></div>`;
  return `<a class="xp-md xp-xi" href="#/match/${m.id}"><div class="xi">
    <div class="xi-hd"><b>STARTING <span>XI</span></b><i>${compLogo(m.comp, "xi-cl")}<span>${esc(m.comp || "")}${m.round ? `<br>${esc(/^\d+節$/.test(String(m.round).trim()) ? "第" + String(m.round).trim() : m.round)}` : ""}</span></i></div>
    <div class="xi-g"><div class="xi-info"><span>${logo(h.home, "")}${logo(h.away, "")}</span><b>${esc(kickoff(m) || "")}</b><small>KICK OFF</small><i>vs ${esc(m.opp)}</i></div>${st.map(card).join("")}</div>
    ${sub.length ? `<div class="xi-sub" style="--n:${Math.max(sub.length, 7)}">${sub.map(sc).join("")}</div>` : ""}
    <div class="xi-ft">${esc(String(D.conf["スローガン"] || clubName()).toUpperCase())}</div></div></a>`;
}
/* スコア画像（正方形）：上に見出しと大会、真ん中にエンブレムとスコア（試合前はVSと日時） */
function xSB(m, o) {
  const h = homeAway(m), me = D.conf["テーマカラー"] || "#2E95D6", col = c => isMe(c) ? me : oppColor(c);
  const sc = side => o.g[side === "home" ? h.hs : h.as];
  const pk = o.pk ? (m.ha === "A" ? `PK ${o.pk.b}-${o.pk.a}` : `PK ${o.pk.a}-${o.pk.b}`) : "";
  const rd = /^\d+節$/.test(String(m.round || "").trim()) ? "第" + String(m.round).trim() : (m.round || ""), d = m.date;
  return `<a class="xp-md xsq${o.opp ? " opp" : ""}" href="#/match/${m.id}" style="--hc:${col(h.home)};--ac:${col(h.away)}"><span class="xsq-bg"></span>
    <span class="xsq-hd"><b>${esc(o.lab)}</b></span>
    <span class="xsq-cp">${compLogo(m.comp, "xsq-cl")}<span>${esc(m.comp || "")}<br>${esc(rd)}</span></span>
    <span class="xsq-mid"><span class="xsq-t h">${logo(h.home, "")}</span>${o.vs ? `<b class="xsq-s xsq-vs">VS</b>` : `<b class="xsq-s">${sc("home")}<i></i>${sc("away")}</b>`}<span class="xsq-t a">${logo(h.away, "")}</span></span>
    ${o.vs ? `<span class="xsq-dt"><b>${d ? `${d.getMonth() + 1}.${d.getDate()}` : ""}<small>${d ? WDE[d.getDay()] : ""}</small></b><span>${esc(kickoff(m) || "")} KICK OFF</span><i>${esc(venue(m) || "")}</i></span>` : pk ? `<span class="xsq-pk">${pk}</span>` : ""}
    ${o.vs ? "" : `<span class="xsq-ft">${esc(String(D.conf["スローガン"] || clubName()).toUpperCase())}</span>`}</a>`;
}
/* ゴール・MOM画像：真ん中に大きな文字、その前に選手。上の真ん中に大会と節 */
function xHero(m, o) {
  const pr = prof(o.name) || {};
  return `<a class="xp-md xgl${o.word.length > 4 ? " long" : ""}" href="#/player/${pslug(o.name)}"><span class="xgl-bg"></span><b class="xgl-w">${esc(o.word)}</b>${face(o.name, "xgl-f")}
    <span class="xgl-top">${compLogo(m.comp, "xgl-cl")}<span>${esc(roundTitle(m))}</span></span>
    <span class="xgl-bt">${o.min ? `<em>${esc(o.min + "'")}</em>` : ""}<span class="xgl-n">${o.kick ? `<i>${esc(o.kick)}</i>` : ""}<b>${esc(pr.roma || o.name)}</b>${pr.roma ? `<small>${esc(o.name)}</small>` : ""}</span>${o.tag ? `<span class="xgl-tg">${esc(o.tag)}</span>` : ""}</span></a>`;
}
function xPost(p) {
  /* ハッシュタグは本文から抜き出して、一番下に1つずつ並べる */
  const TG = /#[^\s#\d][^\s#]*/g, tags = [...new Set(p.text.match(TG) || [])], body = p.text.replace(TG, "").split("\n").map(l => l.replace(/\s+$/, "")).join("\n").replace(/\n+$/, "");
  const a = xAcc(), e = xEng(p), go = p.link || (p.m ? `#/match/${p.m.id}` : "");
  return `<article class="xp"><div class="xp-av">${logo(clubName(), "")}</div><div class="xp-b">
    <div class="xp-h"><b>${esc(a.name)}</b><i class="xp-ck">${XI.ck}</i><span class="xp-id">${esc(a.id)}</span><span class="xp-dt"> · ${go ? `<a href="${go}">${xDate(p.t)}</a>` : xDate(p.t)}</span></div>
    <div class="xp-t">${xText(body)}${p.link ? `<br><a class="xp-url" href="${p.link}">${esc(xUrl(p.link))}</a>` : ""}${tags.length ? `<br><br>${tags.map(t => `<span class="xp-tag">${esc(t)}</span>`).join("<br>")}` : ""}</div>${xMedia(p)}
    <div class="xp-f"><span>${XI.rep}${xNum(e.rep)}</span><span class="xa-rt">${XI.rt}${xNum(e.rt)}</span><span class="xa-lk">${XI.like}${xNum(e.likes)}</span><span>${XI.view}${xNum(e.view)}</span></div>
  </div></article>`;
}
/* 日付：今年なら「12月29日」、前の年なら「2025年12月29日」（ゲーム内の日付が基準） */
const xDate = d => { const now = gameToday(); return (d.getFullYear() === now.getFullYear() ? `${d.getMonth() + 1}月${d.getDate()}日` : `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`) + ` ${d.getHours()}:${pad(d.getMinutes())}`; };
const xList = L => `<div class="xtl">${L.map(xPost).join("")}</div>`;

/* Twitterのページ：プロフィール（ヘッダー画像・アイコン・自己紹介・フォロー数）とツイート */
function vX() {
  const all = buildPosts(), n = ST.xn || 30, a = xAcc(), fol = new Set(D.played.map(m => nameKey(m.opp))).size, st = renameDate(), f = D.conf["創設年"];
  return `<div class="wrap xshell">${xLeft()}<div class="xwrap"><div class="xprof">
    <div class="xprof-bn"><b>${esc(String(D.conf["スローガン"] || clubName()).toUpperCase())}</b></div>
    <div class="xprof-av">${logo(clubName(), "")}</div>
    <div class="xprof-b"><b class="xprof-nm">${esc(a.name)}<i class="xp-ck">${XI.ck}</i></b><span class="xprof-id">${esc(a.id)}</span>
      <p class="xprof-bio">${esc(clubName())}の公式アカウントです。試合情報やクラブの最新ニュースをお届けします⚽️</p>
      <p class="xprof-mt">${D.conf["ホームスタジアム"] ? `<span>${XI.pin}${esc(D.conf["ホームスタジアム"])}</span>` : ""}<span>${XI.lnk}<a href="#/">${esc((location.host || "principale") + location.pathname.replace(/index\.html$/, ""))}</a></span>${f ? `<span>${XI.ball}${esc(f)}年創設</span>` : ""}${st ? `<span>${XI.cal}${st.getFullYear()}年${st.getMonth() + 1}月からTwitterを利用しています</span>` : ""}</p>
      <p class="xprof-n"><span><b>${xNum(fol)}</b> フォロー中</span><span><b>${xNum(xFollowers())}</b> フォロワー</span></p></div>
    <nav class="xtabs"><a class="on">ツイート<small>${xNum(all.length)}</small></a></nav></div>
    ${all.length ? xList(all.slice(0, n)) : `<div class="panel">${empty("ツイートはまだありません。")}</div>`}
    ${all.length > n ? `<p class="xmore"><a class="btn" href="javascript:void 0" id="xmore">もっと見る</a></p>` : ""}</div>${xRight(all)}</div>`;
}
/* PC：左のメニュー（Twitterの左の列）。項目はサイトの各ページへ */
const XN = {
  home: `<svg viewBox="0 0 24 24"><path d="M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5v-6h-6v6H4a.5.5 0 0 1-.5-.5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
  news: `<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M7 9h10M7 12.5h10M7 16h6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  match: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 7.5l3.5 2.6-1.3 4.1H9.8l-1.3-4.1z" fill="currentColor"/></svg>`,
  team: `<svg viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 5.5a3.2 3.2 0 0 1 0 6.2M18 14.8c2 .7 3.1 2.3 3.5 5.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  table: `<svg viewBox="0 0 24 24"><path d="M5 20V13M10 20V5M15 20v-9M20 20V8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  prof: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4" fill="currentColor"/><path d="M4 20.5c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5z" fill="currentColor"/></svg>`
};
function xLeft() {
  const a = xAcc(), L = [["#/", "home", "ホーム"], ["#/news", "news", "ニュース"], ["#/matches", "match", "試合"], ["#/squad", "team", "選手"], ["#/table", "table", "順位表"], ["#/x", "prof", "プロフィール", 1]];
  return `<aside class="xtl-l"><div class="xl-in"><a class="xl-logo" href="#/x">${logo(clubName(), "")}</a>
    ${L.map(([h, i, t, on]) => `<a class="xl-i${on ? " on" : ""}" href="${h}">${XN[i]}<span>${t}</span></a>`).join("")}
    <span class="xl-tw">ツイートする</span>
    <div class="xl-me">${logo(clubName(), "")}<span><b>${esc(a.name)}</b><small>${esc(a.id)}</small></span></div></div></aside>`;
}
/* PC：右の列（検索・トレンド・フォロー中のクラブ） */
function xRight(all) {
  const now = xAt(gameToday(), 23, 59), wk = all.filter(p => now - p.t < 7 * 864e5), C = {};
  wk.forEach(p => (p.text.match(/#[^\s#\d][^\s#]*/g) || []).forEach(t => { C[t] = (C[t] || 0) + xEng(p).rt + 20; }));
  const tr = Object.entries(C).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const nx = D.matches.filter(m => !m.played && m.date).slice(0, 3), seen = new Set();
  const fol = nx.filter(m => { const k = nameKey(m.opp); if (seen.has(k)) return false; seen.add(k); return true; });
  return `<aside class="xtl-r"><div class="xr-in"><div class="xr-s">${XI.view.replace(/M5 20V12M10 20V6M15 20v-9M20 20V4/, "")}<span>検索</span></div>
    ${tr.length ? `<div class="xr-b"><h3>いまどうしてる？</h3>${tr.map(([t, c], i) => `<div class="xr-t"><small>${i + 1}・サッカー・トレンド</small><b>${esc(t)}</b><small>${xNum(c * 3)}件のツイート</small></div>`).join("")}</div>` : ""}
    ${fol.length ? `<div class="xr-b"><h3>次の対戦相手</h3>${fol.map(m => `<a class="xr-u" href="#/match/${m.id}">${logo(m.opp, "")}<span><b>${esc(m.opp)}</b><small>@${esc(String(m.opp).replace(/[^A-Za-z0-9]/g, ""))}</small></span><i>フォロー中</i></a>`).join("")}</div>` : ""}
    <p class="xr-ft">${esc(clubName())} 公式サイト ・ © ${gameToday().getFullYear()} ${esc(clubName())}</p></div></aside>`;
}
/* PCの左右の列：画面より高いときは、本物のTwitterと同じく下の端が見えたところで止まるようにする */
function xStick() {
  const tp = document.querySelector(".top"), hdr = (tp ? tp.getBoundingClientRect().height : 76) + 14;
  document.querySelectorAll(".xtl-l, .xtl-r").forEach(el => { const h = el.offsetHeight; el.style.top = (h + hdr + 16 > innerHeight ? innerHeight - h - 16 : hdr) + "px"; });
}
addEventListener("resize", () => { if (document.querySelector(".xtl-r")) xStick(); });
/* エンブレムや文字の読み込みで列の高さが変わったら計算し直す */
const XRO = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => xStick()) : null;
function bX() {
  xStick(); if (XRO) { XRO.disconnect(); document.querySelectorAll(".xtl-l, .xtl-r").forEach(el => XRO.observe(el)); } else setTimeout(xStick, 600);
  const mo = $("xmore"); if (mo) mo.onclick = () => { const y = scrollY; ST.xn = (ST.xn || 30) + 30; render(); scrollTo(0, y); };
}
