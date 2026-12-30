/* ニュース（記録・記事・画像の自動生成） */

/* ---------- ニュース（試合・移籍から自動で作る） ---------- */
const MON_EN = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
const NCAT = { CLUB: "チーム", PREVIEW: "試合情報", RESULT: "試合結果", ACADEMY: "トップ昇格", CONTRACT: "契約更新", LOAN: "レンタル", TRANSFER: "退団", FIRST: "初記録", TEAMREC: "チーム記録", RECORD: "通算記録", AWARD: "個人賞", MEDICAL: "メディカル", BIRTHDAY: "誕生日", RUMOR: "移籍報道" };  /* タブはこの順（「すべて」は先頭） */
/* 表示用のカテゴリー（n.cat は並び順などの判定用にそのまま使う） */
const ncat = n => n.cat === "MATCH" ? (n.kind === "result" ? "RESULT" : "PREVIEW")
  : n.rm ? "RUMOR" : n.bd ? "BIRTHDAY"
  : n.cat === "TRANSFER" ? (n.tr && n.tr.kind === "契約延長" ? "CONTRACT" : n.tr && n.tr.kind === "ユース昇格" ? "ACADEMY" : n.tr && /レンタル/.test(n.tr.kind) ? "LOAN" : "TRANSFER")
  : n.cat === "RECORD" ? (n.ms && (n.ms.en === "YEARS OLD" || n.ms.srec) ? "TEAMREC" : n.ms && n.ms.firsts ? (isYouth(prof(n.ms.who) || { name: n.ms.who }) ? "FIRST" : "RECORD")
    : n.ms && /^(TOTW|MONTHLY MVP|AWARD)$/.test(n.ms.en || "") ? "AWARD"
    : n.ms && n.ms.club ? (/^(CHAMPIONS|PROMOTED|RELEGATED|SEASON REVIEW)$/.test(n.ms.en || "") ? "CLUB" : "TEAMREC") : "RECORD")
  : n.inj ? "MEDICAL" : "CLUB";
const catTag = n => `<span class="cat c-${ncat(n)}">${NCAT[ncat(n)]}</span>`;
/* サムネイル（画像の代わりに、試合ならエンブレムとスコア、移籍なら選手） */
function newsThumb(n) {
  /* 名字だけ：英字の名前は最後、日本語の名前は最初 */
  const surname = nm => { const w = String(nm).trim().split(/[\s　]+/); return w.length < 2 ? w[0] : /[A-Za-z]/.test(nm) ? w[w.length - 1] : w[0]; };
  if (n.ms && n.ms.totw) { const P = n.ms.totw, k = P.length;
    const card = x => { const pr = prof(x.name) || {}, nm = pr.roma || x.name;
      return `<div class="tw-card"><div class="tw-in"><span class="tw-lb">TOTW</span><div class="tw-o"><b>${x.ovr ?? ""}</b><small>${esc(x.pos || "")}</small>${logo(clubName(), "tw-cl")}</div>${face(x.name, "tw-f")}
        <div class="tw-n">${esc(surname(nm))}</div><div class="tw-ft">TEAM OF THE WEEK</div></div></div>`; };
    return `<div class="nt nt-totw multi" style="--n:${k}"><div class="tw-l"><b>TEAM OF THE WEEK</b></div><div class="tw-cards">${P.map(card).join("")}</div></div>`; }
  /* 選手・チームの画像はすべて同じ型：見出し（英字1行）＋名前＋補足。色だけカテゴリーで変える */
  const nm2 = name => { const pr = prof(name) || {}; return `<span class="nv-nm"><span class="nv-n">${esc(pr.roma || name)}</span>${pr.roma ? `<span class="nv-j">${esc(name)}</span>` : ""}</span>`; };
  const clubLine = (pre, c) => c ? `<span class="nv-x">${pre} ${logo(c, "")}${esc(c)}</span>` : "";
  const fit = t => Math.min(12.5, 100 / Math.max(4, t.length)).toFixed(2);
  const V = ({ ac, kick, head, who, crest, x }) => `<div class="nt nt-v ac-${ac}"><b class="nv-wm" aria-hidden="true">${esc(head)}<br>${esc(head)}<br>${esc(head)}</b><i class="nv-sl"></i><i class="nv-bar"></i>${crest ? `<div class="nv-crest">${logo(clubName(), "")}</div>` : face(who)}
    <div class="nv-t">${kick ? `<span class="nv-k">${esc(kick)}</span>` : ""}<b class="nv-h" style="font-size:${fit(head)}cqw">${esc(head)}</b>${who && !crest ? nm2(who) : ""}${x || ""}</div></div>`;
  if (n.bd) { const b = n.bd;
    return V({ ac: "gold", kick: `${MON_EN[b.d.getMonth()]} ${b.d.getDate()}`, head: "HAPPY BIRTHDAY", who: b.p.name, x: `<span class="nv-x">${b.ag} YEARS OLD</span>` }); }
  if (n.inj) { const x = n.inj;
    return V({ ac: "red", kick: "MEDICAL UPDATE", head: "INJURY", who: x.name }); }
  if (n.rm) { const x = n.rm; return V({ ac: "gray", kick: "OFFICIAL STATEMENT", head: "STATEMENT", who: x.name, x: clubLine("×", x.club) }); }
  if (n.tr) { const t = n.tr;
    const c = { 契約延長: ["sky", "CONTRACT", "RENEWED"], ユース昇格: ["green", `ACADEMY${n.yno ? " #" + n.yno : ""}`, "PROMOTED"], 加入: ["blue", "NEW SIGNING", "WELCOME"], レンタル加入: ["blue", "LOAN SIGNING", "WELCOME"],
      レンタル移籍: ["blue", "LOAN", "ON LOAN"], レンタル復帰: ["blue", "BACK FROM LOAN", "WELCOME BACK"], 退団: ["gray", "FAREWELL", "THANK YOU"], 契約満了: ["gray", "CONTRACT EXPIRY", "THANK YOU"], 引退: ["gray", "RETIREMENT", "THANK YOU"] }[t.kind] || ["blue", "NEWS", "NEWS"];
    const x = /^(加入|レンタル加入)$/.test(t.kind) ? clubLine("from", t.club) : /^(レンタル移籍|退団)$/.test(t.kind) ? clubLine("to", t.club) : "";
    return V({ ac: c[0], kick: c[1], head: c[2], who: t.name, x }); }
  if (n.ms && n.ms.cr && (n.ms.en === "CHAMPIONS" || n.ms.en === "PROMOTED")) { const s = n.ms, r = s.cr, ch = s.en === "CHAMPIONS";
    const cf = Array.from({ length: 26 }, (_, i) => { const x = (i * 37 + 11) % 100, y = (i * 53 + 7) % 100, rt = (i * 47) % 180, k = i % 3;
      return `<i style="left:${x}%;top:${y}%;transform:rotate(${rt}deg)" class="k${k}"></i>`; }).join("");
    return `<div class="nt nt-ch ${ch ? "" : "pro"}"><i class="ch-ray"></i><i class="ch-glow"></i><span class="ch-cf" aria-hidden="true">${cf}</span>
      <div class="ch-crest">${logo(clubName(), "")}</div>
      <div class="ch-t"><span class="ch-cp">${compLogo(s.lg, "")}<span>${esc(s.lg)}</span><i></i><span>${esc(String(n.m0 && n.m0.season || ""))}</span></span>
      <b class="ch-h">${ch ? "CHAMPIONS" : "PROMOTED"}</b>
      <span class="ch-r"><span><b>${r.w}</b>W</span><span><b>${r.dr}</b>D</span><span><b>${r.l}</b>L</span><i></i><span><b>${r.pts}</b>PTS</span></span></div>
      <i class="ch-bar"></i></div>`; }
  if (n.ms) { const s = n.ms, m0 = n.m0, vs = m0 && m0.opp ? clubLine("vs", m0.opp) : "";
    if (s.firsts || (s.v === 1 && s.def && s.def.fe && !s.club)) return V({ ac: "green", kick: "MILESTONE", head: s.def.fe, who: s.who, x: vs });
    if (s.en === "MONTHLY MVP") { const mi = s.club_mvp ? s.club_mvp - 1 : MON_EN.findIndex(x => String(s.tag || "").includes(x)), lg = s.club_mvp ? "" : String(s.tag || "").split("　")[0];
      return V({ ac: "gold", kick: mi >= 0 ? MON_EN[mi] : "MONTHLY AWARD", head: s.club_mvp ? "CLUB MVP" : "PLAYER OF THE MONTH", who: s.who, x: lg ? `<span class="nv-x">${compLogo(lg, "nv-cl")}${esc(lg)}</span>` : "" }); }
    if (s.en === "AWARD") return V({ ac: "gold", kick: s.tag || "AWARD", head: "AWARD", who: s.who });
    if (s.club) { const rec = /クラブ新記録|最多得点差/.test(n.t || "");
      const num = s.big !== "" && s.big != null ? String(s.big) : s.v != null ? String(s.v) : "", unit = s.en || (s.def && s.def.en) || "";
      const head = s.en === "RECORD WIN" ? "RECORD WIN" : s.en === "UNBEATEN" ? `${num} GAMES UNBEATEN` : num ? `${num} ${unit}` : unit;
      return V({ ac: "gold", kick: rec ? "NEW CLUB RECORD" : s.en === "CHAMPIONS" || s.en === "PROMOTED" || s.en === "SEASON REVIEW" || s.en === "RELEGATED" ? String(n.m0 && n.m0.season || "") : "TEAM RECORD", head, crest: true, x: s.en === "RECORD WIN" && m0 ? `<span class="nv-x">${m0.gf}-${m0.ga}　vs ${logo(m0.opp, "")}${esc(m0.opp)}</span>` : vs }); }
    const big = s.big !== "" && s.big != null ? String(s.big) : "";
    if (s.en === "HAT-TRICKS") return V({ ac: "gold", kick: "MILESTONE", head: `${big} HAT-TRICKS`, who: s.who, x: vs });
    if (s.en === "YEARS OLD") { const deb = /デビュー/.test(n.t || ""); return V({ ac: "gold", kick: "CLUB RECORD", head: deb ? "YOUNGEST DEBUT" : "YOUNGEST SCORER", who: s.who, x: `<span class="nv-x">${esc(s.sub || "")}　vs ${logo(m0.opp, "")}${esc(m0.opp)}</span>` }); }
    if (s.en === "MOM") return V({ ac: "gold", kick: "PLAYER OF THE MATCH", head: `${big} MOM`, who: s.who, x: vs });
    const head = s.en ? (big ? `${big} ${s.en}` : s.en) : `${s.v} ${s.def.en}`;
    return V({ ac: "gold", kick: /シーズン最多/.test(n.t || "") ? "CLUB RECORD" : "MILESTONE", head, who: s.who, x: vs }); }
  if (n.m) { const h = homeAway(n.m);
    const res = n.kind === "result";
    return `<div class="nt nt-m2"><div class="nm-top">${compLogo(n.m.comp, "nm-cl")}${roundBr(n.m)}</div>
      <div class="nm-t">${logo(h.home, "")}<b>${esc(h.home)}</b></div>
      <div class="nm-c"><div class="nm-s">${res ? scoreTxt(n.m) : "VS"}</div><small>${res ? "FULL TIME" : dotY(n.m.date)}</small></div>
      <div class="nm-t">${logo(h.away, "")}<b>${esc(h.away)}</b></div></div>`; }
  if (n.rename) return `<div class="nt nt-m2 nt-rn2"><div class="nm-top"><span class="rn-k">CLUB NAME CHANGE</span></div>
      <div class="nm-t">${logo(oldName(), "")}<b>${esc(oldName())}</b></div>
      <div class="nm-c"><div class="nm-s rn-s">NEW ERA</div><small>${dotY(n.d)}</small></div>
      <div class="nm-t">${logo(clubName(), "")}<b>${esc(clubName())}</b></div></div>`;
  if (n.title) return V({ ac: "gold", kick: n.title, head: "CHAMPIONS", crest: true });
  return `<div class="nt nt-c2">${ICON.cup}<div class="nt-w">NEWS</div></div>`;
}
const newsCard = n => `<a class="ncard" href="#/news/${encodeURIComponent(n.id)}">${newsThumb(n)}<div class="nb"><div class="nmeta"><time>${dotY(n.d)}</time>${catTag(n)}</div><b>${esc(n.t)}</b></div></a>`;
const newsList = L => `<div class="news">${L.map(n => `<a href="#/news/${encodeURIComponent(n.id)}"><time>${dotY(n.d)}</time>${catTag(n)}<b>${esc(n.t)}</b></a>`).join("")}</div>`;
function newsBody(n) {
  /* 1文ごとに改行（\n で区切る） */
  const P = s => `<p>${String(s).split("\n").filter(Boolean).join("<br>")}</p>`;
  /* 表は必要な記事だけ。試合・選手へのリンクは他のページと同じ行の形 */
  const T = rows => { const R = rows.filter(r => r && r[1] !== "" && r[1] != null); return R.length ? `<dl class="inj-dl">${R.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>` : ""; };
  const dJ = d => d ? `${d.getFullYear()}年${md(d)}（${WD[d.getDay()]}）` : "";
  const prow = name => { const pr = prof(name) || {}; return `<a class="prow" href="#/player/${pslug(name)}"><span class="no">${pr.no ?? ""}</span>${face(name)}<div class="nm"><b>${esc(name)}</b><small>${esc(pr.pos || "")}</small></div></a>`; };
  const rel = (m, names = []) => { const N = names.filter(Boolean); return (m || N.length) ? `<div class="nrel">${m ? `<div class="ph">MATCH<small>試合</small></div><div class="mlist">${matchRow(m)}</div>` : ""}${N.length ? `<div class="ph">PLAYER<small>選手</small></div><div class="panel">${N.map(prow).join("")}</div>` : ""}</div>` : ""; };
  const when = m => `${md(m.date)}の${esc(m.opp)}戦`;
  if (n.ms && n.ms.totw) { const m = n.m0, L = n.ms.totw;
    return P(`${when(m)}での活躍が評価され、${L.map(x => `${esc(x.name)}選手`).join("、")}がTOTWに選ばれました！`) + rel(m, L.map(x => x.name)); }
  if (n.ms && n.ms.club_mvp) { const s = n.ms;
    /* その月の成績：出場・得点・アシスト・平均評価 */
    const t = s.st, box = t ? `<div class="mvp-st">${[["出場", t.n, "試合"], ["得点", t.g, ""], ["アシスト", t.a, ""], ["平均評価", t.avg.toFixed(2), ""]].map(([k, v, u]) => `<div><span>${k}</span><b>${v}${u ? `<small>${u}</small>` : ""}</b></div>`).join("")}</div>` : "";
    /* 2位・3位も（平均評価の順） */
    const rk = (s.rank3 || []).length > 1 ? `<p class="mvp-lb">${s.club_mvp}月の平均評価ランキング</p><table class="t mvp-rk"><thead><tr><th>順位</th><th class="l">選手</th><th>試合</th><th>得点</th><th>アシスト</th><th>平均評価</th></tr></thead><tbody>${s.rank3.map((r, i) => `<tr${i ? "" : ' class="me"'}><td>${i + 1}</td><td class="l"><a href="#/player/${pslug(r.name)}">${esc(r.name)}</a></td><td>${r.n}</td><td>${r.g}</td><td>${r.a}</td><td>${r.avg.toFixed(2)}</td></tr>`).join("")}</tbody></table>` : "";
    return P(`${s.club_mvp}月度のクラブ月間MVPに、${esc(s.who)}選手が選ばれました！`) + (t ? `<p class="mvp-lb">${s.club_mvp}月の成績</p>` + box : "") + rk + rel(null, [s.who]); }
  if (n.ms && /^(AWARD|MONTHLY MVP)$/.test(n.ms.en || "") && !n.ms.totw) { const s = n.ms, aw = (D.awards || []).find(a => same(a.name, s.who) && a.date && dKey(a.date) === dKey(n.d)) || {};
    /* リーグの月間MVP：その月のリーグ戦の成績 */
    let box = ""; const w = s.awm;
    if (w) { const L = D.played.filter(m => m.date && m.date.getFullYear() === w.y && m.date.getMonth() + 1 === w.mon && (!w.comp || m.comp === w.comp));
      const E = L.map(m => (m.lu || []).find(l => same(l.name, s.who))).filter(Boolean);
      if (E.length) { const r = E.filter(l => l.rating != null), g = E.reduce((a, l) => a + ((l.s || {})["得点"] || 0), 0), as = E.reduce((a, l) => a + ((l.s || {})["アシスト"] || 0), 0);
        box = `<p class="mvp-lb">${w.mon}月の${esc(w.comp || "公式戦")}の成績</p><div class="mvp-st">${[["出場", E.length, "試合"], ["得点", g, ""], ["アシスト", as, ""], ["平均評価", r.length ? (r.reduce((a, l) => a + l.rating, 0) / r.length).toFixed(2) : "-", ""]].map(([k, v, u]) => `<div><span>${k}</span><b>${v}${u ? `<small>${u}</small>` : ""}</b></div>`).join("")}</div>`; } }
    return P(`${esc(s.who)}選手が、${esc(aw.comp || "")}${aw.comp ? "の" : ""}${aw.month ? esc(aw.month) + "の" : ""}${esc(aw.title || "賞")}を受賞しました！`) + (aw.memo ? P(esc(aw.memo)) : "") + box + rel(null, [s.who]); }
  if (n.ms && n.ms.html) return n.ms.html;
  if (n.ms) { const s = n.ms, m = n.m0;
    if (s.club) { const what = s.txt ? esc(s.txt.replace(/^.+?は/, "")) : `公式戦通算${s.v}${s.def.u}を達成しました。`;
      return P(`${when(m)}で、${what.replace(/。$/, "！")}`) + rel(m); }
    const what = s.txt ? esc(s.txt.replace(/^.+?選手が/, "")) : `公式戦通算${s.v}${s.def.u}を達成しました。`;
    return P(`${when(m)}で、${esc(s.who)}選手が${what.replace(/。$/, "！")}`) + rel(m, [s.who]); }
  if (n.m && n.kind === "result") { const m = n.m;
    const v = { W: "勝利しました！", D: "引き分けました。", L: "敗れました。" }[m.res];
    return P(`${esc(roundTxt(m))}で${esc(m.opp)}と対戦し、${m.pkRes ? `${m.gf}-${m.ga}で迎えたPK戦を${m.pk.a}-${m.pk.b}で${m.pkRes === "W" ? "制しました！" : "落としました。"}` : `${m.gf}-${m.ga}で${v}`}${m.mom ? `\nMOMは${esc(m.mom)}選手です。` : ""}`) + rel(m); }
  if (n.m) { const m = n.m, d = m.date;
    return P(`${esc(roundTxt(m))}、${esc(m.opp)}戦の試合情報です。`) + T([["大会", esc(roundTxt(m))], ["日時", `${dJ(d)}${kickoff(m) ? `<br>${kickoff(m)} キックオフ` : ""}`], ["会場", esc(venue(m) || "")]])
      + `<div class="art-pv">${headToHead(m)}</div>` + rel(m); }
  if (n.rename) { const d = n.d, st = D.conf["ホームスタジアム"];
    return P(`${esc(oldName())}は新たなオーナーグループによる買収にともない、クラブ名を「${esc(clubName())}」に変更しました。\nアカデミーとトップチームはそのまま引き継がれます。\n新しい${esc(clubName())}をよろしくお願いいたします。`)
      + T([["新クラブ名", esc(clubName())], ["旧クラブ名", esc(oldName())], ["変更日", dJ(d)], ["スタジアム", esc(st || "")]])
      + `<p class="nbtn"><a class="btn" href="#/club">CLUB</a></p>`; }
  if (n.bd) { const b = n.bd, nm = esc(b.p.name), md = `${b.d.getMonth() + 1}月${b.d.getDate()}日`;
    const lead = b.lv ? `本日${md}は、${b.ly}年まで${esc(clubName())}でプレーした${nm}選手の${b.ag}歳の誕生日です。${b.lv.kind !== "引退" && b.nowClub ? `\n現在は${esc(b.nowClub)}でプレーしています。` : ""}\nおめでとうございます！`
      : b.loan ? `本日${md}は、${esc(b.loan.club)}へレンタル移籍中の${nm}選手の${b.ag}歳の誕生日です。\nおめでとうございます！`
      : `本日${md}は、${b.pos ? b.pos + " " : ""}${nm}選手の${b.ag}歳の誕生日です。\nおめでとうございます！\n${nm}選手にとって素敵な1年になりますように。`;
    return P(lead) + T([["名前", nm], ["ポジション", esc(b.p.pos || "")], ["生年月日", dJ(b.p.birth)], ["年齢", `${b.ag}歳`], ...(b.lv || b.loan ? [["現在の所属", esc(b.loan ? b.loan.club : b.nowClub || (b.lv.kind === "引退" ? "現役引退" : ""))]] : [])])
      + `<p class="nbtn"><a class="btn" href="#/player/${pslug(b.p.name)}">PROFILE</a></p>`; }
  if (n.inj) { const x = n.inj, d = x.date;
    /* 試合中の負傷：負傷日が試合の日か、前日の試合の試合経過にその選手の「負傷」がある（ゲームでは翌日に診断が出るため）。それ以外はトレーニング中 */
    const m = D.played.find(q => dKey(q.date) === dKey(d)) || D.played.find(q => dKey(q.date) === dKey(new Date(+d - 864e5)) && (q.ev || []).some(e => e.kind === "負傷" && e.side !== "opp" && same(e.player, x.name)));
    const lead = m ? `${when(m)}で負傷した${esc(x.name)}選手の診断結果をお知らせします。` : `トレーニング中に負傷した${esc(x.name)}選手の診断結果をお知らせします。`;
    return P(lead) + T([["負傷日", dJ(d)], ["診断名", esc(x.what || "")], ["全治", injTerm(x)], ["復帰予定", x.back ? dJ(x.back) : ""]]) + (x.memo ? P(esc(x.memo)) : "") + rel(m, [x.name]); }
  if (n.rm) { const x = n.rm, nm = esc(x.name), lg = leagueOf(x.club), cl = esc(x.club);
    /* クラブ公式の「一部報道について」の形。相手クラブと移籍金は「報道の内容」として載せる（同じ選手・クラブの報道で最後に入った移籍金） */
    const fees = (D.rumors || []).filter(y => same(y.name, x.name) && same(y.club, x.club) && y.fee != null), fee = fees.length ? feeTxt(fees[fees.length - 1].fee) : "";
    const done = D.trans.find(t => same(t.name, x.name) && same(t.club, x.club) && /^(退団|レンタル移籍)$/.test(t.kind) && t.date >= x.date);
    return P(`一部報道において、${nm}選手の${cl}への移籍が決定したと報じられておりますが、事実無根です。\n憶測に基づく報道に対し、クラブとして強く抗議いたします。`)
      + `<div class="ph">OFFER<small>オファーの内容</small></div>` + T([["クラブ", cl], ["リーグ", esc(lg)], ["移籍金", fee]])  /* 移籍金は本文に書かず、報道の内容として表に出す */
      + (done ? `<p class="nbtn"><a class="btn" href="#/news/t${done.i}">正式発表を見る</a></p>` : "") + rel(null, [x.name]); }
  if (n.tr) { const t = n.tr, pr = prof(t.name) || {}, cl = t.club ? esc(t.club) + (leagueOf(t.club) ? `（${esc(leagueOf(t.club))}）` : "") : "";
    if (t.kind === "契約延長") return P(`${esc(t.name)}選手が契約を${t.years ? `${t.years}年` : ""}更新しました！`) + (t.memo ? P(esc(t.memo)) : "") + newsProfile(t, pr) + rel(null, [t.name]);
    if (t.kind === "ユース昇格") return P(`${esc(t.name)}選手がアカデミーからトップチームに昇格します！${n.yno ? `\nアカデミーから${n.yno}人目のトップ昇格です。` : ""}`) + (t.memo ? P(esc(t.memo)) : "") + newsProfile(t, pr) + rel(null, [t.name]);
    /* 移籍・加入・復帰：Jクラブのリリース文の形。表は出さない */
    const pos = t.pos || pr.pos || "", g = pos ? POSCAT(pos) : "", ag = trAge(t), who = `${g === "他" ? "" : g}${esc(t.name)}選手${ag != null ? `（${ag}）` : ""}`;
    const loan = /^レンタル(移籍|加入)$/.test(t.kind), cn = esc(t.club || "");
    const L = [];
    if (t.kind === "レンタル移籍") L.push(`このたび、${who}が${cl ? cl + "へ" : ""}レンタル移籍することに決まりましたので、お知らせいたします。`);
    else if (t.kind === "レンタル加入") L.push(`このたび、${cl ? cl + "より" : ""}${who}がレンタル移籍にて加入することに決まりましたので、お知らせいたします。`);
    else if (t.kind === "退団") L.push(cl ? `このたび、${who}が${cl}へ完全移籍することに決まりましたので、お知らせいたします。` : `このたび、${who}が退団することになりましたので、お知らせいたします。`);
    else if (t.kind === "契約満了") { const ld = t.start ? new Date(t.start.getFullYear(), t.start.getMonth(), t.start.getDate() - 1) : null, ny = ld ? ld.getFullYear() : null;
      L.push(`このたび、${who}との契約が${ld ? `${ld.getFullYear()}年${ld.getMonth() + 1}月${ld.getDate()}日をもって` : ""}満了となり、${ny ? `${ny}-${String(ny + 1).slice(2)}シーズンの` : ""}契約を更新しないこととなりましたので、お知らせいたします。`); }
    else if (t.kind === "引退") L.push(`このたび、${who}が${t.season ? `${esc(t.season)}シーズンをもって` : ""}現役を引退することとなりましたので、お知らせいたします。`);
    else if (t.kind === "加入") L.push(`このたび、${cl ? cl + "より" : ""}${who}が${cl ? "完全移籍にて" : ""}加入することに決まりましたので、お知らせいたします。`);
    else if (t.kind === "レンタル復帰") L.push(`このたび、${cl ? cl + "へ" : ""}レンタル移籍していた${who}が復帰することになりましたので、お知らせいたします。`);
    else L.push(`${who}の${esc(t.kind)}についてお知らせいたします。`);
    if (loan && t.months) { const s0 = t.start || t.date, e0 = loanEnd(s0, t.months), f = d => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
      L.push(`レンタル期間は、${f(s0)}〜${f(e0)}となります。`); }
    if (loan && cn) L.push(`なお、契約により期間中、${t.kind === "レンタル移籍" ? esc(clubName()) : cn}と対戦する全ての公式戦に出場することができません。`);
    /* 契約満了・引退のメモは選手のコメントとして載せる */
    if (t.memo) L.push(/^(契約満了|引退)$/.test(t.kind) ? `■${esc(t.name)}選手コメント\n「${esc(t.memo)}」` : esc(t.memo));
    /* 完全移籍の退団は、移籍先のクラブ・リーグ・移籍金を表で出す */
    const tb = t.kind === "退団" && t.club ? `<div class="ph">TRANSFER<small>移籍先</small></div>` + T([["クラブ", cn], ["リーグ", esc(leagueOf(t.club))], ["移籍金", t.fee != null ? feeTxt(t.fee) : ""]]) : "";
    return P(L.join("\n")) + tb
      + newsProfile(t, pr) + rel(null, [t.name]); }
  return P(`${esc(n.season)}シーズン、${esc(n.title)}で優勝しました！\n応援ありがとうございました。`) + `<p class="nbtn"><a class="btn" href="#/club">CLUB</a></p>`;
}
/* 記事の下の選手プロフィール（Jクラブの発表文の形） */
function newsProfile(t, pr) {
  if (!pr || !pr.name) return "";
  const ag = age(pr.birth, t.date);
  const hist = historyRows(pr, t.name, []).filter(r => !r.note || r.school || r.own).map(r => [r.c, r.p]);
  const rows = [["選手名", `${esc(t.name)}${pr.roma ? `<small>${esc(pr.roma)}</small>` : ""}`], ["ポジション", esc(t.pos || pr.pos || "")],
    ["生年月日", pr.birth ? `${pr.birth.getFullYear()}年${pr.birth.getMonth() + 1}月${pr.birth.getDate()}日（${ag}歳）` : ""], ["出身地", esc(pr.pref || "")],
    ["身長／体重", [pr.height ? pr.height + "cm" : "", pr.weight ? pr.weight + "kg" : ""].filter(Boolean).join("／")], ["利き足", esc(pr.foot || "")],
    ["経歴", hist.map(([c, pr2], i) => `<span class="nh">${i ? "→ " : ""}${esc(c)}<i>（${esc(pr2)}）</i></span>`).join("")]].filter(r => r[1]);
  return `<div class="nprof"><h3>PROFILE<small>プロフィール</small></h3><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></div>`;
}
function vNewsDetail(id) {
  const all = buildNews(), i = all.findIndex(n => n.id === id), n = all[i];
  if (!n) return band("NEWS", "ニュース") + `<div class="wrap narrow">${empty("記事が見つかりません。")}</div>`;
  const pv = all[i + 1], nx = all[i - 1];
  return band("NEWS", "ニュース") + `<div class="wrap narrow"><article class="art"><div class="nmeta"><time>${dotY(n.d)}${n.at ? ` ${n.at.getHours()}:${pad(n.at.getMinutes())}` : ""}</time>${catTag(n)}</div>
    <h1>${esc(n.t)}</h1><div class="art-th">${newsThumb(n)}</div><div class="art-b">${newsBody(n)}</div></article>
    <nav class="mnav">${pv ? `<a class="mnav-a" href="#/news/${encodeURIComponent(pv.id)}"><small>‹ 前の記事</small><b>${esc(pv.t)}</b></a>` : "<span></span>"}<a class="btn" href="#/news">NEWS</a>${nx ? `<a class="mnav-a" href="#/news/${encodeURIComponent(nx.id)}"><small>次の記事 ›</small><b>${esc(nx.t)}</b></a>` : "<span></span>"}</nav></div>`;
}

function vNews(id) {
  if (id) return vNewsDetail(id);
  const all = buildNews(), cats = ["ALL", ...Object.keys(NCAT)];
  if (!cats.includes(ST.ncat)) ST.ncat = "ALL";
  const L = all.filter(n => ST.ncat === "ALL" || ncat(n) === ST.ncat);
  return band("NEWS", "ニュース") + `<div class="wrap">
    <div class="pills" id="ncat">${cats.map(c => `<button class="pill${c === ST.ncat ? " on" : ""}" data-c="${c}">${c === "ALL" ? "すべて" : NCAT[c]}</button>`).join("")}</div>
    ${L.length ? `<div class="ngrid">${L.slice(0, 60).map(newsCard).join("")}</div>` : `<div class="panel">${empty(ST.ncat === "ALL" ? "ニュースはまだありません。" : "このカテゴリーの記事はまだありません。")}</div>`}</div>`;
}
function bNews() { document.querySelectorAll("#ncat .pill").forEach(b => b.onclick = () => { ST.ncat = b.dataset.c; render(); }); }
