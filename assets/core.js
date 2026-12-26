/* ============================================================
   家系図ドラフター — 計算の中核（画面に依存しない部分）
   日付・和暦／索引／続柄と親等／自動整列／線の引き回し／行事
   ============================================================ */
var KZ = (function(){
"use strict";

/* ============================================================
   1. 日付（年だけ・年月だけ・和暦も受け付ける）
   ============================================================ */
const ERA = [["令和",2019,5,1,"R"],["平成",1989,1,8,"H"],["昭和",1926,12,25,"S"],["大正",1912,7,30,"T"],["明治",1868,1,25,"M"]];
const z2 = n => String(n).padStart(2, "0");
const dim = (y, m)=> new Date(Date.UTC(y, m, 0)).getUTCDate();

function parseDate(v){
  if(!v) return null;
  let t = String(v).trim().replace(/[０-９]/g, c=> String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  const em = t.match(/^(明治|大正|昭和|平成|令和|[MTSHR])\s*(元|\d{1,2})(.*)$/i);
  if(em){
    const key = em[1].length === 1 ? em[1].toUpperCase() : em[1];
    const era = ERA.find(e=> e[0] === key || e[4] === key);
    t = (era[1] + (em[2] === "元" ? 1 : +em[2]) - 1) + em[3];
  }
  t = t.replace(/[年月]/g, "-").replace(/日/g, "").replace(/[./]/g, "-").replace(/\s+/g, "").replace(/-+$/, "");
  const c = t.match(/^(\d{4})(\d{2})(\d{2})$/);
  if(c) t = c[1] + "-" + c[2] + "-" + c[3];
  const m = t.match(/^(\d{3,4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/);
  if(!m) return null;
  const y = +m[1], mo = m[2] ? +m[2] : null;
  let d = m[3] ? +m[3] : null;
  if(mo != null && (mo < 1 || mo > 12)) return null;
  if(d != null && (d < 1 || d > 31)) return null;
  if(d != null) d = Math.min(d, dim(y, mo));
  return { y:y, m:mo, d:d, prec: d != null ? 3 : mo != null ? 2 : 1 };
}
function isoDate(p){ return !p ? "" : p.y + (p.m ? "-" + z2(p.m) + (p.d ? "-" + z2(p.d) : "") : ""); }
function eraOf(y, m, d){
  const key = y*10000 + (m||12)*100 + (d||31);
  for(const e of ERA) if(key >= e[1]*10000 + e[2]*100 + e[3]) return { name:e[0], n:y - e[1] + 1 };
  return null;
}
function eraYear(y, m, d){ const e = eraOf(y, m, d); return e ? e.name + (e.n === 1 ? "元" : e.n) : String(y); }
/* カード用の短い表記 */
function fmtDate(v, wareki){
  const p = parseDate(v); if(!p) return "";
  if(wareki){
    const y = eraYear(p.y, p.m, p.d);
    return p.prec === 1 ? y + "年" : y + "." + p.m + (p.d ? "." + p.d : "");
  }
  return p.prec === 1 ? p.y + "年" : p.y + "." + z2(p.m) + (p.d ? "." + z2(p.d) : "");
}
/* 文章用の長い表記 */
function fmtJa(v, wareki){
  const p = parseDate(v); if(!p) return "";
  return (wareki ? eraYear(p.y, p.m, p.d) : p.y) + "年" + (p.m ? p.m + "月" : "") + (p.d ? p.d + "日" : "");
}
function sortKey(v){ const p = parseDate(v); return p ? String(p.y).padStart(4, "0") + "-" + z2(p.m||99) + "-" + z2(p.d||99) : "9999-99-99"; }
function today(){ const t = new Date(); return { y:t.getFullYear(), m:t.getMonth()+1, d:t.getDate(), prec:3 }; }
const dayNo = p => Math.floor(Date.UTC(p.y, (p.m||1)-1, p.d||1) / 86400000);
function fromDayNo(n){ const t = new Date(n*86400000); return { y:t.getUTCFullYear(), m:t.getUTCMonth()+1, d:t.getUTCDate(), prec:3 }; }
/* 閏日生まれは平年の3月1日として扱う */
function inYear(p, y){ return fromDayNo(Math.floor(Date.UTC(y, p.m-1, p.d) / 86400000)); }

function isDead(p){ return !!(p.death || p.deceased); }
/* 年齢・享年。没年が分からない故人は null（現在の年齢を出さない） */
function ageOf(p, now){
  const b = parseDate(p.birth); if(!b) return null;
  const dead = isDead(p);
  const e = dead ? parseDate(p.death) : (now || today());
  if(!e) return null;
  let y = e.y - b.y;
  const approx = b.prec < 3 || e.prec < 3;
  const bm = b.m||1, bd = b.d||1, em = e.m||12, ed = e.d||31;
  if(em < bm || (em === bm && ed < bd)) y--;
  return y < 0 ? null : { y:y, approx:approx, dead:dead };
}
function ageText(p, now){ const a = ageOf(p, now); return !a ? "" : (a.dead ? "享年" : "") + (a.approx ? "約" : "") + a.y + (a.dead ? "" : "歳"); }

const ETO = ["子","丑","寅","卯","辰","巳","午","未","申","酉","戌","亥"];
const ETO_YOMI = ["ね","うし","とら","う","たつ","み","うま","ひつじ","さる","とり","いぬ","い"];
function eto(y){ const i = ((y - 4) % 12 + 12) % 12; return { k:ETO[i], yomi:ETO_YOMI[i] }; }
function zodiac(m, d){
  const t = [["やぎ座",120],["みずがめ座",219],["うお座",321],["おひつじ座",420],["おうし座",521],["ふたご座",622],["かに座",723],
             ["しし座",823],["おとめ座",923],["てんびん座",1024],["さそり座",1123],["いて座",1222],["やぎ座",1332]];
  const k = m*100 + d; return t.find(x=> k < x[1])[0];
}
/* 小学校に入る年（4月1日生まれまでは早生まれ） */
function schoolYear(b){ return (b.m*100 + b.d <= 401) ? b.y + 6 : b.y + 7; }
function gradeOf(p, now){
  const b = parseDate(p.birth); if(!b || b.prec < 3 || isDead(p)) return "";
  const t = now || today(), fy = t.m >= 4 ? t.y : t.y - 1, g = fy - schoolYear(b) + 1;
  if(g < 1 || g > 12) return "";
  return g <= 6 ? "小学" + g + "年" : g <= 9 ? "中学" + (g-6) + "年" : "高校" + (g-9) + "年相当";
}

/* ============================================================
   2. 人物・索引
   ============================================================ */
function fullName(p){
  const s = (p.surname||"").trim(), g = (p.given||"").trim();
  return s && g ? s + " " + g : (s || g || "名称未設定");
}
function shortName(p){ return (p.given||"").trim() || (p.surname||"").trim() || "？"; }
/* ひらがな・カタカナ・全半角・空白の違いを無視した検索用の文字列 */
function norm(t){
  return String(t||"").normalize("NFKC").toLowerCase().replace(/[\s　]+/g, "")
    .replace(/[ァ-ヶ]/g, c=> String.fromCharCode(c.charCodeAt(0) - 0x60));
}
function matches(p, q){
  const k = norm(q); if(!k) return true;
  return [(p.surname||"") + (p.given||""), p.kana, p.maiden, p.note].some(x=> norm(x).indexOf(k) >= 0);
}
const byBirth = (a, b)=> sortKey(a.birth) < sortKey(b.birth) ? -1 : sortKey(a.birth) > sortKey(b.birth) ? 1 : 0;

function index(M){
  const byId = new Map(), childUnion = new Map(), asPartner = new Map();
  for(const p of M.people) byId.set(p.id, p);
  for(const u of M.unions){
    for(const p of u.partners) if(p){ if(!asPartner.has(p)) asPartner.set(p, []); asPartner.get(p).push(u); }
    for(const c of u.children) if(!childUnion.has(c)) childUnion.set(c, u);
  }
  return { byId:byId, childUnion:childUnion, asPartner:asPartner };
}
const uniq = a => a.filter((x, i)=> a.indexOf(x) === i);
function parentsOf(id, ix){ const u = ix.childUnion.get(id); return u ? u.partners.filter(Boolean) : []; }
function childrenOf(id, ix){ return uniq([].concat.apply([], (ix.asPartner.get(id)||[]).map(u=> u.children))); }
function spousesOf(id, ix){ return uniq((ix.asPartner.get(id)||[]).map(u=> u.partners.find(p=> p && p !== id)).filter(Boolean)); }
function siblingsOf(id, ix){
  const own = ix.childUnion.get(id); if(!own) return [];
  let out = own.children.slice();
  for(const p of parentsOf(id, ix)) out = out.concat(childrenOf(p, ix));
  return uniq(out).filter(x=> x !== id);
}
/* 親がまだ登録されていないきょうだい */
function orphanSibs(id, ix){ return parentsOf(id, ix).length ? [] : siblingsOf(id, ix); }
function descendants(id, ix){
  const s = new Set(), q = [id];
  while(q.length) for(const c of childrenOf(q.pop(), ix)) if(!s.has(c)){ s.add(c); q.push(c); }
  return s;
}
function ancestors(id, ix){
  const s = new Set(), q = [id];
  while(q.length) for(const c of parentsOf(q.pop(), ix)) if(!s.has(c)){ s.add(c); q.push(c); }
  return s;
}

/* ============================================================
   3. 続柄と親等（民法の数え方）
   血族＝共通の祖先まで上ってから下る経路。姻族＝配偶者の血族／血族の配偶者。
   ============================================================ */
function bloodMap(from, ix){
  const res = new Map([[from, { up:0, down:0, deg:0, prev:null }]]);
  const seen = new Set([from + "|0"]);
  let front = [{ id:from, phase:0, up:0, down:0 }];
  while(front.length){
    const next = [];
    for(const c of front){
      const steps = [];
      if(c.phase === 0){
        for(const p of parentsOf(c.id, ix)) steps.push({ id:p, phase:0, up:c.up+1, down:c.down });
        for(const k of orphanSibs(c.id, ix)) steps.push({ id:k, phase:1, up:c.up+1, down:c.down+1 });
      }
      for(const k of childrenOf(c.id, ix)) steps.push({ id:k, phase:1, up:c.up, down:c.down+1 });
      for(const s of steps){
        const key = s.id + "|" + s.phase; if(seen.has(key)) continue; seen.add(key);
        const deg = s.up + s.down, old = res.get(s.id);
        if(!old || deg < old.deg) res.set(s.id, { up:s.up, down:s.down, deg:deg, prev:c.id });
        next.push(s);
      }
    }
    front = next;
  }
  res.delete(from);
  return res;
}
const pick = (p, m, f, o)=> p.gender === "male" ? m : p.gender === "female" ? f : o;
function older(a, b){ const x = sortKey(a.birth), y = sortKey(b.birth); return x === "9999-99-99" || y === "9999-99-99" ? null : x < y; }
function birthOrder(c, ix){
  if(c.gender !== "male" && c.gender !== "female") return "子";
  const u = ix.childUnion.get(c.id);
  const sib = u.children.map(x=> ix.byId.get(x)).filter(x=> x && x.gender === c.gender).sort(byBirth);
  if(sib.length > 1 && sib.some(x=> !parseDate(x.birth))) return pick(c, "息子", "娘");
  const i = sib.findIndex(x=> x.id === c.id);
  return (["長","次","三","四","五","六","七","八","九","十"][i] || (i+1)) + (c.gender === "male" ? "男" : "女");
}
function bloodLabel(S, T, r, ix, map){
  const u = r.up, d = r.down;
  if(d === 0) return u <= 4 ? pick(T, ["","父","祖父","曽祖父","高祖父"][u], ["","母","祖母","曽祖母","高祖母"][u], ["","親","祖父母","曽祖父母","高祖父母"][u]) : u + "代前の先祖";
  if(u === 0) return d === 1 ? birthOrder(T, ix) : (["","","孫","ひ孫","玄孫","来孫","昆孫"][d] || d + "代後の子孫");
  if(u === 1 && d === 1){
    const a = ix.childUnion.get(S.id), b = ix.childUnion.get(T.id);
    let half = "";
    if(a !== b){ const via = ix.byId.get(map.get(T.id).prev); half = via ? pick(via, "異母", "異父", "") : ""; }
    const o = older(T, S);
    return half + (o === null ? pick(T, "兄弟", "姉妹", "きょうだい") : pick(T, o ? "兄" : "弟", o ? "姉" : "妹", "きょうだい"));
  }
  if(u === 2 && d === 1){
    /* 伯父・叔父は、父母より年上か年下かで書き分ける */
    let via = map.get(T.id).prev; const r1 = map.get(via);
    via = r1 && r1.up === 1 && r1.down === 0 ? ix.byId.get(via) : r1 ? ix.byId.get(r1.prev) : null;
    const o = via ? older(T, via) : null;
    return o === null ? pick(T, "おじ", "おば", "親のきょうだい") : pick(T, o ? "伯父" : "叔父", o ? "伯母" : "叔母", "親のきょうだい");
  }
  if(u === 1 && d === 2) return pick(T, "甥", "姪", "きょうだいの子");
  if(u === 1 && d === 3) return pick(T, "又甥", "又姪", "きょうだいの孫");
  if(u === 3 && d === 1) return pick(T, "大おじ", "大おば", "祖父母のきょうだい");
  if(u === 2 && d === 2) return "いとこ";
  if(u === 3 && d === 2) return pick(T, "いとこおじ", "いとこおば", "親のいとこ");
  if(u === 2 && d === 3) return pick(T, "いとこ甥", "いとこ姪", "いとこの子");
  if(u === 3 && d === 3) return "はとこ";
  return "遠縁の血族";
}
function kinship(id, ix){
  const out = new Map(), S = ix.byId.get(id); if(!S) return out;
  out.set(id, { label:"本人", deg:0, kind:"self" });
  const blood = bloodMap(id, ix), sp = spousesOf(id, ix);
  blood.forEach((r, k)=>{ const T = ix.byId.get(k); if(T) out.set(k, { label:bloodLabel(S, T, r, ix, blood), deg:r.deg, kind:"blood" }); });
  for(const s of sp){
    const T = ix.byId.get(s), u = ix.asPartner.get(id).find(x=> x.partners.indexOf(s) >= 0);
    out.set(s, { label:(u.status === "divorced" ? "元" : "") + pick(T, "夫", "妻", "配偶者"), deg:0, kind:"spouse" });
  }
  for(const s of sp){
    const u = ix.asPartner.get(id).find(x=> x.partners.indexOf(s) >= 0);
    if(u.status === "divorced") continue;                     /* 離婚すると姻族関係は終わる */
    const P = ix.byId.get(s), sm = bloodMap(s, ix), w = pick(P, "夫", "妻", "配偶者");
    sm.forEach((r, k)=>{
      if(out.has(k)) return;
      const T = ix.byId.get(k); if(!T) return;
      const b = bloodLabel(P, T, r, ix, sm);
      const label = r.up === 1 && r.down === 0 ? pick(T, "義父", "義母", "義親")
        : r.up === 1 && r.down === 1 ? "義" + b.replace(/^異[父母]/, "") : r.up === 0 && r.down === 1 ? w + "の子" : w + "の" + b;
      out.set(k, { label:label, deg:r.deg, kind:"affine" });
    });
  }
  blood.forEach((r, k)=>{
    const B = ix.byId.get(k); if(!B) return;
    for(const u of (ix.asPartner.get(k)||[])){
      const s = u.partners.find(x=> x && x !== k);
      if(!s || out.has(s) || u.status === "divorced") continue;
      const T = ix.byId.get(s); let label;
      if(r.up === 0 && r.down === 1) label = pick(T, "婿", "嫁", "子の配偶者");
      else if(r.up === 1 && r.down === 1){ const o = older(B, S); label = o === null ? pick(T, "義兄弟", "義姉妹", "義きょうだい") : pick(T, o ? "義兄" : "義弟", o ? "義姉" : "義妹", "義きょうだい"); }
      else if(r.up === 1 && r.down === 0) label = pick(T, "継父", "継母", "継親");
      else label = bloodLabel(S, B, r, ix, blood) + "の" + pick(T, "夫", "妻", "配偶者");
      out.set(s, { label:label, deg:r.deg, kind:"affine" });
    }
  });
  return out;
}
function degText(r){ return !r ? "" : r.kind === "blood" ? "血族" + r.deg + "親等" : r.kind === "affine" ? "姻族" + r.deg + "親等" : ""; }
function legalKin(r){ return !!r && (r.kind === "spouse" || (r.kind === "blood" && r.deg <= 6) || (r.kind === "affine" && r.deg <= 3)); }
/* ふたりを結ぶ最短の道のり。[{id, rel}]（rel は1つ前の人から見た続柄） */
function chain(from, to, ix){
  const prev = new Map([[from, null]]); const q = [from];
  while(q.length && !prev.has(to)){
    const c = q.shift();
    const go = (k, rel)=>{ if(!prev.has(k)){ prev.set(k, { id:c, rel:rel }); q.push(k); } };
    for(const k of parentsOf(c, ix)) go(k, pick(ix.byId.get(k), "父", "母", "親"));
    for(const k of childrenOf(c, ix)) go(k, pick(ix.byId.get(k), "息子", "娘", "子"));
    for(const k of orphanSibs(c, ix)){ const o = older(ix.byId.get(k), ix.byId.get(c)); go(k, o === null ? "きょうだい" : pick(ix.byId.get(k), o ? "兄" : "弟", o ? "姉" : "妹", "きょうだい")); }
    for(const k of spousesOf(c, ix)) go(k, pick(ix.byId.get(k), "夫", "妻", "配偶者"));
  }
  if(!prev.has(to)) return null;
  const out = []; let c = to;
  while(c != null){ const p = prev.get(c); out.unshift({ id:c, rel:p ? p.rel : "" }); c = p ? p.id : null; }
  return out;
}

/* ============================================================
   4. 自動整列
   夫婦を1つの塊にして子孫を輪郭どおりに詰める。親は子の中央。
   夫婦は男性が左、きょうだいは年長が左。婚家は結ばれた人の近くへ寄せる。
   ============================================================ */
function layout(M, ids, D){
  const W = D.W, H = D.H, CG = D.CG, SG = D.SG, FG = D.FG, RG = D.RG, STEP = W + CG;
  const set = new Set(ids), ix = index(M), P = id => ix.byId.get(id), out = new Map();
  if(!ids.length) return out;
  const unions = M.unions.filter(u=> u.partners.some(p=> p && set.has(p)) || u.children.some(c=> set.has(c)));
  const kidsOf = u => u.children.filter(c=> set.has(c));
  const partsOf = u => u.partners.filter(p=> p && set.has(p));

  /* 世代：子は親の下、夫婦は同じ段、親は子のすぐ上 */
  const gen = new Map();
  const settle = level =>{ ids.forEach(i=> gen.set(i, 0));
  for(let it = 0; it < Math.min(800, ids.length*2 + 10); it++){
    let ch = false;
    const up = (i, g)=>{ if(gen.get(i) < g){ gen.set(i, g); ch = true; } };
    for(const u of unions){
      const ps = partsOf(u), ks = kidsOf(u);
      let g = ps.length ? Math.max.apply(null, ps.map(p=> gen.get(p))) : -1;
      if(ks.length) g = Math.max(g, Math[level ? "max" : "min"].apply(null, ks.map(k=> gen.get(k))) - 1);
      ps.forEach(p=> up(p, g)); ks.forEach(k=> up(k, g + 1));
    }
    if(!ch) return true;
  }
  return false; };
  /* きょうだいも同じ段にそろえる。おじと姪の結婚などでそろえられないときは、そろえずに組む */
  if(!settle(true)) settle(false);

  /* 塊をつくる */
  const claimed = new Set(), linked = new Set();
  unions.forEach(u=>{ const n = partsOf(u).concat(kidsOf(u)); if(n.length > 1) n.forEach(x=> linked.add(x)); });
  const cxi = i => i*STEP + W/2;
  const sortKids = u => kidsOf(u).map(P).sort((a, b)=> byBirth(a, b) || u.children.indexOf(a.id) - u.children.indexOf(b.id)).map(p=> p.id);
  function block(id){
    claimed.add(id);
    const links = [];
    for(const u of (ix.asPartner.get(id)||[])){
      const o = u.partners.find(p=> p && p !== id && set.has(p));
      if(o && !claimed.has(o)){ claimed.add(o); links.push({ u:u, o:o }); }
      else links.push({ u:u, o:null });
    }
    const w = links.filter(l=> l.o).map(l=> l.o);
    const mem = P(id).gender === "female" && w.length ? [w[0], id].concat(w.slice(1)) : [id].concat(w);
    const b = { mem:mem, gen:gen.get(id), anchor:mem.indexOf(id), w:mem.length*W + (mem.length-1)*CG, un:[] };
    for(const l of links){
      const i = mem.indexOf(id), j = l.o ? mem.indexOf(l.o) : i;
      const mid = i === j ? cxi(i) : Math.max(i, j)*STEP - CG/2;
      const ks = [];
      for(const k of sortKids(l.u)) if(!claimed.has(k)) ks.push(block(k));
      b.un.push({ u:l.u, mid:mid, kids:ks });
    }
    return b;
  }
  /* 子孫（と配偶者）が多い家から順に組む＝いちばん大きい家が幹になる */
  const size = id => { let n = 1; descendants(id, ix).forEach(k=>{ if(set.has(k)) n++; }); return n; };
  const roots = [];
  for(const i of ids) if(linked.has(i)){ const u = ix.childUnion.get(i); if(!u || !partsOf(u).length && kidsOf(u).length < 2) roots.push({ id:i, n:size(i), g:gen.get(i) }); }
  for(const u of unions) if(!partsOf(u).length && kidsOf(u).length > 1)
    roots.push({ u:u, n:kidsOf(u).reduce((s, k)=> s + size(k), 0), g:gen.get(kidsOf(u)[0]) - 1 });
  roots.sort((a, b)=> b.n - a.n || a.g - b.g || (a.id && b.id ? byBirth(P(a.id), P(b.id)) : 0));
  const blocks = [];
  for(const r of roots){
    if(r.id){ if(!claimed.has(r.id)) blocks.push(block(r.id)); continue; }
    const ks = []; for(const k of sortKids(r.u)) if(!claimed.has(k)) ks.push(block(k));
    if(ks.length) blocks.push({ mem:[], gen:r.g, anchor:0, w:0, un:[{ u:r.u, mid:0, kids:ks }] });
  }
  for(const i of ids) if(linked.has(i) && !claimed.has(i)) blocks.push(block(i));

  /* 輪郭で詰める */
  const anchorX = k => k.dx + k.own + (k.mem.length ? cxi(k.anchor) : 0);
  function pack(b){
    const acc = new Map(), centers = [];
    const merge = (c, dx)=> c.forEach((v, g)=>{ const a = acc.get(g); if(a){ a[0] = Math.min(a[0], v[0]+dx); a[1] = Math.max(a[1], v[1]+dx); } else acc.set(g, [v[0]+dx, v[1]+dx]); });
    b.un.forEach(g=>{
      if(!g.kids.length) return;
      g.kids.forEach((k, i)=>{
        const c = pack(k); let dx = null;
        c.forEach((v, gn)=>{ const a = acc.get(gn); if(a){ const t = a[1] + (gn === k.gen && i ? SG : FG) - v[0]; dx = dx == null ? t : Math.max(dx, t); } });
        if(dx == null) dx = acc.size ? Math.max.apply(null, Array.from(acc.values()).map(a=> a[1])) + SG : 0;
        k.dx = dx; merge(c, dx);
      });
      centers.push((anchorX(g.kids[0]) + anchorX(g.kids[g.kids.length-1]))/2 - g.mid);
    });
    b.own = centers.length ? centers.reduce((s, v)=> s + v, 0)/centers.length : 0;
    if(b.mem.length) merge(new Map([[b.gen, [0, b.w]]]), b.own);
    return acc;
  }
  function emit(b, x){
    b.mem.forEach((id, i)=> out.set(id, { x:x + b.own + i*STEP, g:b.gen }));
    b.un.forEach(g=>{ g.cx = x + b.own + g.mid; g.kids.forEach(k=> emit(k, x + k.dx)); });
  }
  function eachBlock(b, f){ f(b); b.un.forEach(g=> g.kids.forEach(k=> eachBlock(k, f))); }

  /* 家どうしの配置：つながりのある家を、線がいちばん短くなる空きへ */
  const comps = blocks.map(b=>{
    const c = { b:b, con:pack(b), ids:new Set(), ups:[] };
    eachBlock(b, x=>{ x.mem.forEach(m=> c.ids.add(m)); });
    (function walk(x, dx){ x.un.forEach(g=>{ c.ups.push({ u:g.u, x:dx + x.own + g.mid }); g.kids.forEach(k=> walk(k, dx + k.dx)); }); })(b, 0);
    c.single = c.con.size === 1;
    return c;
  });
  const hull = [], cards = [];                                  /* 置き終えた範囲：段ごとの区間 */
  const wants = c =>{                                           /* 相手側の子の真上に来たい */
    const w = [];
    c.ups.forEach(p=> kidsOf(p.u).forEach(k=>{ if(!c.ids.has(k) && out.has(k)) w.push(out.get(k).x + W/2 - p.x); }));
    c.ids.forEach(id=>{ const u = ix.childUnion.get(id); if(u) partsOf(u).forEach(q=>{ if(!c.ids.has(q) && out.has(q)) w.push(out.get(q).x); }); });
    return w;
  };
  const rest = comps.slice();
  while(rest.length){
    let bi = 0, bw = null;
    if(out.size) for(let i = 0; i < rest.length; i++){ const w = wants(rest[i]); if(w.length && !(bw && bw.length >= w.length)){ bi = i; bw = w; } }
    const c = rest.splice(bi, 1)[0];
    let x = 0;
    if(out.size){
      const obs = c.single ? cards : hull, gap = c.single ? SG : RG;
      const right = Math.max.apply(null, hull.map(h=> h.r));
      const want = bw && bw.length ? bw.reduce((s, v)=> s + v, 0)/bw.length : right + RG;
      const cand = [want];
      c.con.forEach((v, g)=> obs.forEach(o=>{ if(o.g === g) cand.push(o.r + gap - v[0], o.l - gap - v[1]); }));
      const ok = t => { for(const o of obs){ const v = c.con.get(o.g); if(v && v[0] + t < o.r + gap - .5 && o.l - gap + .5 < v[1] + t) return false; } return true; };
      let best = null; for(const t of cand) if((best == null || Math.abs(t - want) < Math.abs(best - want)) && ok(t)) best = t;
      x = best == null ? right + RG : best;
    }
    emit(c.b, x);
    c.con.forEach((v, g)=> hull.push({ g:g, l:v[0]+x, r:v[1]+x }));
    c.ids.forEach(id=>{ const q = out.get(id); cards.push({ g:q.g, l:q.x, r:q.x + W }); });
  }

  /* 段の高さ：横線が重なる本数だけ間をあける */
  let minX = Infinity, maxX = -Infinity, maxG = -1;
  out.forEach(q=>{ minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x + W); maxG = Math.max(maxG, q.g); });
  const minG = out.size ? Math.min.apply(null, Array.from(out.values()).map(q=> q.g)) : 0;
  const lanes = laneRows(unions, id=> out.has(id), id=>{ const q = out.get(id); return { cx:q.x + W/2, left:q.x, right:q.x + W, row:q.g }; });
  const yOf = new Map(); let y = 0;
  for(let g = minG; g <= maxG; g++){
    if(g > minG) y += H + D.GAP + Math.max(0, (lanes.get(g)||1) - 1)*D.LANE;
    yOf.set(g, y);
  }
  out.forEach(q=>{ q.x = Math.round(q.x - minX); q.y = yOf.get(q.g); delete q.g; });

  /* だれともつながっていない人は、下にまとめて並べる */
  const solo = ids.filter(i=> !out.has(i)).map(P).sort(byBirth);
  if(solo.length){
    const cols = Math.max(4, out.size ? Math.floor((maxX - minX + SG)/(W + SG)) : Math.ceil(Math.sqrt(solo.length*1.6)));
    const y0 = out.size ? y + H + D.GAP : 0;
    solo.forEach((p, i)=> out.set(p.id, { x:(i % cols)*(W + SG), y:y0 + Math.floor(i/cols)*(H + SG) }));
  }
  return out;
}

/* ============================================================
   5. 線の引き回し
   ============================================================ */
/* 同じ段へ下りる横線どうしが重ならないよう車線に割り振る。交差が少ない順番を選ぶ */
function assignLanes(list){
  const span = g => [Math.min(g.minx, g.sx), Math.max(g.maxx, g.sx)];
  const put = order =>{
    const lanes = [];
    for(const g of order){
      const s = span(g); let L = 0;
      while(lanes[L] && lanes[L].some(t=> s[0] < t[1] + 8 && t[0] - 8 < s[1])) L++;
      (lanes[L] = lanes[L] || []).push(s); g.lane = L;
    }
    let cost = 0;
    for(const a of order) for(const b of order) if(a.lane > b.lane){
      const sa = span(a), sb = span(b);
      a.xs.forEach(x=>{ if(x > sb[0] && x < sb[1]) cost++; });
      if(b.sx > sa[0] && b.sx < sa[1]) cost++;
    }
    return { cost:cost + lanes.length*.1, n:lanes.length, lane:order.map(g=> [g, g.lane]) };
  };
  const len = g => span(g)[1] - span(g)[0];
  const tries = [(a,b)=> len(a)-len(b), (a,b)=> len(b)-len(a), (a,b)=> a.sx-b.sx, (a,b)=> b.sx-a.sx, (a,b)=> a.minx-b.minx, (a,b)=> b.maxx-a.maxx];
  let best = null;
  for(const f of tries){ const r = put(list.slice().sort(f)); if(!best || r.cost < best.cost) best = r; }
  best.lane.forEach(x=>{ x[0].lane = x[1]; });
  return best.n;
}
/* 夫婦の接続点（隣どうしなら間、離れていれば相手側の手前） */
function joint(u, shown, geo, others){
  const ps = u.partners.filter(p=> p && shown(p));
  if(!ps.length) return null;
  if(ps.length === 1){ const a = geo(ps[0]); return { x:a.cx, solo:true, a:a }; }
  const p = geo(ps[0]), q = geo(ps[1]), L = p.cx <= q.cx ? p : q, R = L === p ? q : p;
  const between = L.row === R.row ? others(L.row).filter(c=> c.cx > L.cx && c.cx < R.cx) : [];
  if(!between.length) return { x:(L.right + R.left)/2, L:L, R:R };
  const near = Math.max.apply(null, between.map(c=> c.right));
  return { x:(near + R.left)/2, L:L, R:R, far:true };
}
function groupsOf(unions, shown, geo){
  const rows = new Map(), seen = new Set();
  for(const u of unions) for(const id of u.partners.concat(u.children)) if(id && shown(id) && !seen.has(id)){
    seen.add(id); const g = geo(id); if(!rows.has(g.row)) rows.set(g.row, []); rows.get(g.row).push(g);
  }
  const others = r => rows.get(r) || [];
  const out = [];
  for(const u of unions){
    const kids = u.children.filter(shown), j = joint(u, shown, geo, others);
    if(!j && kids.length < 2) continue;
    const gs = kids.map(k=> Object.assign({ id:k }, geo(k)));
    const xs = gs.map(g=> g.cx), row = gs.length ? gs.reduce((m, g)=> g.row < m ? g.row : m, gs[0].row) : null;
    out.push({ u:u, j:j, kids:gs, xs:xs, row:row, minx:Math.min.apply(null, xs), maxx:Math.max.apply(null, xs),
               sx: j ? j.x : (Math.min.apply(null, xs) + Math.max.apply(null, xs))/2 });
  }
  return out;
}
function laneRows(unions, shown, geo){
  const by = new Map(), res = new Map();
  groupsOf(unions, shown, geo).forEach(g=>{ if(g.kids.length){ if(!by.has(g.row)) by.set(g.row, []); by.get(g.row).push(g); } });
  by.forEach((l, r)=> res.set(r, assignLanes(l)));
  return res;
}
/* 返り値：{ k, pts, dash, hot } の折れ線と、{ k, dot, hot } の接続点。
   opt.kid(u, 子), opt.pair(u) が真なら強調線 */
function wires(unions, shown, geo, opt){
  opt = opt || {}; const D = opt.D, out = [], hot = [];
  const gs = groupsOf(unions, shown, geo), by = new Map();
  gs.forEach(g=>{ if(g.kids.length){ if(!by.has(g.row)) by.set(g.row, []); by.get(g.row).push(g); } });
  by.forEach(assignLanes);
  const cards = [], got = new Set();
  for(const u of unions) for(const id of u.partners.concat(u.children)) if(id && shown(id) && !got.has(id)){ got.add(id); cards.push(geo(id)); }
  /* x の位置を y0 から y1 へ下ろす。途中の段のカードに当たるときは、近いすき間へ回り込む */
  const fall = (x, y0, y1)=>{
    const mid = cards.filter(c=> c.top > y0 && c.bottom < y1);
    const hit = mid.filter(c=> c.left - 4 < x && x < c.right + 4);
    if(!hit.length) return [[x, y0],[x, y1]];
    let gx = null;
    for(const c of mid) for(const t of [c.left - 9, c.right + 9])
      if((gx == null || Math.abs(t - x) < Math.abs(gx - x)) && !mid.some(k=> k.left - 4 < t && t < k.right + 4)) gx = t;
    if(gx == null) return [[x, y0],[x, y1]];
    const a = Math.min.apply(null, mid.map(c=> c.top)) - 20, b = Math.max.apply(null, mid.map(c=> c.bottom)) + 12;
    return [[x, y0],[x, a],[gx, a],[gx, b],[x, b],[x, y1]];
  };
  for(const g of gs){
    const u = g.u, K = u.id, j = g.j; let sy = null;
    const dash = u.status === "partner", cut = u.status === "divorced";
    if(j && !j.solo){
      const L = j.L, R = j.R, flat = L.row === R.row, y = R.cy;
      let pts;
      if(j.far){ sy = Math.max(L.bottom, R.bottom) + 13; pts = [[L.cx, L.bottom],[L.cx, sy],[j.x, sy],[j.x, y],[R.left, y]]; }
      else if(flat){ sy = y; pts = [[L.right, L.cy],[R.left, R.cy]]; }
      else { sy = (L.cy + R.cy)/2; pts = [[L.right, L.cy],[j.x, L.cy],[j.x, R.cy],[R.left, R.cy]]; }
      out.push({ k:K + ":cp", pts:pts, dash:dash });
      if(opt.pair && opt.pair(u)) hot.push({ pts:pts });
      if(cut){ const cy = j.far || !flat ? R.cy : y; [-5, 3].forEach((o, i)=> out.push({ k:K + ":x" + i, pts:[[j.x + o + 5, cy - 9],[j.x + o - 3, cy + 9]] })); }
    }else if(j) sy = j.a.bottom;
    if(!g.kids.length){ if(j && !j.solo && !cut) out.push({ k:K + ":d", dot:[j.x, sy] }); continue; }
    const top = Math.min.apply(null, g.kids.map(k=> k.top));
    let by_ = top - D.BUS - g.lane*D.LANE;
    if(sy != null && by_ < sy + 10) by_ = Math.min(top - 12, sy + 10 + Math.max(0, (top - 22 - sy))*0.5);
    if(sy == null) out.push({ k:K + ":q", pts:[[g.sx, by_ - 16],[g.sx, by_]], dash:true });     /* 親が未登録のきょうだい */
    const stem = sy == null ? [[g.sx, by_]] : fall(g.sx, sy, by_);
    if(sy != null) out.push({ k:K + ":v", pts:stem });
    const l = Math.min(g.minx, g.sx), r = Math.max(g.maxx, g.sx);
    if(r - l > .5) out.push({ k:K + ":b", pts:[[l, by_],[r, by_]] });
    let any = false;
    g.kids.forEach(c=>{
      const leg = fall(c.cx, by_, c.top);
      out.push({ k:K + ":c:" + c.id, pts:leg });
      if(opt.kid && opt.kid(u, c.id)){ any = true; hot.push({ pts:stem.concat(leg) }); }
    });
    if(j && !j.solo && !cut) out.push({ k:K + ":d", dot:[j.x, sy], hot:any });
  }
  return { base:out, hot:hot };
}

/* ============================================================
   6. 行事（誕生日・節目の祝い・結婚記念日・年忌）
   ============================================================ */
const LONG = { 60:"還暦", 70:"古希", 77:"喜寿", 80:"傘寿", 88:"米寿", 90:"卒寿", 99:"白寿", 100:"百寿", 108:"茶寿", 111:"皇寿", 120:"大還暦" };
const WED = { 1:"紙婚式", 5:"木婚式", 10:"錫婚式", 15:"水晶婚式", 20:"磁器婚式", 25:"銀婚式", 30:"真珠婚式", 35:"珊瑚婚式", 40:"ルビー婚式", 45:"サファイア婚式", 50:"金婚式", 55:"エメラルド婚式", 60:"ダイヤモンド婚式" };
const NENKI = [[1,"一周忌"],[2,"三回忌"],[6,"七回忌"],[12,"十三回忌"],[16,"十七回忌"],[22,"二十三回忌"],[26,"二十七回忌"],[32,"三十三回忌"],[49,"五十回忌"]];
function nextBirthday(v, now){
  const b = parseDate(v); if(!b || b.prec < 3) return null;             /* 月日が分からない人は数えない */
  const t = now || today(); let e = inYear(b, t.y);
  if(dayNo(e) < dayNo(t)) e = inYear(b, t.y + 1);
  return { date:e, days:dayNo(e) - dayNo(t), age:e.y - b.y };
}
function milestone(v, now){                                             /* つぎに迎える長寿の祝い */
  const b = parseDate(v); if(!b) return null; const t = now || today();
  for(const a of Object.keys(LONG).map(Number)) if(b.y + a >= t.y) return { age:a, name:LONG[a], year:b.y + a, left:b.y + a - t.y };
  return null;
}
/* from から days 日間の行事を日付順に返す */
function events(M, from, days){
  const a = dayNo(from), z = a + days, out = [], ix = index(M);
  const add = (e, o)=>{ const n = dayNo(e); if(n >= a && n < z) out.push(Object.assign({ date:e, n:n, days:n - a }, o)); };
  const y0 = from.y, y1 = fromDayNo(z).y;
  for(const p of M.people){
    const b = parseDate(p.birth), dead = isDead(p);
    if(b && b.prec === 3 && !dead) for(let y = y0; y <= y1; y++){
      const age = y - b.y; if(age < 0) continue;
      add(inYear(b, y), { type:"birth", ids:[p.id], title:fullName(p), sub: age === 0 ? "誕生" : age + "歳の誕生日", tag:LONG[age] || (age === 20 ? "二十歳" : age === 18 ? "成人" : "") });
      if((age === 3 || age === 7) && p.gender !== "male" || (age === 5 || age === 3) && p.gender !== "female")
        add({ y:y, m:11, d:15, prec:3 }, { type:"rite", ids:[p.id], title:fullName(p), sub:"七五三（" + age + "歳）", tag:"" });
      const s = schoolYear(b), i = [0, 6, 9].indexOf(y - s);
      if(i >= 0) add({ y:y, m:4, d:1, prec:3 }, { type:"rite", ids:[p.id], title:fullName(p), sub:["小学校","中学校","高校"][i] + "に入る春", tag:"" });
    }
    const d = parseDate(p.death);
    if(d && d.prec === 3){
      add(fromDayNo(dayNo(d) + 48), { type:"memorial", ids:[p.id], title:fullName(p), sub:"四十九日", tag:"" });
      for(const k of NENKI) add(inYear(d, d.y + k[0]), { type:"memorial", ids:[p.id], title:fullName(p), sub:k[1], tag:"" });
    }
  }
  for(const u of M.unions){
    const w = parseDate(u.date), ps = u.partners.map(x=> ix.byId.get(x)).filter(Boolean);
    if(!w || w.prec < 3 || u.status === "divorced" || ps.length < 2 || ps.some(isDead)) continue;
    for(let y = y0; y <= y1; y++) if(y > w.y) add(inYear(w, y), { type:"wedding", ids:ps.map(p=> p.id), title:ps.map(shortName).join("・"), sub:"結婚" + (y - w.y) + "周年", tag:WED[y - w.y] || "" });
  }
  return out.sort((p, q)=> p.n - q.n);
}
/* 年表：誕生・結婚・逝去 */
function chronicle(M){
  const out = [], ix = index(M);
  for(const p of M.people){
    const b = parseDate(p.birth), d = parseDate(p.death);
    if(b) out.push({ y:b.y, key:sortKey(p.birth), type:"birth", ids:[p.id], date:p.birth });
    if(d) out.push({ y:d.y, key:sortKey(p.death), type:"death", ids:[p.id], date:p.death, age:ageOf(p) });
  }
  for(const u of M.unions){ const w = parseDate(u.date), ps = u.partners.filter(x=> ix.byId.has(x)); if(w && ps.length === 2) out.push({ y:w.y, key:sortKey(u.date), type:"wedding", ids:ps, date:u.date }); }
  return out.sort((a, b)=> a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}
/* カレンダーアプリ用。誕生日は毎年くり返し、そのほかは10年分 */
function ics(M, now){
  const t = now || today(), L = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//kakeizu-drafter//JP","CALSCALE:GREGORIAN","X-WR-CALNAME:家族の行事"];
  const s = x => String(x).replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"), dt = d => d.y + z2(d.m) + z2(d.d);
  const ev = (uid, d, sum, rule)=>{ L.push("BEGIN:VEVENT","UID:" + uid + "@kakeizu","DTSTAMP:" + dt(t) + "T000000Z","DTSTART;VALUE=DATE:" + dt(d),"SUMMARY:" + s(sum)); if(rule) L.push(rule); L.push("TRANSP:TRANSPARENT","END:VEVENT"); };
  for(const p of M.people){ const n = isDead(p) ? null : nextBirthday(p.birth, t); if(n) ev("b" + p.id, n.date, fullName(p) + " 誕生日", "RRULE:FREQ=YEARLY"); }
  events(M, t, 3652).forEach((e, i)=>{ if(e.type !== "birth" || e.tag) ev(e.type + i + e.ids.join("") + e.n, e.date, e.title + " " + (e.type === "birth" ? e.tag : e.sub + (e.tag ? "（" + e.tag + "）" : ""))); });
  L.push("END:VCALENDAR"); return L.join("\r\n");
}

return { ERA, parseDate, isoDate, eraOf, eraYear, fmtDate, fmtJa, sortKey, today, dayNo, fromDayNo, dim, isDead, ageOf, ageText, eto, zodiac, gradeOf,
  fullName, shortName, norm, matches, byBirth, index, parentsOf, childrenOf, spousesOf, siblingsOf, descendants, ancestors,
  kinship, degText, legalKin, chain, layout, wires, nextBirthday, milestone, events, chronicle, ics };
})();
if(typeof module !== "undefined") module.exports = KZ;
