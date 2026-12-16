/* 試合詳細：メンバー（ピッチ上の並び） */

const POSXY = { GK: [50, 91], SW: [50, 82], RB: [86, 78], RCB: [64, 78], CB: [50, 79], LCB: [36, 78], LB: [14, 78], RWB: [88, 68], LWB: [12, 68],
  CDM: [50, 64], RDM: [66, 64], LDM: [34, 64], CM: [50, 52], RCM: [70, 53], LCM: [30, 53], RM: [88, 46], LM: [12, 46], CAM: [50, 38], RAM: [70, 38], LAM: [30, 38],
  RW: [84, 24], LW: [16, 24], RF: [66, 20], LF: [34, 20], CF: [50, 22], ST: [50, 15], RS: [64, 15], LS: [36, 15] };
/* ピッチのライン（105×68） */
const PITCH_SVG = `<svg class="lp-lines" viewBox="0 0 105 68" preserveAspectRatio="none" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".35">
  <rect x="2" y="2" width="101" height="64"/><line x1="52.5" y1="2" x2="52.5" y2="66"/><circle cx="52.5" cy="34" r="8.5"/><circle cx="52.5" cy="34" r=".5" fill="rgba(255,255,255,.55)"/>
  <rect x="2" y="14.4" width="16" height="39.2"/><rect x="2" y="24.1" width="5.4" height="19.8"/><circle cx="12.8" cy="34" r=".5" fill="rgba(255,255,255,.55)"/><path d="M18 27.4a8.5 8.5 0 0 1 0 13.2"/>
  <rect x="87" y="14.4" width="16" height="39.2"/><rect x="97.6" y="24.1" width="5.4" height="19.8"/><circle cx="92.2" cy="34" r=".5" fill="rgba(255,255,255,.55)"/><path d="M87 27.4a8.5 8.5 0 0 0 0 13.2"/>
  <rect x=".6" y="30.3" width="1.4" height="7.4"/><rect x="103" y="30.3" width="1.4" height="7.4"/></svg>`;
/* スマホ用：縦向きのピッチ（68×105） */
const PITCH_SVG_V = PITCH_SVG.replace('viewBox="0 0 105 68"', 'viewBox="0 0 68 105"').replace(/(<svg[^>]*>)/, '$1<g transform="translate(68 0) rotate(90)">').replace("</svg>", "</g></svg>");
function matchLineup(m) {
  if (!m.lu.length && !m.luOpp.length) return empty("メンバーの記録はありません。");
  const h = homeAway(m), L = side => side === "me" ? m.lu : m.luOpp, B = side => side === "me" ? m.bench : m.benchOpp;
  const club = side => side === "me" ? clubName() : m.opp;
  const link = (l, inner, cls) => l.side !== "opp" ? `<a class="${cls}" href="#/player/${pslug(l.name)}">${inner}</a>` : `<div class="${cls}">${inner}</div>`;
  /* 控え欄：ゴールとアシストを「アイコン＋数」で */
  const gIcon = l => { const g = l.s["得点"] ?? m.ev.filter(e => isGoal(e) && e.kind !== "オウンゴール" && mine(l, e)).length, a = l.s["アシスト"] ?? m.ev.filter(e => isGoal(e) && e.side === l.side && same(e.rel, l.name)).length;
    return (g ? `<span class="sb-st">${ICON.ball}${g > 1 ? `<b>${g}</b>` : ""}</span>` : "") + (a ? `<span class="sb-st a"><img src="images/icon/boot.png" alt="">${a > 1 ? `<b>${a}</b>` : ""}</span>` : ""); };
  /* ピッチ上のバッジ（FotMob風）：右上 評価／右下 ゴール／左下 アシスト／左 カード／左上 交代時間 */
  const mine = (l, e) => e.side === l.side && same(e.player, l.name);
  const BOOT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 15.5c0-1 .6-1.8 1.6-2l4.4-.9 2.2-4.6h4l.8 3.4 5.2 1.6c.8.3 1.3 1 1.3 1.9v1.6H2.5z" fill="currentColor"/><path d="M4 19h2M9 19h2M14 19h2M19 19h2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  const badges = l => {
    const goals = l.s["得点"] ?? m.ev.filter(e => isGoal(e) && e.kind !== "オウンゴール" && mine(l, e)).length;
    const ast = l.s["アシスト"] ?? m.ev.filter(e => isGoal(e) && e.side === l.side && same(e.rel, l.name)).length;
    /* カード・交代は試合経過が優先、なければ出場選手シートの「警告」「退場」「出場時間」から */
    const yc = Math.max(m.ev.filter(e => e.kind === "警告" && mine(l, e)).length, +l.s["警告"] || 0);
    const rc = m.ev.some(e => e.kind === "退場" && mine(l, e)) || +l.s["退場"] > 0 || yc >= 2;
    const mins = l.s["出場時間"], evOff = m.ev.find(e => e.kind === "交代" && e.side === l.side && same(e.rel, l.name));
    const off = evOff || (!rc && l.role === "先発" && mins != null && mins > 0 && mins < 90 ? { min: String(mins) } : null);
    return rtChip(l.rating, "bd b-tr")
      + (goals ? `<span class="bd b-br b-g"><i><img src="images/icon/ball.png" alt=""></i>${goals > 1 ? `<b>${goals}</b>` : ""}</span>` : "")
      + (ast ? `<span class="bd b-bl b-a"><i><img src="images/icon/boot.png" alt=""></i>${ast > 1 ? `<b>${ast}</b>` : ""}</span>` : "")
      + (rc ? `<i class="bd b-ml b-card r"></i>` : yc ? `<i class="bd b-ml b-card y"></i>` : "")
      + (off ? `<span class="bd b-tl b-off"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>${off.min ? esc(String(off.min).replace(/分$/, "")) + "'" : ""}</span>` : "");
  };
  /* ラインごとに人数を数えて横位置を決める（4バック／5バック、2ボランチ／3ボランチなどで変わる） */
  const ROWS = [["LB", "LCB", "CB", "RCB", "RB"], ["LDM", "CDM", "RDM"], ["LM", "LCM", "CM", "RCM", "RM"], ["LAM", "CAM", "RAM"], ["LF", "CF", "RF", "LS", "ST", "RS"]];
  const WIDE = { LB: 14, RB: 86, LM: 12, RM: 88 }, SPREAD = { 1: [50], 2: [35, 65], 3: [27, 50, 73], 4: [20, 40, 60, 80] };
  const xMap = {};
  const lineX = side => xMap[side] || (xMap[side] = (() => { const P = new Set(L(side).filter(l => l.role === "先発").map(l => l.pos)), r = {};
    /* 両サイド（LB・RB など）がいる列は、内側の選手を少し中に寄せて重ならないようにする */
    const INNER = { 1: [50], 2: [38, 62], 3: [32, 50, 68], 4: [28, 43, 57, 72] };
    /* 5バックのときの LB・RB は前に出るので、CB 3枚は内側に寄せず広く並べる */
    const b3 = P.has("LCB") && P.has("RCB") && P.has("CB");
    ROWS.forEach(row => { const c = row.filter(q => P.has(q) && !(q in WIDE)), wide = row.some(q => P.has(q) && q in WIDE && !(b3 && (q === "LB" || q === "RB")));
      c.forEach((q, i) => r[q] = ((wide ? INNER : SPREAD)[c.length] || SPREAD[4])[i]); });
    return r; })());
  /* 5バック（センターバック3枚）のときの LB・RB は少し高い位置（ウイングバック） */
  const back3 = side => { const P = L(side).filter(l => l.role === "先発").map(l => l.pos); return P.includes("LCB") && P.includes("RCB") && P.includes("CB"); };
  const baseXY0 = pos => POSXY[pos] || POSXY[{ GK: "GK", DF: "CB", MF: "CM", FW: "ST" }[pos]] || [50, 50];
  let curSide = "";
  const baseXY = pos => baseXY0(pos);
  const isWB = (pos, side) => (pos === "LB" || pos === "RB") && back3(side);
  /* 縦の位置：いるラインだけを等間隔に並べる（空いたラインで間延びしない） */
  const yMap = {};
  const lineY = side => yMap[side] || (yMap[side] = (() => { curSide = side;
    const ys = [...new Set(L(side).filter(l => l.role === "先発" && l.pos !== "GK").map(l => baseXY(l.pos)[1]))].sort((a, b) => a - b), g = [];
    ys.forEach(y => { const last = g[g.length - 1]; if (last && y - last.min <= 9) last.ys.push(y); else g.push({ min: y, ys: [y] }); });  /* ウイング（LW・RW）は ST と同じラインにまとめる */
    /* 5バック（ウイングバックあり）のときは、最終ラインとその前のラインの間を広めに取り、ウイングバックをその真ん中に置く */
    const wgt = g.map((_, i) => i === g.length - 1 && g.length > 1 && back3(side) && L(side).some(l => l.role === "先発" && /^(LB|RB)$/.test(l.pos)) ? 1.7 : 1).slice(1);
    const tot = wgt.reduce((a, b) => a + b, 0) || 1; let acc = 0;
    const r = {}; g.forEach((gr, i) => { if (i) acc += wgt[i - 1]; const base = g.length > 1 ? 14 + acc * 60 / tot : 44; gr.ys.forEach(y => r[y] = base + (y - gr.min) * 0.6); });  /* 同じラインの中でも、元の高さの差を少し残す（ウイングは ST の少し下） */
    r.wbGap = g.length > 1 ? wgt[wgt.length - 1] * 60 / tot : 0; r.n = g.length;
    return r; })());
  const posXY = (pos, side) => { curSide = side; const b = baseXY(pos), x = lineX(side)[pos];
    const y = pos === "GK" ? b[1] : lineY(side)[b[1]] ?? b[1];
    /* 中盤3枚（LCM・CM・RCM）のときは、LCM・RCM を CM より少し前に出す */
    const up = (pos === "LCM" || pos === "RCM") && L(side).some(l => l.role === "先発" && l.pos === "CM") ? 7 : 0;
    return [x ?? b[0], isWB(pos, side) ? y - lineY(side).wbGap * 0.5 : y - up]; };
  const dense = () => [h.hs, h.as].some(sd => (lineY(sd).n || 0) >= 5);
  /* 1枚のピッチに両チーム（ホームは下、アウェイは上） */
  const dots = (side, top) => { const used = {};
    return L(side).filter(l => l.role === "先発").map(l => {
      let [x, y] = posXY(l.pos, side);
      const k = x + "," + y; used[k] = (used[k] || 0) + 1; x += (used[k] - 1) * 14 * (used[k] % 2 ? 1 : -1);
      /* 横向きのピッチ：ホームは左から右へ、アウェイは右から左へ攻める */
      /* 列が5つ以上ある布陣（PC）は、列の間を少し広げて選手を小さめにする（名前と隣の評価点が重ならないように） */
      const dn = dense(), t = Math.max(0, Math.min(1, (74 - y) / 60)), dep = l.pos === "GK" ? 6.5 : dn ? 15 + t * 31 : 15 + t * 30;
      const X = top ? 100 - dep : dep, Y = Math.max(9, Math.min(91, top ? 100 - x : x));
      return link(l, `<span class="lp-ph">${face(l.name, "", l.no)}${badges(l)}</span><span class="lp-nm">${hurtIn(m, l) ? INJ_MARK : ""}${l.no != null && prof(l.name) ? `<b>${l.no}</b>` : ""}${esc(l.name)}</span>`, `lp ${side}${X > 78 ? " rl" : ""}`).replace(/^<(a|div) class="([^"]+)"/, `<$1 class="$2" style="left:${X}%;top:${Y}%"`);
    }).join(""); };
  /* スマホ：チームごとに縦向きで表示（自チームは下から上へ攻める） */
  const vdots = side => { const used = {};
    return L(side).filter(l => l.role === "先発").map(l => {
      let [x, y] = posXY(l.pos, side);
      const k = x + "," + y; used[k] = (used[k] || 0) + 1; x += (used[k] - 1) * 14 * (used[k] % 2 ? 1 : -1);
      const X = Math.max(10, Math.min(90, x)), Y = l.pos === "GK" ? 89 : Math.max(9, Math.min(83, y));
      return link(l, `<span class="lp-ph">${face(l.name, "", l.no)}${badges(l)}</span><span class="lp-nm">${hurtIn(m, l) ? INJ_MARK : ""}${l.no != null && prof(l.name) ? `<b>${l.no}</b>` : ""}${esc(l.name)}</span>`, `lp ${side}${X > 78 ? " rl" : ""}`).replace(/^<(a|div) class="([^"]+)"/, `<$1 class="$2" style="left:${X}%;top:${Y}%"`);
    }).join(""); };
  const t0 = h.hs === "me" ? 0 : 1; /* スマホは自チームのタブを最初に開く */
  const tab = (side, i) => `<button type="button" class="lpm-tab${i === t0 ? " on" : ""}" onclick="const u=this.closest('.lu');u.dataset.t='${i}';u.querySelectorAll('.lpm-tab').forEach((b,j)=>b.classList.toggle('on',j==${i}))">${logo(club(side), "sm")}<b>${esc(shortOf(club(side)))}</b><small>${esc(m.form[side] || "")}</small></button>`;
  const mob = `<div class="lpm"><div class="lpm-tabs">${tab(h.hs, 0)}${tab(h.as, 1)}</div>
    ${[h.hs, h.as].map((sd, i) => `<div class="lpm-field s${i}">${PITCH_SVG_V}${vdots(sd) || `<p class="lpm-none">メンバーの記録はありません</p>`}</div>`).join("")}</div>`;
  const pitch = mob + `<div class="lpitch"><div class="lp-team"><span>${logo(club(h.hs), "sm")}${esc(club(h.hs))}<small>${esc(m.form[h.hs] || "")}</small></span><span><small>${esc(m.form[h.as] || "")}</small>${esc(club(h.as))}${logo(club(h.as), "sm")}</span></div>
    <div class="lp-field${dense() ? " dense" : ""}">${PITCH_SVG}${dots(h.hs, false)}${dots(h.as, true)}</div></div>`;
  /* 控え：ホームとアウェイを左右に並べる（途中出場→ベンチの順） */
  const subEv = l => m.ev.find(e => e.kind === "交代" && e.side === l.side && same(e.player, l.name));
  const row = l => { const used = l.role === "途中出場", e = used ? subEv(l) : null;
    const info = used ? `<small class="sb-io">${ICON.sub}${e && e.rel ? `<span>OUT ${esc(e.rel)}</span>` : "<span>途中出場</span>"}</small>` : `<small class="sb-io off">出場なし</small>`;
    const tag = used ? `<span class="sb-min">${e && e.min ? esc(String(e.min)).replace(/分$/, "") + "'" : l.s["出場時間"] != null ? l.s["出場時間"] + "分" : "IN"}</span>` : "";
    return link(l, `<span class="sb-ph">${face(l.name, "", l.no)}${l.no != null ? `<em>${l.no}</em>` : ""}</span><span class="sb-tx"><span class="sb-nm"><i>${esc((used ? playedPos(m, l) : l.pos) || "")}</i>${hurtIn(m, l) ? INJ_MARK : ""}${esc(l.name)}${gIcon(l)}</span>${info}</span>${tag}${rtChip(l.rating)}`, "sb" + (used ? "" : " off")); };
  const col = side => { const list = [...L(side).filter(l => l.role !== "先発"), ...B(side)].map((l, i) => [l, i]).sort((a, b) => (+b[0].s["出場時間"] || 0) - (+a[0].s["出場時間"] || 0) || a[1] - b[1]).map(x => x[0]);
    return `<div class="sb-col"><div class="sb-h">${logo(club(side), "sm")}<b>${esc(club(side))}</b><small>${list.length}名</small></div>${list.length ? list.map(row).join("") : `<div class="sb-none">記録なし</div>`}</div>`; };
  return `<div class="lu" data-t="${t0}">` + pitch + `<div class="sb-sec"><div class="sb-title">SUBSTITUTES<small>控え</small></div><div class="sb-cols">${col(h.hs)}${col(h.as)}</div></div></div>`;
}
