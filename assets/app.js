/* ============================================================
   家系図ドラフター — 共通の土台と家系図の画面
   （年齢管理・記録の画面は pages.js、計算は core.js）
   ============================================================ */
"use strict";
/* スマホに古い index.html が残っていると core.js が読まれない。そのときは最新のページを取り直す（1回だけ） */
if(typeof KZ === "undefined"){ try{ if(!sessionStorage.getItem("kz-fix")){ sessionStorage.setItem("kz-fix", "1"); fetch(location.href, { cache:"reload" }).then(()=> location.reload()); } }catch(e){} }

/* ============================================================
   1. 状態
   ============================================================ */
const LS = "kakeizu-drafter-v1", LS_AGE = "kakeizu-age-v1", LS_AGE_OLD = "age-app-data-v1", LS_PHOTO = "kakeizu-photos-v1", LS_META = "kakeizu-meta-v1";
const LAYOUT_V = 2;                                   /* カードの形を変えたら上げる（保存済みの配置を組み直す） */
const DIM = { W:160, H:172, CG:22, SG:18, FG:34, RG:56, GAP:98, LANE:12, BUS:38 };
const GENDERS = { male:"男性", female:"女性", other:"不明" };
const FLT0 = ()=> ({ q:"", surnames:{}, gender:{ male:true, female:true, other:true }, deg:0, dead:true });

const S = {
  people:[], unions:[], pos:{},
  set:{ fontScale:1, tint:true, maiden:true, age:true, degree:true, autoLayout:true, wareki:false, focus:true, avatar:true },
  flt:FLT0(), sel:null, view:{ x:0, y:0, k:1 }, sample:true, mode:"tree"
};
const A = { groups:[] };                              /* 年齢管理の「自分のリスト」 */
let PHOTOS = {};                                      /* 写真の実体。人物は photo に鍵だけを持つ */
let META = { backup:0, edits:0 };

const $ = (s, r)=> (r||document).querySelector(s);
const $$ = (s, r)=> Array.from((r||document).querySelectorAll(s));
const el = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, m=> ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
const uid = p => p + Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b)=> v < a ? a : v > b ? b : v;
const isLow = ()=> matchMedia("(max-height:480px) and (min-width:761px)").matches;      /* 横向きのスマホ。道具を左端に縦に並べる */
const isPhone = ()=> matchMedia("(max-width:760px)").matches;
const calm = ()=> matchMedia("(prefers-reduced-motion:reduce)").matches;

let IX = KZ.index(S), VIS = new Set(), KIN = new Map(), LINE = null;
const byId = id => IX.byId.get(id) || null;
const nameOf = id => { const p = byId(id); return p ? KZ.fullName(p) : ""; };
const D8 = v => KZ.fmtDate(v, S.set.wareki);
const DJ = v => KZ.fmtJa(v, S.set.wareki);

/* ---------- アイコン ---------- */
const ICON = {
  tree:'<path d="M10 6.4v3.2M5 13.4V9.6h10v3.8"/><circle cx="10" cy="4.6" r="1.9"/><circle cx="5" cy="15.2" r="1.9"/><circle cx="15" cy="15.2" r="1.9"/>',
  cake:'<path d="M3.5 16.5h13M4.5 16.5v-6h11v6M4.5 13c1.4 0 1.4-1 2.8-1s1.4 1 2.7 1 1.4-1 2.7-1 1.4 1 2.8 1M10 10.500V7.500"/><path d="M10 3c1.300 1.500 1.300 3 0 3s-1.300-1.500 0-3z"/>',
  book:'<path d="M10 5.200C8.500 4 6.200 3.500 3.500 3.700v11.600c2.700-.2 5 .3 6.500 1.500 1.500-1.200 3.800-1.700 6.500-1.500V3.700C13.800 3.500 11.500 4 10 5.200zM10 5.200v11.600"/>',
  find:'<circle cx="8.700" cy="8.700" r="5.200"/><path d="m12.600 12.600 4 4"/>',
  undo:'<path d="M7 4.200 3.300 8 7 11.800"/><path d="M3.600 8h8a4.400 4.400 0 0 1 0 8.800H8"/>',
  redo:'<path d="M13 4.200 16.700 8 13 11.800"/><path d="M16.400 8h-8a4.400 4.400 0 0 0 0 8.800H12"/>',
  menu:'<path d="M3.500 6h13M3.500 10h13M3.500 14h13"/>',
  plus:'<path d="M10 4v12M4 10h12"/>', minus:'<path d="M4 10h12"/>', x:'<path d="m5.200 5.200 9.600 9.600M14.800 5.200l-9.600 9.600"/>',
  play:'<path d="M6.500 4v12l9.500-6z" fill="currentColor"/>', pause:'<path d="M7 4.500v11M13 4.500v11" stroke-width="2.600"/>',
  time:'<circle cx="10" cy="10" r="6.800"/><path d="M10 6v4l2.800 1.800"/>',
  pair:'<circle cx="5.200" cy="10" r="2.400"/><circle cx="14.800" cy="10" r="2.400"/><path d="M7.600 10h4.800" stroke-dasharray="1.500 1.700"/>',
  filter:'<path d="M3.500 5h13M6 10h8M8.500 15h3"/>', eye:'<path d="M2.500 10S5.300 5 10 5s7.500 5 7.500 5-2.800 5-7.500 5-7.500-5-7.500-5z"/><circle cx="10" cy="10" r="2.200"/>',
  edit:'<path d="M12.600 4.400 15.600 7.400 7.200 15.800l-3.600.6.600-3.600z"/>', trash:'<path d="M4 6h12M8 6V4h4v2M5.500 6l.7 10h7.600l.7-10"/>',
  link:'<path d="m8 12 4-4M7.200 6.300 8.800 4.700a3.500 3.500 0 0 1 5 5l-1.600 1.600M12.800 13.700l-1.600 1.600a3.500 3.500 0 0 1-5-5l1.600-1.600"/>',
  up:'<path d="M10 16V5M5.500 9.200 10 4.700l4.500 4.500"/>', down:'<path d="M10 4v11M5.500 10.800l4.500 4.500 4.500-4.500"/>',
  heart:'<path d="M10 16S3.500 12.200 3.500 7.900A3.400 3.400 0 0 1 10 6.300a3.400 3.400 0 0 1 6.500 1.600C16.500 12.200 10 16 10 16z"/>',
  sib:'<path d="M10 3.500v4M5 11.500v-4h10v4"/><circle cx="5" cy="13.700" r="2.200"/><circle cx="15" cy="13.700" r="2.200"/>',
  open:'<path d="M8 4.500H4.500v11h11V12M11.500 4h4.500v4.500M15.700 4.300 9.500 10.500"/>', chev:'<path d="m7.500 4.500 5.500 5.500-5.500 5.500"/>',
  photo:'<rect x="3" y="5.500" width="14" height="10.500" rx="2"/><circle cx="10" cy="10.700" r="2.900"/><path d="M7.500 5.500 8.500 3.800h3l1 1.700"/>',
  save:'<path d="M10 3.500v8.500M6.300 8.600 10 12.300l3.700-3.700M4 14v2.500h12V14"/>', load:'<path d="M10 12.500V4M6.300 7.400 10 3.700l3.700 3.700M4 14v2.500h12V14"/>',
  image:'<rect x="3" y="4" width="14" height="12" rx="2"/><path d="m3.500 13.500 4-3.800 3 2.700 2.500-2.200 3.500 3.300"/><circle cx="13" cy="7.500" r="1.200"/>',
  print:'<path d="M6 7.500v-4h8v4M6 13.500H3.800v-6h12.400v6H14M6 11.500h8v5H6z"/>', moon:'<path d="M15.800 11.800A6.500 6.500 0 0 1 8.200 4.200a6.500 6.500 0 1 0 7.600 7.600z"/>',
  help:'<circle cx="10" cy="10" r="6.800"/><path d="M8 8a2 2 0 1 1 2.800 1.900c-.6.300-.8.700-.8 1.400M10 13.600v.1"/>',
  swap:'<path d="M4 7.500h11M12 4.500l3 3-3 3M16 12.500H5M8 9.500l-3 3 3 3"/>', cal:'<rect x="3.500" y="4.500" width="13" height="12" rx="2"/><path d="M3.500 8.500h13M7 3v3M13 3v3"/>',
  flower:'<circle cx="10" cy="7" r="1.600"/><path d="M10 5.400a2 2 0 1 1 1.500 1.200 2 2 0 1 1-.6 1.700 2 2 0 1 1-1.800 0 2 2 0 1 1-.6-1.700A2 2 0 1 1 10 5.400zM10 9.500V17M10 14c-1.800 0-3-.8-3.500-2.300"/>'
};
const ic = n => '<svg class="i" viewBox="0 0 20 20" aria-hidden="true">' + ICON[n] + '</svg>';

/* 顔：写真があれば写真、なければ名前の1文字。男性は角丸の四角、女性は丸、不明はひし形 */
function face(p, cls){
  const g = p.gender, d = KZ.isDead(p) ? " dead" : "", ph = p.photo && PHOTOS[p.photo];
  return '<span class="face ' + g + d + (cls ? " " + cls : "") + '">' + (ph ? '<img alt="" src="' + ph + '">' : '<i>' + esc(Array.from(KZ.shortName(p))[0]) + '</i>') + '</span>';
}

/* ============================================================
   2. 保存・読み込み・履歴
   ============================================================ */
let warned = false;
function put(key, val){
  try{ localStorage.setItem(key, val); return true; }
  catch(e){ if(!warned){ warned = true; toast("この端末に保存できませんでした。メニューの「バックアップ」でファイルに残してください", 6000); } return false; }
}
function get(key){ try{ return localStorage.getItem(key); }catch(e){ return null; } }
function save(){
  put(LS, JSON.stringify({ people:S.people, unions:S.unions, pos:S.pos, set:S.set, view:S.view, sample:S.sample, lv:LAYOUT_V }));
  histMark();
}
function saveAges(){ put(LS_AGE, JSON.stringify(A.groups)); histMark(); }
function savePhotos(){ return put(LS_PHOTO, JSON.stringify(PHOTOS)); }
let saveT = 0;
function saveView(){ clearTimeout(saveT); saveT = setTimeout(save, 500); }

function cleanPerson(p){
  let sn = p.surname || "", gn = p.given || p.givenName || "";
  if(!sn && !gn && p.name){ const a = String(p.name).split(/[\s　]+/); sn = a.length > 1 ? a[0] : ""; gn = a.length > 1 ? a.slice(1).join(" ") : a[0]; }
  const o = { id:String(p.id || uid("p")), surname:String(sn), given:String(gn), kana:String(p.kana || ""), maiden:String(p.maiden || p.maidenName || ""), gender:GENDERS[p.gender] ? p.gender : "other",
    birth:String(p.birth || p.birthDate || ""), death:String(p.death || ""), deceased:!!(p.deceased || p.death), note:String(p.note || "") };
  if(p.photo) o.photo = p.photo;
  return o;
}
/* どの形式のデータでも、いまの形に整える（旧形式 parents / spouses も可） */
/* 読み込んだデータは画面の部品に差し込むので、鍵は英数字だけ、写真は画像データだけに限る */
const sid = x => x == null || x === "" ? "" : String(x).replace(/[^\w-]/g, c=> "_" + c.charCodeAt(0).toString(16));
const cleanPos = (pos, ids)=>{ const o = {}; for(const k in pos||{}){ const q = pos[k]; if(ids.has(sid(k)) && q && isFinite(q.x) && isFinite(q.y)) o[sid(k)] = { x:+q.x, y:+q.y }; } return o; };
function cleanPhotos(d){ const o = {}; for(const k in d||{}) if(/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(d[k])) o[sid(k)] = d[k]; return o; }
function cleanSet(d){ for(const k in S.set) if(d && typeof d[k] === typeof S.set[k]) S.set[k] = d[k]; S.set.fontScale = clamp(+S.set.fontScale || 1, .8, 1.6); }
function cleanTree(d){
  const L = a => (Array.isArray(a) ? a : []).map(sid); d = { people:d.people.filter(p=> p && typeof p === "object").map(p=> Object.assign({}, p, { id:sid(p.id) || uid("p"), photo:sid(p.photo), parents:L(p.parents), spouses:L(p.spouses) })),
    unions:Array.isArray(d.unions) ? d.unions.filter(u=> u && Array.isArray(u.partners)).map(u=> Object.assign({}, u, { id:sid(u.id) || uid("u"), partners:L(u.partners), children:L(u.children), status:u.status === "divorced" || u.status === "partner" ? u.status : "married", date:KZ.parseDate(u.date) ? String(u.date) : "" })) : null };
  const people = d.people.filter(p=> p && typeof p === "object").map(cleanPerson), ids = new Map(people.map(p=> [p.id, p]));
  let unions;
  if(Array.isArray(d.unions)){
    unions = d.unions.filter(u=> u && Array.isArray(u.partners)).map(u=> ({ id:String(u.id || uid("u")), partners:[u.partners[0], u.partners[1]].map(x=> ids.has(x) ? x : null),
      children:Array.from(new Set((u.children||[]).filter(c=> ids.has(c)))), status:u.status || "married", date:u.date || "" }));
  }else{
    unions = []; const key = new Map();
    const of = (a, b)=>{ const k = [a||"", b||""].sort().join("|"); if(!key.has(k)){ const u = { id:uid("u"), partners:[a||null, b||null], children:[], status:"married", date:"" }; unions.push(u); key.set(k, u); } return key.get(k); };
    d.people.forEach(p=> (p.spouses||[]).forEach(s=>{ if(ids.has(s)) of(p.id, s); }));
    d.people.forEach(p=>{ const pa = (p.parents||[]).filter(x=> ids.has(x)); if(pa.length) of(pa[0], pa[1]).children.push(p.id); });
  }
  unions.forEach(u=>{ const a = ids.get(u.partners[0]), b = ids.get(u.partners[1]); if(a && b && a.gender !== "male" && b.gender === "male") u.partners.reverse(); });
  return { people:people, unions:unions.filter(tidyUnion) };
}
const tidyUnion = u => u.partners.filter(Boolean).length === 2 || (u.partners.some(Boolean) && u.children.length) || u.children.length > 1;
function cleanGroups(gs){
  return (Array.isArray(gs) ? gs : []).filter(g=> g && typeof g === "object").map(g=> ({ id:sid(g.id) || uid("g"), name:String(g.name || "無題のリスト"),
    people:(Array.isArray(g.people) ? g.people : []).filter(p=> p && KZ.parseDate(p.dob)).map(p=> ({ id:sid(p.id) || uid("m"), pid:sid(p.pid), name:String(p.name || "名称未設定"), dob:KZ.isoDate(KZ.parseDate(p.dob)) })) }));
}
function loadAll(){
  try{ PHOTOS = cleanPhotos(JSON.parse(get(LS_PHOTO))); }catch(e){ PHOTOS = {}; }
  try{ META = Object.assign(META, JSON.parse(get(LS_META))); }catch(e){}
  let fresh = true, lv = 0;
  try{
    const d = JSON.parse(get(LS));
    if(d && Array.isArray(d.people)){
      Object.assign(S, cleanTree(d)); S.pos = cleanPos(d.pos, new Set(S.people.map(p=> p.id))); S.sample = !!d.sample; lv = d.lv || 0; fresh = false;
      cleanSet(d.set);
      if(lv === LAYOUT_V && d.view && d.view.k) S.view = d.view;
    }
  }catch(e){}
  if(fresh) Object.assign(S, sampleTree(), { sample:true });
  let ages = null;
  for(const k of [LS_AGE, LS_AGE_OLD]) if(!ages) try{ const d = JSON.parse(get(k)); if(Array.isArray(d) && d.length) ages = "dob" in d[0] ? [{ name:"マイリスト", people:d }] : d; }catch(e){}
  A.groups = cleanGroups(ages);
  if(!A.groups.length) A.groups = [{ id:uid("g"), name:"マイリスト", people:[] }];
  return { fresh:fresh, relayout:lv !== LAYOUT_V };
}
function sampleTree(){
  const people = [["y1","山田","源蔵","やまだ げんぞう","","male","1928-03-04","2009-11-18"],["y2","山田","きよ","やまだ きよ","中村","female","1931-07-22","2016-02-09"],["y3","山田","昭一","やまだ しょういち","","male","1955-01-30"],
    ["y4","山田","美代子","やまだ みよこ","小林","female","1958-09-14"],["y5","佐藤","節子","さとう せつこ","山田","female","1959-05-02"],["y6","佐藤","直樹","さとう なおき","","male","1956-11-08"],["y7","山田","洋二","やまだ ようじ","","male","1963-04-19"],
    ["y8","山田","健太","やまだ けんた","","male","1983-02-11"],["y9","山田","里美","やまだ さとみ","高橋","female","1985-08-30"],["y10","山田","由紀","やまだ ゆき","","female","1986-12-05"],["y11","佐藤","大輔","さとう だいすけ","","male","1987-06-21"],
    ["y12","佐藤","あゆみ","さとう あゆみ","","female","1990-03-17"],["y13","山田","蓮","やまだ れん","","male","2012-10-03"],["y14","山田","陽菜","やまだ ひな","","female","2015-05-26"],["t1","高橋","誠","たかはし まこと","","male","1957-02-26"],["t2","高橋","和子","たかはし かずこ","渡辺","female","1960-10-11"]]
    .map(a=> cleanPerson({ id:a[0], surname:a[1], given:a[2], kana:a[3], maiden:a[4], gender:a[5], birth:a[6], death:a[7] }));
  const u = (id, a, b, c, date)=> ({ id:id, partners:[a, b], children:c, status:"married", date:date || "" });
  return { people:people, pos:{}, unions:[u("s1","y1","y2",["y3","y5","y7"],"1953-11-03"),u("s2","y3","y4",["y8","y10"],"1981-05-10"),u("s3","y6","y5",["y11","y12"],"1985-04-20"),u("s4","t1","t2",["y9"],"1983-10-10"),u("s5","y8","y9",["y13","y14"],"2010-06-06")] };
}

/* 履歴：保存のたびに直前の状態を積む。続けざまの変更は1手にまとめる */
const H = { undo:[], redo:[], last:null, at:0, lock:false };
const snap = ()=> JSON.stringify([S.people, S.unions, S.pos, A.groups, S.sample]);
function histUI(){ el("b-undo").disabled = !H.undo.length; el("b-redo").disabled = !H.redo.length; }
function histMark(){
  if(H.lock || H.last == null) return;
  const cur = snap(); if(cur === H.last) return;
  if(!H.undo.length || Date.now() - H.at > 900){ H.undo.push(H.last); if(H.undo.length > 100) H.undo.shift(); }
  H.redo = []; H.last = cur; H.at = Date.now(); histUI();
  META.edits++; put(LS_META, JSON.stringify(META));
  if(META.edits === 1 && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});
}
function histGo(from, to, msg){
  if(!from.length) return;
  closeModal(); if(TL.on) tlStop();
  const at = Object.assign({}, S.pos);
  to.push(snap()); H.lock = true;
  const d = JSON.parse(from.pop());
  S.people = d[0]; S.unions = d[1]; S.pos = d[2]; A.groups = d[3]; S.sample = d[4];
  recompute(); if(S.sel && !byId(S.sel)) S.sel = null;
  refresh({ from:at }); save(); saveAges(); H.lock = false; H.last = snap(); H.at = 0; histUI(); toast(msg);
}
const undo = ()=> histGo(H.undo, H.redo, "元に戻しました");
const redo = ()=> histGo(H.redo, H.undo, "やり直しました");

/* ============================================================
   3. 再計算と変更
   ============================================================ */
function visible(){
  const f = S.flt, deg = f.deg && S.sel ? KZ.kinship(S.sel, IX) : null, out = new Set();
  for(const p of S.people){
    if(f.surnames[p.surname || ""] === false || f.gender[p.gender] === false || (!f.dead && KZ.isDead(p)) || !KZ.matches(p, f.q)) continue;
    if(deg){ const r = deg.get(p.id); if(!r || r.deg > f.deg) continue; }
    out.add(p.id);
  }
  return out;
}
const filtering = ()=> VIS.size !== S.people.length;
function recompute(){
  IX = KZ.index(S); VIS = visible();
  const s = S.sel && byId(S.sel);
  KIN = s ? KZ.kinship(S.sel, IX) : new Map();
  LINE = s && S.set.focus ? new Set([S.sel, ...KZ.ancestors(S.sel, IX), ...KZ.descendants(S.sel, IX)]) : null;
}
function arrange(){
  const o = KZ.layout(S, Array.from(VIS), DIM); o.forEach((q, id)=>{ S.pos[id] = { x:q.x, y:q.y }; });
  /* 手前で表示されていない人の古い位置は残してよい（表示されるときに組み直す） */
}
function ensurePos(){ for(const id of VIS) if(!S.pos[id]){ arrange(); return; } }
/* データを変えたあとに必ず呼ぶ */
function commit(opt){
  opt = opt || {}; S.sample = false;
  const from = Object.assign({}, S.pos);
  S.unions = S.unions.filter(tidyUnion); recompute();
  if(opt.layout !== false && S.set.autoLayout) arrange(); else ensurePos();
  refresh({ from:from, panel:opt.panel }); save();
}
/* 画面を描き直す */
function refresh(o){
  o = o || {};
  if(S.mode === "tree"){ ensurePos(); drawTree(o.from); }
  else if(typeof drawPage === "function") drawPage();
  if(o.panel !== false) drawPanel();
}

function select(id, o){
  o = o || {};
  S.sel = id && byId(id) ? id : null; recompute();
  if(S.mode === "tree") drawTree();
  if(S.sel){
    if(P.open && P.kind !== "person"){ if(isPhone()) closePanel(); }
    if(o.panel || (!isPhone() && !isLow() && P.auto)) openPanel("person");
    else if(P.open && P.kind === "person") drawPanel();
    if(o.center !== false) centerOn(S.sel);
  }else if(P.open && P.kind === "person") closePanel(true);
}
function mkUnion(a, b, o){
  const A_ = byId(a), B = byId(b); let ps = [a || null, b || null];
  if(A_ && B && A_.gender !== "male" && B.gender === "male") ps.reverse();
  const u = Object.assign({ id:uid("u"), partners:ps, children:[], status:"married", date:"" }, o || {}); S.unions.push(u); return u;
}
function orderPair(u){ const a = byId(u.partners[0]), b = byId(u.partners[1]); if(a && b && a.gender !== "male" && b.gender === "male") u.partners.reverse(); }
/* base の type として who（登録済みの人物）を結ぶ */
function relate(base, type, who, o){
  o = o || {}; const ix = IX = KZ.index(S);
  if(type === "spouse"){
    const u = o.fill && S.unions.find(x=> x.id === o.fill);
    if(u){ u.partners[u.partners.indexOf(null)] = who; Object.assign(u, { status:o.status || "married", date:o.date || "" }); }
    else mkUnion(base, who, { status:o.status || "married", date:o.date || "" });
  }else if(type === "child"){
    const u = S.unions.find(x=> x.id === o.union) || (ix.asPartner.get(base)||[])[0] || mkUnion(base, null);
    const old = ix.childUnion.get(who); if(old) old.children = old.children.filter(x=> x !== who);
    u.children.push(who);
  }else if(type === "parent"){
    const u = ix.childUnion.get(base);
    if(!u) mkUnion(who, null).children.push(base);
    else u.partners[u.partners.indexOf(null)] = who;
  }else if(type === "sibling"){
    let u = ix.childUnion.get(base); if(!u){ u = mkUnion(null, null); u.children.push(base); }
    const old = ix.childUnion.get(who); if(old) old.children = old.children.filter(x=> x !== who);
    u.children.push(who);
  }
  IX = KZ.index(S); S.unions.forEach(orderPair);
}
/* 結んでよい相手か。だめなら理由を返す */
function cannot(base, type, who){
  if(base === who) return "本人とは結べません";
  const anc = KZ.ancestors(base, IX), dec = KZ.descendants(base, IX);
  if(type === "parent"){ if(KZ.parentsOf(base, IX).length > 1) return "親はすでに2人登録されています"; if(dec.has(who)) return "子孫を親にはできません"; if(KZ.parentsOf(base, IX).includes(who)) return "すでに親です"; }
  if(type === "child"){ if(anc.has(who)) return "先祖を子にはできません"; if(KZ.childrenOf(base, IX).includes(who)) return "すでに子です"; }
  if(type === "spouse"){ if(KZ.spousesOf(base, IX).includes(who)) return "すでに配偶者です"; if(anc.has(who) || dec.has(who)) return "直系の人とは結べません"; }
  if(type === "sibling"){ if(anc.has(who) || dec.has(who)) return "直系の人とは結べません"; if(KZ.siblingsOf(base, IX).includes(who)) return "すでにきょうだいです"; }
  return "";
}
function removePerson(id){
  S.people = S.people.filter(p=> p.id !== id); delete S.pos[id];
  S.unions.forEach(u=>{ u.partners = u.partners.map(p=> p === id ? null : p); u.children = u.children.filter(c=> c !== id); });
  A.groups.forEach(g=> g.people.forEach(m=>{ if(m.pid === id) m.pid = ""; }));         /* リストには名前と生年月日を残す */
  if(S.sel === id){ S.sel = null; if(P.kind === "person") closePanel(true); }
  commit(); saveAges();
}

/* ============================================================
   4. カードと線を描く
   ============================================================ */
const stage = el("stage"), wiresEl = el("wires"), nodesEl = el("nodes"), canvas = el("canvas");
const FAR = .5;                                       /* これより縮小したら、文字を枠いっぱいの大きさにする */
const TINY = .24;                                     /* さらに縮小したら、日付は読めないので名前だけを大きく出す */
const level = k => k < TINY ? 2 : k < FAR ? 1 : 0;
let far = 0;
/* おおよその文字幅（全角1・半角0.6） */
const emw = t => { let w = 0; for(const c of t) w += /[\x20-\x7e–]/.test(c) ? .62 : 1.02; return w; };

/* カードに載せる文字と大きさを決める。枠は固定なので、必ず収まる大きさに合わせる。
   画面と画像書き出しの両方がこれを使う */
function cardModel(p, scale, now, tiny){
  if(tiny){
    const t = KZ.shortName(p) || "名称未設定", n = emw(t); let s = 0, ln = 1;
    for(let l = 1; l <= 3; l++){ const v = Math.min((DIM.W - 22)/Math.max(1, l === 1 ? n : Math.ceil(n/l)*1.02), (DIM.H - 26)/(l*1.15), 88); if(v > s*1.1){ s = v; ln = l; } }
    return { av:false, age:"", rows:[{ c:"gn", t:t, s:s, lh:1.15, wrap:ln > 1 ? ln : 0 }] };
  }
  const inner = DIM.W - 22, av = S.set.avatar && scale <= 1.12, rows = [];
  const fit = (t, size, w)=> Math.min(size, (w || inner) / Math.max(1, emw(t)));
  const sn = (p.surname||"").trim(), gn = (p.given||"").trim(), main = gn || sn || "名称未設定";
  const dead = KZ.isDead(p), age = S.set.age ? KZ.ageText(p, now) : "";
  if(gn && sn){
    const m = S.set.maiden && p.maiden && p.maiden !== sn ? "旧 " + p.maiden : "", s = fit(sn + (m ? "  " + m : ""), 15*scale);
    rows.push({ c:"sn", t:sn, sub:m, s:s, lh:1.3 });
  }
  const two = emw(main) > 6.2;
  let gs = two ? Math.min(28*scale, inner/Math.ceil(emw(main)/2)) : fit(main, (av ? 30 : 32)*scale);
  if(two && gs < 20){ rows.push({ c:"gn", t:main, s:gs, lh:1.15, wrap:2 }); }
  else if(two){ const s1 = fit(main, 28*scale); if(s1 >= 19) rows.push({ c:"gn", t:main, s:s1, lh:1.2 }); else rows.push({ c:"gn", t:main, s:gs, lh:1.15, wrap:2 }); }
  else rows.push({ c:"gn", t:main, s:gs, lh:1.2 });
  const b = D8(p.birth), d = D8(p.death);
  if(b) rows.push({ c:"dt", t:b, s:fit(b, 15*scale), lh:1.36 });
  if(d && !(now && KZ.parseDate(p.death).y > now.y)) rows.push({ c:"dt", t:d + " 没", s:fit(d + " 没", 15*scale), lh:1.36 });
  else if(dead && !d) rows.push({ c:"dt", t:"没年不明", s:fit("没年不明", 14*scale), lh:1.36 });
  if(age && !av) rows.push({ c:"ag", t:age, s:fit(age, 15*scale), lh:1.36 });
  const h = rows.reduce((s, r)=> s + r.s*r.lh*(r.wrap||1), 0), room = DIM.H - 23 - (av ? 52 : 0);
  /* あふれるなら全体を縮め、余るなら枠いっぱいまで広げる（横幅は超えない） */
  const f = Math.min(av ? 1.25 : 1.06, room/h);
  rows.forEach(r=>{ const w = r.wrap ? 0 : emw(r.t + (r.sub ? "  " + r.sub : "")); r.s = f < 1 ? r.s*f : w ? Math.max(r.s, Math.min(r.s*f, inner/w)) : r.s; });
  return { av:av, age:age, rows:rows };
}
const cardScale = ()=> Math.max(S.set.fontScale, far ? 1.6 : 0);

function nodeHTML(p, now){
  const m = cardModel(p, cardScale(), now, far === 2), r = S.set.degree && KIN.get(p.id), px = n => n.toFixed(1) + "px";
  let h = r ? '<span class="rel ' + r.kind + '"><b>' + esc(r.label) + '</b>' + (r.deg ? '<i>' + (r.kind === "blood" ? "血" : "姻") + r.deg + '</i>' : '') + '</span>' : '';
  if(m.av){
    const a = m.age.match(/^(享年)?(約)?(\d+)(歳)?$/);
    h += '<div class="hd">' + face(p) + (a ? '<span class="ag">' + (a[1] || a[2] ? '<i>' + (a[1]||"") + (a[2]||"") + '</i>' : '') + '<b>' + a[3] + '</b>' + (a[4] ? '<i>歳</i>' : '') + '</span>' : '') + '</div>';
  }
  h += '<div class="tx">' + m.rows.map(x=> '<div class="' + x.c + (x.wrap ? " wrap" : "") + '" style="font-size:' + px(x.s) + ';line-height:' + px(x.s*x.lh) + '">' + esc(x.t) + (x.sub ? ' <small>' + esc(x.sub) + '</small>' : '') + '</div>').join("") + '</div>';
  return h;
}
const shown = id => VIS.has(id) && (!TL.on || TL.year >= (TL.at.get(id) || 0));
function geo(id){ const q = S.pos[id]; return { cx:q.x + DIM.W/2, cy:q.y + DIM.H/2, left:q.x, right:q.x + DIM.W, top:q.y, bottom:q.y + DIM.H, row:q.y }; }

function drawTree(from){
  far = level(S.view.k); drawNodes(from); drawWires(); drawTop(); drawDock(); applyView();
  el("empty").hidden = VIS.size > 0;
  if(!VIS.size) el("empty").innerHTML = S.people.length ? '<p>条件に合う人物がいません</p><button class="btn" data-act="flt-clear">絞り込みを解除</button>'
    : '<p class="big">家系図をつくりましょう</p><p>まずはあなた自身を登録してください。<br>そこから親・配偶者・子を足していけます。</p><button class="btn primary" data-act="add">自分を登録する</button>';
}
const at2 = q => "translate(" + q.x + "px," + q.y + "px)";     /* translate 単独の指定は古いスマホで効かない */
function drawNodes(from){
  const now = TL.on ? { y:TL.year, m:12, d:31, prec:3 } : null, frag = document.createDocumentFragment(), anim = from && !calm() && VIS.size < 260;
  const next = new Set();
  for(const p of S.people){
    if(!shown(p.id)) continue; next.add(p.id);
    const q = S.pos[p.id], n = document.createElement("div");
    let gone = KZ.isDead(p), pp = p;
    if(TL.on){ const d = KZ.parseDate(p.death); gone = d ? d.y <= TL.year : false; if(!gone) pp = Object.assign({}, p, { death:"", deceased:false }); }
    n.className = "node " + p.gender + (S.set.tint ? " tint" : "") + (gone ? " dead" : "") + (S.sel === p.id ? " sel" : "") + (LINE && !KIN.has(p.id) ? " dim" : "")
      + (PAIR.on ? (PAIR.path.has(p.id) ? " onpath" : PAIR.path.size ? " dim" : "") + (p.id === PAIR.a || p.id === PAIR.b ? " end" : "") : "") + (TL.on && TL.live && !TL.seen.has(p.id) ? " pop" : "");
    n.dataset.id = p.id; n.innerHTML = nodeHTML(pp, now);
    n.style.transform = at2(q);
    if(anim){
      const o = from[p.id];
      if(!o) n.classList.add("pop");
      else if(o.x !== q.x || o.y !== q.y) n.animate([{ transform:at2(o) }, { transform:at2(q) }], { duration:380, easing:"cubic-bezier(.2,.8,.2,1)" });
    }
    frag.appendChild(n);
  }
  TL.seen = next; nodesEl.textContent = ""; nodesEl.appendChild(frag);
  if(anim){ wiresEl.classList.remove("in"); void wiresEl.getBoundingClientRect(); wiresEl.classList.add("in"); }
}
let wireSeen = new Set();
function drawWires(){
  const opt = { D:DIM };
  if(PAIR.on){ opt.kid = (u, c)=> PAIR.edges.has(u.id + ">" + c); opt.pair = u => PAIR.edges.has(u.id); }
  else if(LINE){ opt.kid = (u, c)=> LINE.has(c) && u.partners.some(p=> p && LINE.has(p)); opt.pair = u => u.partners.includes(S.sel); }
  /* 時系列では、結婚した年（分からなければ第1子の前年）から夫婦の線を引く */
  const us = TL.on ? S.unions.filter(u=> (TL.wed.get(u.id) || 0) <= TL.year).map(u=> u.status === "divorced" ? Object.assign({}, u, { status:"married" }) : u) : S.unions;
  const w = KZ.wires(us, shown, geo, opt), keys = new Set(), f = n => n.toFixed(1), line = p => p.map(q=> f(q[0]) + "," + f(q[1])).join(" ");
  let s = "";
  for(const p of w.base){
    keys.add(p.k); const g = TL.on && TL.live && !wireSeen.has(p.k);
    if(p.dot) s += '<circle class="dot' + (p.hot ? " hot" : "") + '" cx="' + f(p.dot[0]) + '" cy="' + f(p.dot[1]) + '" r="4"/>';
    else s += '<polyline points="' + line(p.pts) + '"' + (g ? ' class="grow" pathLength="1"' : p.dash ? ' class="dash"' : '') + '/>';
  }
  w.hot.forEach(p=>{ s += '<polyline class="hot" points="' + line(p.pts) + '"/>'; });
  wireSeen = keys; wiresEl.innerHTML = s; wiresEl.classList.toggle("quiet", !!(LINE || (PAIR.on && PAIR.path.size)));
}

/* ============================================================
   5. 視点（移動・拡大縮小）
   ============================================================ */
/* 重なっている部品を除いた、実際に見えている範囲 */
function room(){
  const r = canvas.getBoundingClientRect(), ph = isPhone(); let L = 16, R = 16, T = 74, B = TL.on ? (ph ? 150 : 100) : 84;
  if(isLow()){ L = 70; T = 56; B = TL.on ? 88 : 12; }
  if(P.open){ if(ph) B = Math.max(B, el("panel").offsetHeight - (innerHeight - r.bottom)); else R = el("panel").offsetWidth + 28; }
  return { x:L, y:T, w:Math.max(80, r.width - L - R), h:Math.max(80, r.height - T - B) };
}
function applyView(){
  const v = S.view; stage.style.transform = "translate(" + v.x.toFixed(2) + "px," + v.y.toFixed(2) + "px) scale(" + v.k.toFixed(4) + ")";
  stage.style.setProperty("--w", clamp(1/v.k, .8, 3.2).toFixed(3));            /* 縮小しても線が消えないように太らせる */
  stage.style.setProperty("--u", clamp(.8/v.k, .8, 2.3).toFixed(3));
  el("z-pct").textContent = Math.round(v.k*100) + "%";
  canvas.style.backgroundPosition = v.x + "px " + v.y + "px";
  const f = level(v.k); if(f !== far){ far = f; drawNodes(); }
  placePill(); drawMini();
}
let fly = 0;
function setView(v, anim){
  cancelAnimationFrame(fly); const to = { x:v.x, y:v.y, k:clamp(v.k, .06, 3) }, a = Object.assign({}, S.view);
  if(!anim || calm()){ S.view = to; applyView(); saveView(); return; }
  const t0 = performance.now();
  const step = t =>{ const e = clamp((t - t0)/360, 0, 1), u = 1 - Math.pow(1 - e, 3); S.view = { x:a.x + (to.x - a.x)*u, y:a.y + (to.y - a.y)*u, k:a.k + (to.k - a.k)*u }; applyView(); if(e < 1) fly = requestAnimationFrame(step); else saveView(); };
  fly = requestAnimationFrame(step);
}
function bounds(){
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  VIS.forEach(id=>{ const q = S.pos[id]; if(q){ a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x + DIM.W); d = Math.max(d, q.y + DIM.H); } });
  return a > c ? null : { x:a, y:b, w:c - a, h:d - b };
}
function fit(anim){
  const b = bounds(); if(!b) return; const r = room(), k = clamp(Math.min(r.w/b.w, r.h/b.h), .06, 1.15);
  setView({ k:k, x:r.x + r.w/2 - (b.x + b.w/2)*k, y:r.y + r.h/2 - (b.y + b.h/2)*k }, anim !== false);
}
/* 選んだ人物を中央へ。本人が読めて、まわりも見える倍率に整える */
function centerOn(id){
  const q = S.pos[id]; if(!q || S.mode !== "tree") return; const r = room();
  const t = clamp(Math.min(r.w/(DIM.W*3.5), r.h/(DIM.H*3.1)), .55, .86); let k = S.view.k; if(k < t*.85 || k > t*1.7) k = t;
  setView({ k:k, x:r.x + r.w/2 - (q.x + DIM.W/2)*k, y:r.y + r.h/2 - (q.y + DIM.H/2)*k }, true);
}
function zoomAt(f, mx, my, anim){ const v = S.view, k = clamp(v.k*f, .06, 3), g = k/v.k; setView({ k:k, x:mx - (mx - v.x)*g, y:my - (my - v.y)*g }, anim); }
function zoomBy(f){ const r = room(); zoomAt(f, r.x + r.w/2, r.y + r.h/2, true); }

canvas.addEventListener("wheel", e=>{
  e.preventDefault(); const r = canvas.getBoundingClientRect(), u = e.deltaMode === 1 ? 16 : 1;
  if(e.shiftKey && !e.ctrlKey){ setView({ k:S.view.k, x:S.view.x - (e.deltaY || e.deltaX)*u, y:S.view.y }); return; }
  zoomAt(Math.exp(-e.deltaY*u*(e.ctrlKey ? .01 : .0016)), e.clientX - r.left, e.clientY - r.top);
}, { passive:false });

/* 指・マウス。カードを動かせるのは選択中の人だけ。2本指は拡大しながら移動もできる */
const PT = new Map(); let G = null;
const mid = ()=>{ const a = Array.from(PT.values()); return { x:(a[0].x + a[1].x)/2, y:(a[0].y + a[1].y)/2, d:Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1 }; };
canvas.addEventListener("pointerdown", e=>{
  if(e.button > 1) return; cancelAnimationFrame(fly);
  try{ canvas.setPointerCapture(e.pointerId); }catch(x){}
  PT.set(e.pointerId, { x:e.clientX, y:e.clientY });
  if(PT.size === 2){ if(G && G.t === "card") endCard(); G = { t:"pinch", m:mid(), v:Object.assign({}, S.view) }; return; }
  if(PT.size > 2) return;
  const n = e.target.closest(".node"), id = n && n.dataset.id;
  G = { t: id && id === S.sel && !PAIR.on && !TL.on ? "card" : "pan", id:id, n:n, x:e.clientX, y:e.clientY, th:e.pointerType === "touch" ? 9 : 4, v:Object.assign({}, S.view), o:id ? Object.assign({}, S.pos[id]) : null, moved:false };
});
canvas.addEventListener("pointermove", e=>{
  if(!PT.has(e.pointerId) || !G) return; PT.set(e.pointerId, { x:e.clientX, y:e.clientY });
  if(G.t === "pinch"){
    if(PT.size < 2) return; const m = mid(), r = canvas.getBoundingClientRect(), k = clamp(G.v.k*m.d/G.m.d, .06, 3), g = k/G.v.k;
    S.view = { k:k, x:m.x - r.left - (G.m.x - r.left - G.v.x)*g, y:m.y - r.top - (G.m.y - r.top - G.v.y)*g }; applyView(); return;
  }
  const dx = e.clientX - G.x, dy = e.clientY - G.y;
  if(!G.moved){ if(Math.abs(dx) + Math.abs(dy) < G.th) return; G.moved = true; canvas.classList.add(G.t === "card" ? "dragging" : "panning"); if(G.t === "card") el("pill").hidden = true; }
  if(G.t === "pan"){ S.view.x = G.v.x + dx; S.view.y = G.v.y + dy; applyView(); return; }
  let x = G.o.x + dx/S.view.k, y = G.o.y + dy/S.view.k;                          /* ほかのカードの縦横にそろう位置で吸いつく */
  const near = 9/S.view.k;
  VIS.forEach(id=>{ if(id === G.id) return; const q = S.pos[id]; if(Math.abs(q.y - y) < near) y = q.y; if(Math.abs(q.x - x) < near) x = q.x; });
  S.pos[G.id] = { x:Math.round(x), y:Math.round(y) }; const n = nodesEl.querySelector(".sel"); if(n) n.style.transform = at2(S.pos[G.id]); drawWires();
});
function endCard(){ canvas.classList.remove("dragging"); if(G.moved){ S.sample = false; save(); drawTree(); toast("カードを動かしました（「整列」で元の並びに戻ります）"); } }
function endPt(e){
  if(!PT.delete(e.pointerId) || !G) return;
  if(G.t === "pinch"){ if(!PT.size){ G = null; saveView(); } return; }
  canvas.classList.remove("panning"); const g = G;
  if(g.t === "card") endCard(); else if(g.moved) saveView();
  G = null; if(g.moved || e.type === "pointercancel") return;
  if(PAIR.on){ if(g.id) pairPick(g.id); return; }
  if(g.id){ if(g.id === S.sel) openPanel("person"); else select(g.id); }          /* もう一度触ると詳細 */
  else{ if(isPhone() && P.open) closePanel(); else if(S.sel) select(null); else if(P.open) closePanel(); }
}
canvas.addEventListener("pointerup", endPt); canvas.addEventListener("pointercancel", endPt);

/* 全体図（画面に収まりきらないときだけ） */
const mini = el("mini");
function drawMini(){
  const b = bounds(), r = canvas.getBoundingClientRect(), v = S.view;
  const big = b && (b.w*v.k > r.width*1.15 || b.h*v.k > r.height*1.15); mini.hidden = isPhone() || !big; if(mini.hidden) return;
  const W = 160, k = Math.min(W/b.w, 100/b.h), Hh = Math.max(34, b.h*k), dpr = devicePixelRatio || 1, c = mini.getContext("2d");
  if(mini.width !== Math.round(W*dpr) || mini.height !== Math.round(Hh*dpr)){ mini.width = W*dpr; mini.height = Hh*dpr; mini.style.width = W + "px"; mini.style.height = Hh + "px"; }
  const cs = getComputedStyle(document.documentElement), col = n => cs.getPropertyValue(n).trim(), ox = (W - b.w*k)/2, oy = (Hh - b.h*k)/2;
  mini._m = { k:k, ox:ox - b.x*k, oy:oy - b.y*k };
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, Hh);
  VIS.forEach(id=>{ const q = S.pos[id], p = byId(id); if(!q || !p) return; c.fillStyle = id === S.sel ? col("--ink") : col("--" + p.gender); c.globalAlpha = id === S.sel ? 1 : .55; c.fillRect(ox + (q.x - b.x)*k, oy + (q.y - b.y)*k, Math.max(2, DIM.W*k - 1), Math.max(2, DIM.H*k - 1)); });
  c.globalAlpha = 1; c.strokeStyle = col("--ink"); c.lineWidth = 1.5; c.strokeRect(ox + (-v.x/v.k - b.x)*k, oy + (-v.y/v.k - b.y)*k, r.width/v.k*k, r.height/v.k*k);
}
function miniGo(e){ const r = mini.getBoundingClientRect(), m = mini._m, q = room(), k = S.view.k; setView({ k:k, x:q.x + q.w/2 - (e.clientX - r.left - m.ox)/m.k*k, y:q.y + q.h/2 - (e.clientY - r.top - m.oy)/m.k*k }); }
mini.addEventListener("pointerdown", e=>{ mini.setPointerCapture(e.pointerId); miniGo(e); });
mini.addEventListener("pointermove", e=>{ if(e.buttons) miniGo(e); });

/* ============================================================
   6. 上の帯・道具箱・カード下の追加ボタン
   ============================================================ */
const MODES = [["tree","家系図","tree"],["age","年齢管理","cake"],["log","記録","book"]];
function drawChrome(){
  $$(".modes,.tabbar").forEach(n=>{ n.innerHTML = MODES.map(m=> '<button data-mode="' + m[0] + '" aria-current="' + (S.mode === m[0] ? "page" : "false") + '">' + ic(m[2]) + '<span>' + m[1] + '</span></button>').join(""); });
}
const DOCK = [["add","追加","plus"],["arrange","整列",""],["time","時系列","time"],["pair","続柄","pair"],["filter","絞り込み","filter"],["view","表示","eye"]];
function drawDock(){
  const on = { pair:PAIR.on, filter:filtering() || (P.open && P.kind === "filter"), view:P.open && P.kind === "view" };
  el("dock").innerHTML = DOCK.map(d=> '<button data-act="' + d[0] + '"' + (on[d[0]] ? ' class="on"' : '') + '>' + (d[2] ? ic(d[2]) : '<b class="auto">AUTO</b>') + '<span>' + d[1] + '</span></button>').join("");
  el("dock").hidden = TL.on;
}
function drawTop(){
  const p = S.sel && byId(S.sel), sb = el("selbar");
  sb.hidden = !p || PAIR.on;
  if(p) sb.innerHTML = '<button class="who" data-act="detail" title="詳細を開く">' + face(p, "xs") + '<span><small>選択中</small><b>' + esc(KZ.fullName(p)) + '</b></span></button><button class="cl" data-act="desel" aria-label="選択を解除">' + ic("x") + '</button>';
  const fc = el("fchip"); fc.hidden = !filtering() || PAIR.on; fc.innerHTML = ic("filter") + '<span>' + VIS.size + ' / ' + S.people.length + '名を表示中</span>' + ic("x"); fc.dataset.act = "flt-clear"; fc.title = "絞り込みを解除";
  const sm = el("sample"); sm.hidden = !S.sample || !!p || PAIR.on || TL.on || filtering();
  if(!sm.hidden) sm.innerHTML = '<span>これは見本の家系図です</span><button data-act="start">自分の家系図をつくる</button>';
}
function placePill(){
  const n = el("pill"), q = S.sel && S.pos[S.sel];
  if(!q || PAIR.on || TL.on || !VIS.has(S.sel) || (G && G.t === "card" && G.moved) || ((isPhone() || isLow()) && P.open)){ n.hidden = true; return; }
  if(n.dataset.id !== S.sel || n.hidden){
    const full = KZ.parentsOf(S.sel, IX).length > 1;
    n.innerHTML = [["parent","親","up"],["spouse","配偶者","heart"],["child","子","down"],["sibling","きょうだい","sib"]].map(b=> '<button data-rel="' + b[0] + '"' + (b[0] === "parent" && full ? ' disabled title="両親とも登録済みです"' : '') + '>' + ic(b[2]) + '<span>' + b[1] + '</span></button>').join("") + '<i></i><button data-act="detail">' + ic("edit") + '<span>詳細</span></button>';
    n.dataset.id = S.sel; n.hidden = false;
  }
  const v = S.view, r = canvas.getBoundingClientRect(), w = n.offsetWidth, h = n.offsetHeight, cx = v.x + (q.x + DIM.W/2)*v.k, b = v.y + (q.y + DIM.H)*v.k + 9, t = v.y + q.y*v.k;
  const low = isLow(), maxY = r.height - (low ? 8 : 84) - h, y = b > maxY ? Math.max(62, Math.min(t - h - 40*v.k - 8, maxY)) : Math.max(62, b);
  n.style.transform = "translate(" + Math.round(clamp(cx - w/2, low ? 70 : 8, Math.max(8, r.width - w - (P.open && !isPhone() ? el("panel").offsetWidth + 24 : 8)))) + "px," + Math.round(y) + "px)";
  n.classList.toggle("off", cx < -40 || cx > r.width + 40 || b < 0 || t > r.height);
}

/* ============================================================
   7. 詳細・絞り込み・表示の設定（PC は右、スマホは下から）
   ============================================================ */
const P = { open:false, kind:"", edit:false, auto:true };
const panel = el("panel"), pHead = el("p-head"), pBody = el("p-body");
function openPanel(kind, o){
  if(P.kind !== kind || !P.open){ P.edit = false; pBody.scrollTop = 0; panel.classList.remove("tall"); }
  if(kind === "person") P.auto = true;
  P.open = true; P.kind = kind; if(o && "edit" in o) P.edit = o.edit;
  panel.hidden = false; panel.style.transform = ""; el("app").classList.add("has-panel"); drawPanel(); drawDock(); placePill();
  if(kind === "person" && S.sel && S.mode === "tree") centerOn(S.sel);
}
function closePanel(keep){
  if(!P.open) return; if(P.kind === "person" && !keep && !isPhone()) P.auto = false;
  P.open = false; panel.hidden = true; el("app").classList.remove("has-panel"); drawDock(); placePill(); drawMini();
}
function drawPanel(){
  if(!P.open) return;
  const head = (t, extra)=> '<i class="grip"></i><h2>' + t + '</h2>' + (extra||"") + '<button class="ib" data-act="p-close" aria-label="閉じる">' + ic("x") + '</button>';
  if(P.kind === "person"){
    const p = S.sel && byId(S.sel); if(!p){ closePanel(true); return; }
    pHead.innerHTML = head(P.edit ? "編集" : "詳細", '<button class="btn small' + (P.edit ? " primary" : "") + '" data-act="' + (P.edit ? "p-done" : "p-edit") + '">' + (P.edit ? "完了" : ic("edit") + "編集") + '</button>');
    pBody.innerHTML = P.edit ? personForm(p) : personView(p); if(P.edit) bindPersonForm(p);
  }else if(P.kind === "filter"){ pHead.innerHTML = head("絞り込み"); panelFilter(); }
  else{ pHead.innerHTML = head("表示"); panelView(); }
}
const row = (k, v)=> v ? '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>' : "";
const chip = (id, sub)=>{ const p = byId(id); return p ? '<button class="pchip" data-go="' + id + '">' + face(p, "xs") + '<span><b>' + esc(KZ.fullName(p)) + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>' : ""; };

function personView(p){
  const b = KZ.parseDate(p.birth), d = KZ.parseDate(p.death), dead = KZ.isDead(p), nb = dead ? null : KZ.nextBirthday(p.birth), ms = dead ? null : KZ.milestone(p.birth), g = KZ.gradeOf(p);
  let h = '<div class="prof ' + p.gender + '">' + face(p, "xl") + '<div>' + (p.kana ? '<small>' + esc(p.kana) + '</small>' : '') + '<h3>' + esc(KZ.fullName(p)) + '</h3><p>' + (p.maiden ? '<span>旧姓 ' + esc(p.maiden) + '</span>' : '') + '<span>' + GENDERS[p.gender] + '</span>' + (dead ? '<span>故人</span>' : '') + '</p></div><strong>' + (KZ.ageText(p) || "—") + '</strong></div>';
  h += '<dl class="facts">' + row("生まれ", DJ(p.birth) + (b ? '<small>' + (S.set.wareki ? b.y + "年" : KZ.eraYear(b.y, b.m, b.d) + "年") + '・' + KZ.eto(b.y).k + '（' + KZ.eto(b.y).yomi + '）年' + (b.prec === 3 ? '・' + KZ.zodiac(b.m, b.d) : '') + '</small>' : ''))
    + (dead ? row("没", d ? DJ(p.death) + '<small>' + (S.set.wareki ? d.y : KZ.eraYear(d.y, d.m, d.d)) + '年</small>' : "没年不明") : "")
    + row("学年", g) + (nb ? row("次の誕生日", nb.days === 0 ? "今日 🎉" : "あと" + nb.days + "日<small>" + nb.age + "歳になります</small>") : "")
    + (ms && ms.left <= 25 ? row("節目", ms.name + '<small>' + ms.year + "年・" + ms.age + "歳" + (ms.left ? "（" + ms.left + "年後）" : "（今年）") + '</small>') : "") + row("メモ", esc(p.note).replace(/\n/g, "<br>")) + '</dl>';
  /* 家族 */
  const ix = IX, sec = (t, a)=> a.length ? '<div class="fam"><h4>' + t + '</h4><div>' + a.join("") + '</div></div>' : "", y = q => { const x = byId(q); return esc([D8(x.birth), KZ.ageText(x)].filter(Boolean).join("・")); };
  const sib = KZ.siblingsOf(p.id, ix).map(byId).sort(KZ.byBirth);
  h += '<section class="sect"><h3>家族</h3>' + sec("親", KZ.parentsOf(p.id, ix).map(q=> chip(q, y(q))));
  (ix.asPartner.get(p.id)||[]).forEach(u=>{
    const o = u.partners.find(x=> x && x !== p.id), st = u.status === "divorced" ? "離婚" : u.status === "partner" ? "事実婚" : "";
    if(o) h += sec("配偶者", [chip(o, [st, u.date ? DJ(u.date) + " 結婚" : ""].filter(Boolean).join("・") || y(o)) + '<button class="ib soft" data-union="' + u.id + '" aria-label="婚姻の情報を編集">' + ic("edit") + '</button>']);
    h += sec((KZ.spousesOf(p.id, ix).length > 1 && o ? KZ.shortName(byId(o)) + "との" : "") + "子", u.children.map(byId).filter(Boolean).sort(KZ.byBirth).map(q=> chip(q.id, y(q.id))));
  });
  h += sec("きょうだい", sib.map(q=> chip(q.id, y(q.id))));
  h += '<div class="adders">' + [["parent","親"],["spouse","配偶者"],["child","子"],["sibling","きょうだい"]].map(a=> '<button data-rel="' + a[0] + '"' + (a[0] === "parent" && KZ.parentsOf(p.id, ix).length > 1 ? " disabled" : "") + '>' + ic("plus") + a[1] + '</button>').join("") + '</div></section>';
  /* 親族の一覧 */
  const kin = Array.from(KIN).filter(k=> k[0] !== p.id && byId(k[0])).sort((a, b)=> a[1].deg - b[1].deg || KZ.byBirth(byId(a[0]), byId(b[0])));
  if(kin.length) h += '<details class="sect"' + (P.kinOpen ? " open" : "") + '><summary>この人から見た親族（' + kin.length + '名）</summary><div class="kin">' + kin.map(k=> '<button data-go="' + k[0] + '"><b>' + esc(k[1].label) + '</b><span>' + esc(nameOf(k[0])) + '</span><i>' + (KZ.degText(k[1]) || "配偶者") + '</i></button>').join("") + '</div><p class="note">法律上の「親族」は、6親等までの血族・配偶者・3親等までの姻族です。</p></details>';
  return h + '<section class="sect acts">' + (S.mode === "tree" ? '' : '<button class="btn primary" data-act="see">' + ic("tree") + '家系図で見る</button>') + '<button class="btn" data-act="pair-from">' + ic("pair") + 'だれかとの続柄を調べる</button><button class="btn" data-act="relink">' + ic("link") + '登録済みの人と結ぶ</button><button class="btn danger" data-act="del">' + ic("trash") + 'この人物を削除</button></section>';
}

/* ---------- 日付の入力：元号を選んで、年・月・日を数字で ---------- */
function dateField(id, v){
  const p = KZ.parseDate(v), e = p && S.set.wareki ? KZ.eraOf(p.y, p.m, p.d) : null, era = e ? e.name : "";
  return '<div class="date" id="' + id + '" data-date><select aria-label="元号">' + [["","西暦"]].concat(KZ.ERA.map(x=> [x[0], x[0]])).map(x=> '<option value="' + x[0] + '"' + (x[0] === era ? " selected" : "") + '>' + x[1] + '</option>').join("") + '</select>'
    + [["y","年",p ? (e ? e.n : p.y) : "",4],["m","月",p && p.m || "",2],["d","日",p && p.d || "",2]].map(x=> '<label><input data-k="' + x[0] + '" inputmode="numeric" autocomplete="off" maxlength="' + (x[0] === "y" ? 12 : 2) + '" value="' + x[2] + '" aria-label="' + x[1] + '"><span>' + x[1] + '</span></label>').join("") + '</div><p class="hint" data-for="' + id + '"></p>';
}
/* { v:"1983-02-11", bad:"" }。年だけ・年月だけでもよい */
function readDate(id){
  const n = el(id), era = n.querySelector("select").value, g = k => n.querySelector('[data-k="' + k + '"]').value.trim(), y = g("y"), m = g("m"), d = g("d");
  if(!y && !m && !d) return { v:"", bad:"" };
  if(!y) return { v:"", bad:"年を入れてください" };
  if(d && !m) return { v:"", bad:"月を入れてください" };
  const p = KZ.parseDate(era + y + (m ? "-" + m : "") + (d ? "-" + d : ""));
  if(!era && y.length < 4) return { v:"", bad:"年は4けたで入れてください", soft:true };
  if(!p || (d && +d > KZ.dim(p.y, +m))) return { v:"", bad:"この日付はありません" };
  if(p.y > KZ.today().y + 1) return { v:"", bad:"未来の日付です" };
  if(p.y < 1000) return { v:"", bad:"年は4けたで入れてください", soft:true };
  return { v:KZ.isoDate(p), p:p, bad:"" };
}
function bindDate(id, cb){
  const n = el(id), ins = $$("input", n), hint = $('[data-for="' + id + '"]', n.parentNode);
  const show = ()=>{ const r = readDate(id); hint.className = "hint" + (r.bad && !r.soft ? " bad" : ""); hint.textContent = r.bad || (r.p ? KZ.fmtJa(r.v, !n.querySelector("select").value) + (r.p.prec < 3 ? "（分かる範囲だけでも登録できます）" : "") : ""); return r; };
  n.addEventListener("input", e=>{
    const t = e.target;
    if(t.tagName === "INPUT"){
      if(e.isComposing) return;
      if(t.dataset.k === "y" && !/^\d*$/.test(t.value.normalize("NFKC"))){                   /* 「昭和58年2月11日」などの貼り付け */
        const p = KZ.parseDate(t.value.normalize("NFKC")); if(p){ n.querySelector("select").value = ""; ins[0].value = p.y; ins[1].value = p.m || ""; ins[2].value = p.d || ""; }
      }else{
        t.value = t.value.normalize("NFKC").replace(/\D/g, "").slice(0, t.dataset.k === "y" ? 4 : 2);
        const era = n.querySelector("select").value, k = t.dataset.k, full = k === "y" ? t.value.length >= (era ? 2 : 4) : k === "m" ? t.value.length === 2 || +t.value > 1 : false;
        if(full && document.activeElement === t){ const nx = ins[k === "y" ? 1 : 2]; if(!nx.value) nx.focus(); }
      }
    }
    const r = show(); if(cb) cb(r);
  });
  n.addEventListener("keydown", e=>{ const i = ins.indexOf(e.target); if(e.key === "Backspace" && i > 0 && !e.target.value){ e.preventDefault(); ins[i-1].focus(); } });
  show();
}
const genderSeg = (id, v)=> '<div class="seg gender" id="' + id + '" role="group" aria-label="性別">' + Object.keys(GENDERS).map(g=> '<button type="button" data-v="' + g + '" class="' + g + '" aria-pressed="' + (v === g) + '">' + GENDERS[g] + '</button>').join("") + '</div>';
function bindSeg(n, cb){ n.addEventListener("click", e=>{ const b = e.target.closest("button"); if(!b) return; $$("button", n).forEach(x=> x.setAttribute("aria-pressed", x === b)); if(cb) cb(b.dataset.v); }); }
const segVal = n => { const b = n.querySelector('[aria-pressed="true"]'); return b ? b.dataset.v : ""; };
const sw = (id, t, on, sub)=> '<label class="sw"><span>' + t + (sub ? '<small>' + sub + '</small>' : '') + '</span><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + '></label>';

function personForm(p){
  return '<div class="photo-edit">' + face(p, "xl") + '<div><label class="btn small">' + ic("photo") + (p.photo ? "写真を変える" : "写真を選ぶ") + '<input type="file" accept="image/*" id="f-photo" hidden></label>' + (p.photo ? '<button class="btn small" data-act="photo-del">外す</button>' : '') + '<p class="note">写真はこの端末の中だけに保存されます。</p></div></div>'
    + '<div class="two"><div class="field"><label for="f-surname">姓</label><input class="inp" id="f-surname" value="' + esc(p.surname) + '"></div><div class="field"><label for="f-given">名</label><input class="inp" id="f-given" value="' + esc(p.given) + '"></div></div>'
    + '<div class="field"><label for="f-kana">ふりがな</label><input class="inp" id="f-kana" value="' + esc(p.kana) + '" placeholder="やまだ はなこ"></div><div class="field"><label for="f-maiden">旧姓</label><input class="inp" id="f-maiden" value="' + esc(p.maiden) + '"></div>'
    + '<div class="field"><label>性別</label>' + genderSeg("f-gender", p.gender) + '</div><div class="field"><label>生年月日</label>' + dateField("f-birth", p.birth) + '</div>'
    + sw("f-dead", "故人", KZ.isDead(p)) + '<div class="field" id="f-dwrap"' + (KZ.isDead(p) ? "" : " hidden") + '><label>没年月日</label>' + dateField("f-death", p.death) + '</div>'
    + '<div class="field"><label for="f-note">メモ</label><textarea class="inp" id="f-note" rows="4" placeholder="出身地、仕事、思い出など">' + esc(p.note) + '</textarea></div><p class="note">変更はその場で保存されます。</p>';
}
function bindPersonForm(p){
  const live = ()=>{ S.sample = false; recompute(); if(S.mode === "tree") drawTree(); save(); };                 /* 入力欄は描き直さない（変換中の文字や位置を保つ） */
  ["surname","given","kana","maiden","note"].forEach(k=> el("f-" + k).addEventListener("input", function(){ p[k] = this.value; live(); }));
  const order = ()=> commit({ panel:false });
  bindDate("f-birth", r=>{ if(r.bad) return; const was = p.birth; p.birth = r.v; if(KZ.sortKey(was) !== KZ.sortKey(r.v)) order(); });
  bindDate("f-death", r=>{ if(r.bad) return; p.death = r.v; p.deceased = el("f-dead").checked; live(); });
  el("f-dead").addEventListener("change", function(){ p.deceased = this.checked; el("f-dwrap").hidden = !this.checked; if(!this.checked) p.death = ""; else{ const r = readDate("f-death"); p.death = r.v; } live(); });
  bindSeg(el("f-gender"), v=>{ p.gender = v; S.unions.forEach(orderPair); commit({ panel:false }); });
  el("f-photo").addEventListener("change", function(){ const f = this.files[0]; if(f) setPhoto(p, f); });
}
/* 写真：中央を正方形に切り抜いて小さくしてから保存する */
function setPhoto(p, file){
  const url = URL.createObjectURL(file), im = new Image();
  im.onerror = ()=>{ URL.revokeObjectURL(url); toast("この画像は読み込めませんでした"); };
  im.onload = ()=>{
    const c = document.createElement("canvas"), n = 256, s = Math.min(im.width, im.height); c.width = c.height = n;
    c.getContext("2d").drawImage(im, (im.width - s)/2, Math.max(0, (im.height - s)*.35), s, s, 0, 0, n, n); URL.revokeObjectURL(url);
    const k = uid("ph"); PHOTOS[k] = c.toDataURL("image/jpeg", .82);
    if(!savePhotos()){ delete PHOTOS[k]; savePhotos(); toast("保存できる容量を超えました。使っていない写真を外してください", 5000); return; }
    p.photo = k; commit({ layout:false });
  };
  im.src = url;
}

function panelFilter(){
  const cnt = {}; S.people.forEach(p=>{ const k = p.surname || ""; cnt[k] = (cnt[k]||0) + 1; });
  const f = S.flt, me = S.sel && byId(S.sel), ks = Object.keys(cnt).sort((a, b)=> cnt[b] - cnt[a] || a.localeCompare(b, "ja"));
  pBody.innerHTML = '<div class="field"><label for="q">名前・ふりがな・旧姓・メモ</label><input class="inp" id="q" type="search" value="' + esc(f.q) + '" placeholder="例：やまだ"></div>'
    + '<div class="field"><label>姓</label><div class="tags" id="f-sn">' + ks.map(k=> '<button data-v="' + esc(k) + '" aria-pressed="' + (f.surnames[k] !== false) + '">' + (esc(k) || "姓なし") + '<i>' + cnt[k] + '</i></button>').join("") + '</div><div class="mini-links"><button data-v="all">すべて選ぶ</button><button data-v="none">すべて外す</button></div></div>'
    + '<div class="field"><label>性別</label><div class="tags" id="f-g">' + Object.keys(GENDERS).map(g=> '<button data-v="' + g + '" aria-pressed="' + (f.gender[g] !== false) + '">' + GENDERS[g] + '</button>').join("") + '</div></div>'
    + sw("f-dd", "故人も表示する", f.dead) + '<div class="field"><label>親等の近さ</label><p class="note">' + (me ? esc(KZ.fullName(me)) + ' を中心に' : '先に家系図で人物を選んでください') + '</p><div class="seg" id="f-deg">' + [[0,"全員"],[1,"1"],[2,"2"],[3,"3"],[4,"4"],[6,"6親等"]].map(x=> '<button data-v="' + x[0] + '" aria-pressed="' + (f.deg === x[0]) + '"' + (me || !x[0] ? "" : " disabled") + '>' + x[1] + '</button>').join("") + '</div></div>'
    + '<button class="btn wide" data-act="flt-clear">絞り込みを解除</button>';
  const go = ()=>{ const from = Object.assign({}, S.pos); recompute(); arrange(); drawTree(from); if(VIS.size) fit(); save(); };
  let t = 0; el("q").addEventListener("input", function(){ f.q = this.value; clearTimeout(t); t = setTimeout(go, 180); });
  el("f-sn").addEventListener("click", e=>{ const b = e.target.closest("button"); if(!b) return; const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); f.surnames[b.dataset.v] = on; go(); });
  $(".mini-links", pBody).addEventListener("click", e=>{ const b = e.target.closest("button"); if(!b) return; const on = b.dataset.v === "all"; ks.forEach(k=>{ f.surnames[k] = on; }); $$("#f-sn button").forEach(x=> x.setAttribute("aria-pressed", on)); go(); });
  el("f-g").addEventListener("click", e=>{ const b = e.target.closest("button"); if(!b) return; const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); f.gender[b.dataset.v] = on; go(); });
  el("f-dd").addEventListener("change", function(){ f.dead = this.checked; go(); });
  bindSeg(el("f-deg"), v=>{ f.deg = +v; go(); });
}
function clearFilter(){ const from = Object.assign({}, S.pos); S.flt = FLT0(); recompute(); arrange(); drawTree(from); if(P.open && P.kind === "filter") drawPanel(); fit(); save(); }

function panelView(){
  const s = S.set;
  pBody.innerHTML = '<div class="field"><label for="v-font">文字の大きさ <b id="v-fv">' + Math.round(s.fontScale*100) + '%</b></label><input type="range" id="v-font" min="0.8" max="1.6" step="0.05" value="' + s.fontScale + '"><p class="note">カードの枠は変わりません。文字は必ず枠に収まる大きさに整えます。</p></div>'
    + '<section class="sect"><h3>カード</h3>' + sw("v-avatar", "顔写真・頭文字", s.avatar) + sw("v-tint", "性別で色分け", s.tint) + sw("v-maiden", "旧姓", s.maiden) + sw("v-age", "年齢・享年", s.age) + sw("v-wareki", "日付を和暦で", s.wareki) + '</section>'
    + '<section class="sect"><h3>人物を選んだとき</h3>' + sw("v-degree", "続柄と親等を出す", s.degree) + sw("v-focus", "直系を太線で強調", s.focus, "親族でない人は薄くなります") + '</section>'
    + '<section class="sect"><h3>そのほか</h3>' + sw("v-autoLayout", "変更したら自動で整列", s.autoLayout, "オフにすると、動かしたカードの位置を保ちます") + sw("v-dark", "黒い画面", isDark()) + '</section>';
  el("v-font").addEventListener("input", function(){ s.fontScale = +this.value; el("v-fv").textContent = Math.round(s.fontScale*100) + "%"; drawNodes(); saveView(); });
  ["avatar","tint","maiden","age","wareki","degree","focus","autoLayout"].forEach(k=> el("v-" + k).addEventListener("change", function(){ s[k] = this.checked; recompute(); drawTree(); save(); }));
  el("v-dark").addEventListener("change", function(){ setTheme(this.checked); });
}
const isDark = ()=>{ const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme:dark)").matches; };
function setTheme(d){ document.documentElement.dataset.theme = d ? "dark" : "light"; put(LS + "-theme", d ? "dark" : "light"); themeColor(); if(S.mode === "tree") drawMini(); }
function themeColor(){ $('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--panel").trim(); }

/* スマホ：上の帯を下へ払うと閉じ、上へ払うと広がる */
(function(){
  let y0 = null, dy = 0;
  pHead.addEventListener("pointerdown", e=>{ if(!isPhone() || e.target.closest("button")) return; y0 = e.clientY; dy = 0; panel.style.transition = "none"; pHead.setPointerCapture(e.pointerId); });
  pHead.addEventListener("pointermove", e=>{ if(y0 == null) return; dy = e.clientY - y0; panel.style.transform = "translateY(" + Math.max(0, dy) + "px)"; });
  const up = ()=>{ if(y0 == null) return; y0 = null; panel.style.transition = ""; panel.style.transform = ""; if(dy > 70){ if(panel.classList.contains("tall") && dy < 260) panel.classList.remove("tall"); else closePanel(); } else if(dy < -40) panel.classList.add("tall"); };
  pHead.addEventListener("pointerup", up); pHead.addEventListener("pointercancel", up);
})();

/* ============================================================
   8. ダイアログとお知らせ
   ============================================================ */
const modal = el("modal"); let backTo = null;
function openModal(title, body, foot, o){
  o = o || {}; if(!modal.firstChild) backTo = document.activeElement;
  modal.innerHTML = '<div class="scrim' + (o.cls ? " " + o.cls : "") + '"><div class="dlg" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="d-head"><h2>' + esc(title) + '</h2><button class="ib" data-close aria-label="閉じる">' + ic("x") + '</button></div><div class="d-body">' + body + '</div>' + (foot ? '<div class="d-foot">' + foot + '</div>' : '') + '</div></div>';
  if(!isPhone() || o.focus){ const f = $("[autofocus]", modal) || $(".d-body input:not([type=file]),.d-body select", modal); if(f) setTimeout(()=> f.focus(), 30); }
}
function closeModal(){ if(!modal.firstChild) return; modal.textContent = ""; if(backTo && backTo.isConnected) backTo.focus({ preventScroll:true }); backTo = null; }
modal.addEventListener("pointerdown", e=>{ if(e.target.classList.contains("scrim")) modal._out = true; else modal._out = false; });
modal.addEventListener("click", e=>{ if(e.target.closest("[data-close]") || (modal._out && e.target.classList.contains("scrim"))) closeModal(); });
modal.addEventListener("keydown", e=>{
  if(e.key === "Enter" && !e.isComposing && e.target.tagName === "INPUT"){ const b = $(".d-foot .primary", modal); if(b){ e.preventDefault(); b.click(); } }
  if(e.key === "Tab"){ const f = $$("button,input,select,textarea", modal).filter(x=> x.offsetParent && !x.disabled), a = f[0], z = f[f.length-1]; if(e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); } else if(!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); } }
});
function ask(title, html, ok, danger, fn){ openModal(title, '<p class="lead">' + html + '</p>', '<button class="btn" data-close>やめる</button><button class="btn ' + (danger ? "danger solid" : "primary") + '" id="ask-ok">' + ok + '</button>'); el("ask-ok").onclick = ()=>{ closeModal(); fn(); }; }
let toastT = 0;
function toast(m, ms){ const t = el("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(()=> t.classList.remove("show"), ms || 2600); }

/* ---------- 人物を追加 ---------- */
const REL = { parent:"親", spouse:"配偶者", child:"子", sibling:"きょうだい" };
function addDialog(type, base){
  const b = base && byId(base); if(!b) type = "";
  const ps = b ? KZ.parentsOf(base, IX).map(byId) : [], us = b ? (IX.asPartner.get(base)||[]) : [];
  const g = type === "spouse" ? (b.gender === "male" ? "female" : b.gender === "female" ? "male" : "") : type === "parent" ? (ps[0] ? (ps[0].gender === "male" ? "female" : "male") : "male") : "";
  const father = b && (b.gender === "male" ? b : KZ.spousesOf(base, IX).map(byId).find(x=> x.gender === "male"));
  const sn = type === "child" ? (father || b).surname : type === "spouse" ? b.surname : type === "sibling" || type === "parent" ? (b.maiden || b.surname) : "";
  let x = "", lone = null;
  if(type === "spouse"){
    lone = us.find(u=> u.partners.includes(null) && u.children.length);
    x = '<div class="field"><label>関係</label><div class="seg" id="n-st"><button type="button" data-v="married" aria-pressed="true">結婚</button><button type="button" data-v="partner" aria-pressed="false">事実婚</button><button type="button" data-v="divorced" aria-pressed="false">離婚</button></div></div><div class="field"><label>結婚した日（任意）</label>' + dateField("n-wed", "") + '</div>'
      + (lone ? sw("n-fill", lone.children.map(c=> KZ.shortName(byId(c))).join("・") + " の親としても登録", true) : "");
  }
  if(type === "child" && us.length > 1) x = '<div class="field"><label for="n-un">もうひとりの親</label><select class="inp" id="n-un">' + us.map(u=> '<option value="' + u.id + '">' + esc(nameOf(u.partners.find(q=> q && q !== base)) || "未登録") + '</option>').join("") + '</select></div>';
  const others = b ? S.people.filter(p=> !cannot(base, type, p.id)) : [];
  openModal(type ? REL[type] + "を追加" : S.people.length ? "人物を追加" : "自分を登録",
    (b ? '<p class="lead">' + face(b, "xs") + '<b>' + esc(KZ.fullName(b)) + '</b> の' + REL[type] + '</p>' : '')
    + '<div class="two"><div class="field"><label for="n-sn">姓</label><input class="inp" id="n-sn" value="' + esc(sn) + '" autocomplete="off"></div><div class="field"><label for="n-gn">名</label><input class="inp" id="n-gn" autocomplete="off" autofocus></div></div>'
    + '<div class="field"><label>性別</label>' + genderSeg("n-g", g) + '</div><div class="field"><label>生年月日（分かる範囲で）</label>' + dateField("n-b", "") + '</div>' + x
    + '<details class="more"><summary>ふりがな・旧姓・没年月日</summary><div class="field"><label for="n-kn">ふりがな</label><input class="inp" id="n-kn" autocomplete="off"></div><div class="field"><label for="n-mn">旧姓</label><input class="inp" id="n-mn" autocomplete="off"></div>' + sw("n-dd", "故人", false) + '<div class="field"><label>没年月日</label>' + dateField("n-d", "") + '</div></details>'
    + (others.length ? '<button class="linklike" data-act="relink-type">登録済みの人から選ぶ</button>' : ''),
    (type === "child" || type === "sibling" ? '<button class="btn" id="n-more">続けてもう1人</button>' : '<button class="btn" data-close>やめる</button>') + '<button class="btn primary" id="n-ok">追加する</button>', { focus:true });
  bindSeg(el("n-g")); bindDate("n-b"); bindDate("n-d", r=>{ if(r.v) el("n-dd").checked = true; }); if(el("n-st")){ bindSeg(el("n-st")); bindDate("n-wed"); }
  const lk = $(".linklike", modal); if(lk) lk.onclick = ()=> linkDialog(base, type);
  const go = more =>{
    const v = i => el(i).value.trim(), bd = readDate("n-b"), dd = readDate("n-d"), wd = el("n-wed") ? readDate("n-wed") : { v:"" };
    if(!v("n-sn") && !v("n-gn")){ el("n-gn").focus(); toast("名前を入れてください"); return; }
    if(bd.bad || dd.bad || wd.bad){ toast(bd.bad || dd.bad || wd.bad); return; }
    if(bd.v && dd.v && KZ.sortKey(dd.v) < KZ.sortKey(bd.v)){ toast("没年月日が生年月日より前になっています"); return; }
    const p = cleanPerson({ id:uid("p"), surname:v("n-sn"), given:v("n-gn"), kana:v("n-kn"), maiden:v("n-mn"), gender:segVal(el("n-g")) || "other", birth:bd.v, death:dd.v, deceased:el("n-dd").checked });
    if(S.sample && !b){ S.people = []; S.unions = []; S.pos = {}; }
    S.people.push(p);
    if(b){ const f = el("n-fill"); relate(base, type, p.id, { union:el("n-un") && el("n-un").value, fill:lone && f && f.checked ? lone.id : "", status:el("n-st") && segVal(el("n-st")), date:wd.v }); }
    if(!VIS.has(p.id)) S.flt = FLT0();
    closeModal(); commit({ panel:false });
    if(more){ select(base, { center:false }); centerOn(p.id); toast(KZ.fullName(p) + " を追加しました"); addDialog(type, base); }
    else{ select(p.id); toast(KZ.fullName(p) + " を追加しました"); }
  };
  el("n-ok").onclick = ()=> go(false); if(el("n-more")) el("n-more").onclick = ()=> go(true);
}
/* ---------- 登録済みの人どうしを結ぶ／ほどく ---------- */
function linkDialog(base, type){
  type = type || "spouse"; const b = byId(base), pu = IX.childUnion.get(base), cur = [];
  (IX.asPartner.get(base)||[]).forEach(u=>{ const o = u.partners.find(q=> q && q !== base); if(o) cur.push(["配偶者", o, u.id, "sp"]); u.children.forEach(c=> cur.push(["子", c, u.id, "ch"])); });
  if(pu) pu.partners.forEach(q=>{ if(q) cur.push(["親", q, pu.id, "pa"]); });
  openModal("登録済みの人と結ぶ", '<p class="lead">' + face(b, "xs") + '<b>' + esc(KZ.fullName(b)) + '</b> の</p><div class="seg" id="l-t">' + Object.keys(REL).map(k=> '<button type="button" data-v="' + k + '" aria-pressed="' + (k === type) + '">' + REL[k] + '</button>').join("") + '</div><input class="inp" id="l-q" type="search" placeholder="名前でさがす" autocomplete="off"><div class="picks" id="l-l"></div>'
    + (cur.length ? '<details class="more"><summary>いまのつながりをほどく</summary><div class="kin">' + cur.map((c, i)=> '<button data-cut="' + i + '"><b>' + c[0] + '</b><span>' + esc(nameOf(c[1])) + '</span><i>ほどく</i></button>').join("") + '</div></details>' : ''));
  const draw = ()=>{
    const t = segVal(el("l-t")), l = S.people.filter(p=> p.id !== base && KZ.matches(p, el("l-q").value)).sort(KZ.byBirth);
    el("l-l").innerHTML = l.map(p=>{ const no = cannot(base, t, p.id); return '<button data-id="' + p.id + '"' + (no ? " disabled" : "") + '>' + face(p, "xs") + '<span><b>' + esc(KZ.fullName(p)) + '</b><small>' + (no || esc(D8(p.birth))) + '</small></span></button>'; }).join("") || '<p class="note">当てはまる人がいません</p>';
  };
  bindSeg(el("l-t"), draw); el("l-q").addEventListener("input", draw); draw();
  el("l-l").onclick = e=>{ const n = e.target.closest("button"); if(!n) return; const t = segVal(el("l-t")); relate(base, t, n.dataset.id); closeModal(); commit(); select(base); toast(nameOf(n.dataset.id) + " を" + REL[t] + "として結びました"); };
  const k = $(".more .kin", modal); if(k) k.onclick = e=>{ const n = e.target.closest("button"); if(!n) return; const c = cur[+n.dataset.cut], u = S.unions.find(q=> q.id === c[2]);
    if(c[3] === "ch") u.children = u.children.filter(q=> q !== c[1]); else if(c[3] === "sp") u.partners = u.partners.map(q=> q === c[1] ? null : q);
    else{ u.children = u.children.filter(q=> q !== base); const rest = u.partners.find(q=> q && q !== c[1]); if(rest) mkUnion(rest, null).children.push(base); }
    closeModal(); commit(); select(base); toast("つながりをほどきました"); };
}
function unionDialog(id){
  const u = S.unions.find(x=> x.id === id); if(!u) return;
  openModal("ふたりの関係", '<p class="lead"><b>' + u.partners.filter(Boolean).map(q=> esc(nameOf(q))).join("</b> と <b>") + '</b></p><div class="field"><label>関係</label><div class="seg" id="u-s">' + [["married","結婚"],["partner","事実婚"],["divorced","離婚"]].map(x=> '<button type="button" data-v="' + x[0] + '" aria-pressed="' + (u.status === x[0]) + '">' + x[1] + '</button>').join("") + '</div></div><div class="field"><label>結婚した日</label>' + dateField("u-d", u.date) + '<p class="note">入れておくと、「記録」に結婚記念日や金婚式が出ます。</p></div>', '<button class="btn" data-close>やめる</button><button class="btn primary" id="u-ok">保存する</button>');
  bindSeg(el("u-s")); bindDate("u-d");
  el("u-ok").onclick = ()=>{ const r = readDate("u-d"); if(r.bad){ toast(r.bad); return; } u.status = segVal(el("u-s")); u.date = r.v; closeModal(); commit({ layout:false }); };
}

/* ---------- 人物をさがす ---------- */
function findDialog(){
  openModal("人物をさがす", '<input class="inp big" id="s-q" type="search" placeholder="名前・ふりがな・旧姓・メモ" autocomplete="off" autofocus><div class="picks" id="s-l"></div>', "", { cls:"up", focus:true });
  let hit = [], at = 0;
  const draw = ()=>{
    hit = S.people.filter(p=> KZ.matches(p, el("s-q").value)).sort(KZ.byBirth); at = clamp(at, 0, Math.max(0, hit.length - 1));
    el("s-l").innerHTML = hit.map((p, i)=>{ const r = KIN.get(p.id); return '<button data-id="' + p.id + '"' + (i === at ? ' class="at"' : '') + '>' + face(p, "xs") + '<span><b>' + esc(KZ.fullName(p)) + (p.maiden ? '<em>旧姓 ' + esc(p.maiden) + '</em>' : '') + '</b><small>' + esc([D8(p.birth), KZ.ageText(p)].filter(Boolean).join("・")) + '</small></span>' + (r ? '<i>' + esc(r.label) + '</i>' : '') + '</button>'; }).join("") || '<p class="note">当てはまる人がいません</p>';
    const a = $(".at", modal); if(a) a.scrollIntoView({ block:"nearest" });
  };
  const go = id =>{ closeModal(); jump(id); };
  el("s-q").addEventListener("input", ()=>{ at = 0; draw(); });
  el("s-q").addEventListener("keydown", e=>{ if(e.isComposing) return; if(e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); at = clamp(at + (e.key === "ArrowDown" ? 1 : -1), 0, hit.length - 1); draw(); } else if(e.key === "Enter" && hit[at]){ e.preventDefault(); go(hit[at].id); } });
  el("s-l").onclick = e=>{ const b = e.target.closest("button"); if(b) go(b.dataset.id); }; draw();
}
/* どの画面からでも、家系図のその人へ飛ぶ */
function jump(id, o){
  if(TL.on) tlStop(); if(PAIR.on) pairStop(); if(S.mode !== "tree") setMode("tree");
  if(!VIS.has(id)){ S.flt = FLT0(); recompute(); arrange(); toast("絞り込みを解除して表示しました"); }
  select(id, o);
}

/* ============================================================
   9. ふたりの続柄
   ============================================================ */
const PAIR = { on:false, a:null, b:null, path:new Set(), edges:new Set() };
function pairStart(a){ if(TL.on) tlStop(); if(S.mode !== "tree") setMode("tree"); PAIR.on = true; PAIR.a = a || null; PAIR.b = null; S.sel = null; if(P.open) closePanel(true); pairCalc(); recompute(); drawTree(); pairDraw(); }
function pairStop(){ PAIR.on = false; PAIR.path = new Set(); PAIR.edges = new Set(); el("pairbar").hidden = true; recompute(); drawTree(); }
function pairPick(id){ if(!PAIR.a || PAIR.a === id && !PAIR.b) PAIR.a = PAIR.a === id ? null : id; else if(PAIR.b && id !== PAIR.a && id !== PAIR.b || !PAIR.b) PAIR.b = id; else if(id === PAIR.b) PAIR.b = null; else{ PAIR.a = PAIR.b; PAIR.b = null; } pairCalc(); drawTree(); pairDraw(); if(PAIR.path.size > 1) pairFit(); }
function pairCalc(){
  PAIR.path = new Set(); PAIR.edges = new Set(); PAIR.chain = PAIR.a && PAIR.b ? KZ.chain(PAIR.a, PAIR.b, IX) : null; if(!PAIR.chain) return;
  PAIR.chain.forEach((c, i)=>{ PAIR.path.add(c.id); if(!i) return; const q = PAIR.chain[i-1].id;
    S.unions.forEach(u=>{ const pq = u.partners.includes(q), pc = u.partners.includes(c.id); if(pq && pc) PAIR.edges.add(u.id); if(pq && u.children.includes(c.id)) PAIR.edges.add(u.id + ">" + c.id); if(pc && u.children.includes(q)) PAIR.edges.add(u.id + ">" + q); }); });
}
function pairFit(){ let a = 1e9, b = 1e9, c = -1e9, d = -1e9; PAIR.path.forEach(id=>{ const q = S.pos[id]; if(q && VIS.has(id)){ a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x + DIM.W); d = Math.max(d, q.y + DIM.H); } }); if(a > c) return;
  const r = room(), t = el("pairbar").offsetHeight + 16, h = Math.max(120, r.h - t + 62), k = clamp(Math.min(r.w/(c - a), h/(d - b)), .1, .95); setView({ k:k, x:r.x + r.w/2 - (a + c)/2*k, y:t + h/2 - (b + d)/2*k }, true); }
function pairDraw(){
  const n = el("pairbar"), slot = (id, t)=> '<button class="slot" data-slot="' + t + '">' + (id ? face(byId(id), "xs") + '<b>' + esc(KZ.fullName(byId(id))) + '</b>' : '<b class="none">' + (t === "a" ? "1人目" : "2人目") + 'を選ぶ</b>') + '</button>';
  let h = '<div class="slots">' + slot(PAIR.a, "a") + '<button class="ib" data-slot="swap" aria-label="入れ替える">' + ic("swap") + '</button>' + slot(PAIR.b, "b") + '<button class="ib" data-slot="end" aria-label="続柄を終える">' + ic("x") + '</button></div>';
  if(PAIR.a && PAIR.b){
    const r = KZ.kinship(PAIR.a, IX).get(PAIR.b), q = KZ.kinship(PAIR.b, IX).get(PAIR.a), A1 = esc(KZ.shortName(byId(PAIR.a))), B1 = esc(KZ.shortName(byId(PAIR.b)));
    if(r) h += '<p class="ans"><span>' + A1 + 'から見た' + B1 + '</span><strong>' + esc(r.label) + '</strong><i>' + (KZ.degText(r) || "親等なし") + '</i></p>' + (q ? '<p class="sub">' + B1 + 'から見た' + A1 + 'は <b>' + esc(q.label) + '</b>' + (KZ.legalKin(r) ? "" : "。法律上の親族には入りません") + '</p>' : '');
    else h += '<p class="ans"><strong>' + (PAIR.chain ? "親族ではありません" : "つながりがありません") + '</strong></p>';
    if(PAIR.chain && PAIR.chain.length > 2) h += '<p class="route">' + PAIR.chain.map((c, i)=> (i ? '<i>' + c.rel + '</i>' : '') + '<b>' + esc(KZ.shortName(byId(c.id))) + '</b>').join("") + '</p>';
  }else h += '<p class="sub">家系図のカードを' + (PAIR.a ? "もう1人" : "2人") + 'タップしてください</p>';
  n.innerHTML = h; n.hidden = false;
}
el("pairbar").addEventListener("click", e=>{ const b = e.target.closest("[data-slot]"); if(!b) return; const s = b.dataset.slot;
  if(s === "end"){ pairStop(); return; } if(s === "swap"){ const t = PAIR.a; PAIR.a = PAIR.b; PAIR.b = t; } else{ if(s === "a"){ PAIR.a = PAIR.b; PAIR.b = null; } else PAIR.b = null; }
  pairCalc(); drawTree(); pairDraw(); });

/* ============================================================
   10. 時系列：生まれた順に人が現れ、線が伸びていく
   ============================================================ */
const TL = { on:false, live:false, play:false, year:0, min:0, max:0, speed:"normal", t:0, at:new Map(), wed:new Map(), seen:new Set() };
const TL_MS = { slow:1500, normal:750, fast:300 };
function tlStart(){
  if(!VIS.size) return; if(PAIR.on) pairStop(); if(P.open) closePanel(true); S.sel = null; recompute(); arrange();
  const at = new Map(); VIS.forEach(id=>{ const b = KZ.parseDate(byId(id).birth); if(b) at.set(id, b.y); });
  for(let i = 0; i < 6; i++) VIS.forEach(id=>{                                  /* 生年が不明なら、配偶者・子・親から見当をつける */
    if(at.has(id)) return; const f = (l, d)=>{ const a = l.filter(x=> at.has(x)).map(x=> at.get(x)); return a.length ? Math.min.apply(null, a) + d : null; };
    const y = f(KZ.spousesOf(id, IX), 0) || f(KZ.childrenOf(id, IX), -27) || f(KZ.siblingsOf(id, IX), 1) || f(KZ.parentsOf(id, IX), 27); if(y) at.set(id, y); });
  const v = Array.from(at.values()); if(!v.length){ toast("生年月日が登録されていないため、再生できません"); return; }
  TL.min = Math.min.apply(null, v); VIS.forEach(id=>{ if(!at.has(id)) at.set(id, TL.min); });
  TL.max = Math.max(KZ.today().y, Math.max.apply(null, v)); TL.at = at; TL.on = true;
  TL.wed = new Map(S.unions.map(u=>{ const d = KZ.parseDate(u.date), ps = u.partners.filter(p=> at.has(p)).map(p=> at.get(p)), ks = u.children.filter(c=> at.has(c)).map(c=> at.get(c)), first = ks.length ? Math.min.apply(null, ks) : Infinity;
    return [u.id, ps.length < 2 ? 0 : Math.min(d ? d.y : ks.length ? first - 1 : Math.max.apply(null, ps) + 25, first)]; })); TL.year = TL.min; TL.seen = new Set(); wireSeen = new Set(); el("tlbar").hidden = false;
  TL.live = true; drawTree(); TL.live = false; fit(); tlUI(); tlPlay();
}
function tlStop(){ TL.on = TL.play = false; clearTimeout(TL.t); el("tlbar").hidden = true; drawTree(); fit(); }
function tlSet(y, live){ TL.year = clamp(y, TL.min, TL.max); TL.live = live; drawNodes(); drawWires(); TL.live = false; tlUI(); }
function tlEvents(y){ return KZ.chronicle(S).filter(e=> e.y === y && e.ids.every(i=> VIS.has(i))); }
function tlUI(){
  const e = KZ.eraOf(TL.year); el("tl-year").textContent = TL.year; el("tl-era").textContent = e ? e.name + (e.n === 1 ? "元" : e.n) + "年" : "";
  const ev = tlEvents(TL.year), alive = Array.from(VIS).filter(i=> shown(i) && !(KZ.parseDate(byId(i).death) && KZ.parseDate(byId(i).death).y <= TL.year) && (byId(i).death || !byId(i).deceased)).length;
  el("tl-note").textContent = ev.length ? ev.map(x=> x.ids.map(i=> KZ.shortName(byId(i))).join("・") + ({ birth:" 誕生", death:" 逝去", wedding:" 結婚" })[x.type]).join("　") : alive + "名";
  el("tl-note").classList.toggle("ev", !!ev.length);
  const r = el("tl-range"); r.min = TL.min; r.max = TL.max; r.value = TL.year; el("tl-play").innerHTML = ic(TL.play ? "pause" : "play"); el("tl-play").setAttribute("aria-label", TL.play ? "止める" : "再生する");
  $$("#tl-speed button").forEach(b=> b.setAttribute("aria-pressed", b.dataset.v === TL.speed));
}
/* 人数が多く全体では読めないとき、再生中はその年の人物を画面に入れる。近くにいるなら動かさない */
function tlFollow(){
  const b = bounds(), r = room(); if(!b || Math.min(r.w/b.w, r.h/b.h) >= .3) return;
  if(TL.year >= TL.max){ fit(); return; }
  const c = tlEvents(TL.year).flatMap(e=> e.ids).map(i=> S.pos[i]).filter(Boolean); if(!c.length) return;
  const k = clamp(S.view.k, .5, 1), x = c.reduce((a, q)=> a + q.x + DIM.W/2, 0)/c.length, y = c.reduce((a, q)=> a + q.y + DIM.H/2, 0)/c.length, sx = S.view.x + x*S.view.k, sy = S.view.y + y*S.view.k, hw = DIM.W*k*.6, hh = DIM.H*k*.6;
  if(S.view.k === k && sx > r.x + hw && sx < r.x + r.w - hw && sy > r.y + hh && sy < r.y + r.h - hh) return;
  setView({ k:k, x:r.x + r.w/2 - x*k, y:r.y + r.h/2 - y*k }, true);
}
function tlNext(){ clearTimeout(TL.t); if(!TL.play) return; const busy = tlEvents(TL.year).length; TL.t = setTimeout(()=>{ if(TL.year >= TL.max){ TL.play = false; tlUI(); return; } tlSet(TL.year + 1, true); tlFollow(); tlNext(); }, TL_MS[TL.speed]*(busy ? 1 : .13)); }
function tlPlay(){ if(TL.year >= TL.max) tlSet(TL.min, false); TL.play = true; tlUI(); tlFollow(); tlNext(); }
el("tl-play").onclick = ()=>{ if(TL.play){ TL.play = false; clearTimeout(TL.t); tlUI(); } else tlPlay(); };
el("tl-close").onclick = tlStop;
el("tl-range").oninput = function(){ TL.play = false; clearTimeout(TL.t); tlSet(+this.value, false); };
el("tl-speed").onclick = e=>{ const b = e.target.closest("button"); if(!b) return; TL.speed = b.dataset.v; tlUI(); tlNext(); };

/* ============================================================
   11. 書き出し・バックアップ
   ============================================================ */
const stamp = ()=> KZ.isoDate(KZ.today());
function buildSVG(){
  const b = bounds(); if(!b) return null; const pad = 48, ox = pad - b.x, oy = pad - b.y, w = Math.round(b.w + pad*2), h = Math.round(b.h + pad*2), f = n => n.toFixed(1);
  const C = { ink:"#111", sub:"#555", line:"#222", male:["#2A6BE0","#EAF1FF","#A9C6F7"], female:["#D93A74","#FFEBF2","#F3AFC8"], other:["#6E6E6E","#F1F1F1","#C6C6C6"] };
  let s = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><rect width="100%" height="100%" fill="#fff"/><g fill="none" stroke="' + C.line + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" transform="translate(' + ox + ' ' + oy + ')">', defs = "";
  const wr = KZ.wires(S.unions, id=> VIS.has(id), geo, { D:DIM });
  wr.base.forEach(p=>{ s += p.dot ? '<circle cx="' + f(p.dot[0]) + '" cy="' + f(p.dot[1]) + '" r="4" fill="#fff"/>' : '<polyline points="' + p.pts.map(q=> f(q[0]) + "," + f(q[1])).join(" ") + '"' + (p.dash ? ' stroke-dasharray="6 6"' : '') + '/>'; });
  s += '</g><g font-family="Zen Kaku Gothic New,Hiragino Sans,Yu Gothic,Meiryo,sans-serif">';
  const mincho = ' font-family="Shippori Mincho,Hiragino Mincho ProN,Yu Mincho,serif" font-weight="700"';
  S.people.forEach((p, n)=>{
    if(!VIS.has(p.id)) return; const q = S.pos[p.id], c = S.set.tint ? C[p.gender] : ["#333","#fff","#999"], m = cardModel(p, S.set.fontScale), x0 = 11, dead = KZ.isDead(p);
    s += '<g transform="translate(' + (q.x + ox) + ' ' + (q.y + oy) + ')"><rect width="' + DIM.W + '" height="' + DIM.H + '" rx="14" fill="' + c[1] + '" stroke="' + c[2] + '" stroke-width="1.5"' + (dead ? ' stroke-dasharray="5 4"' : '') + '/>';
    let y = 10;
    if(m.av){
      const shape = p.gender === "female" ? '<circle cx="' + (x0 + 23) + '" cy="35" r="23"/>' : p.gender === "male" ? '<rect x="' + x0 + '" y="12" width="46" height="46" rx="11"/>' : '<path d="M' + (x0 + 23) + ' 10 ' + (x0 + 48) + ' 35 ' + (x0 + 23) + ' 60 ' + (x0 - 2) + ' 35z"/>';
      if(p.photo && PHOTOS[p.photo]){ defs += '<clipPath id="k' + n + '">' + shape + '</clipPath>'; s += '<image clip-path="url(#k' + n + ')" x="' + x0 + '" y="12" width="46" height="46" xlink:href="' + PHOTOS[p.photo] + '"/>'; }
      else s += '<g fill="' + (dead ? "#fff" : c[0]) + '" stroke="' + c[0] + '" stroke-width="' + (dead ? 1.5 : 0) + '">' + shape + '</g><text x="' + (x0 + 23) + '" y="43.500" text-anchor="middle" font-size="24" fill="' + (dead ? c[0] : "#fff") + '"' + mincho + '>' + esc(Array.from(KZ.shortName(p))[0]) + '</text>';
      if(m.age) s += '<text x="' + (DIM.W - 12) + '" y="42" text-anchor="end" font-size="' + (dead ? 17 : 23) + '" font-weight="700" fill="' + C.ink + '">' + esc(m.age) + '</text>';
      y = 64;
    }else{ y = (DIM.H - m.rows.reduce((t, r)=> t + r.s*r.lh*(r.wrap||1), 0))/2; }
    m.rows.forEach(r=>{
      let ls = [r.t]; if(r.wrap){ const a = Array.from(r.t), k = Math.ceil(a.length/2); ls = [a.slice(0, k).join(""), a.slice(k).join("")]; }
      ls.forEach(t=>{ y += r.s*r.lh; s += '<text x="' + x0 + '" y="' + f(y - r.s*(r.lh - .78)/1.6 - r.s*.04) + '" font-size="' + f(r.s) + '" fill="' + (r.c === "gn" || r.c === "ag" ? C.ink : C.sub) + '"' + (r.c === "gn" || r.c === "sn" ? mincho : r.c === "ag" ? ' font-weight="700"' : '') + '>' + esc(t) + (r.sub ? '<tspan dx="6" font-size="' + f(r.s*.8) + '" fill="' + C.sub + '">' + esc(r.sub) + '</tspan>' : '') + '</text>'; });
    });
    s += '</g>';
  });
  return { svg:s.replace('<rect width="100%"', '<defs>' + defs + '</defs><rect width="100%"') + '</g></svg>', w:w, h:h };
}
function toPNG(cb){
  const o = buildSVG(); if(!o){ toast("書き出す人物がいません"); return; }
  const k = Math.min(3, Math.sqrt(24e6/(o.w*o.h)), 8000/Math.max(o.w, o.h)), im = new Image();
  im.onload = ()=>{ const c = document.createElement("canvas"); c.width = Math.round(o.w*k); c.height = Math.round(o.h*k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); c.toBlob(b=> b ? cb(b) : toast("画像を作れませんでした")); };
  im.onerror = ()=> toast("画像を作れませんでした"); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(o.svg);
}
/* スマホは共有シート（写真やファイルに保存・LINE で送るなど）、PC はダウンロード */
async function deliver(name, blob){
  const f = new File([blob], name, { type:blob.type });
  if(isPhone() && navigator.canShare && navigator.canShare({ files:[f] })){ try{ await navigator.share({ files:[f], title:name }); return true; }catch(e){ if(e.name === "AbortError") return false; } }
  const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=> URL.revokeObjectURL(u), 9000); toast(name + " を保存しました"); return true;
}
function backupObj(photos){
  const used = {}; if(photos) S.people.forEach(p=>{ if(p.photo && PHOTOS[p.photo]) used[p.photo] = PHOTOS[p.photo]; });
  return { format:"kakeizu-drafter", version:2, exportedAt:new Date().toISOString(), lv:LAYOUT_V, people:S.people, unions:S.unions, pos:S.pos, set:S.set, ages:A.groups, photos:used };
}
async function backup(){ if(await deliver("家系図バックアップ-" + stamp() + ".json", new Blob([JSON.stringify(backupObj(true))], { type:"application/json" }))){ META.backup = Date.now(); META.edits = 1; put(LS_META, JSON.stringify(META)); } }
function readBackup(text){
  text = String(text||"").trim(); let d = null;
  try{ d = JSON.parse(text); }catch(e){ try{ const b = atob(text.replace(/\s+/g, "")); d = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c=> c.charCodeAt(0)))); }catch(x){} }
  if(!d || typeof d !== "object"){ toast("読み込めませんでした。家系図のバックアップか確かめてください", 4000); return; }
  const arr = Array.isArray(d) ? d : null;
  if(arr && arr[0] && Array.isArray(arr[0].people)){                                       /* 年齢管理だけのデータ */
    const g = cleanGroups(arr).map(x=> Object.assign(x, { id:uid("g") }));
    ask("リストを読み込む", g.length + "件のリスト（" + g.reduce((n, x)=> n + x.people.length, 0) + "名）を年齢管理に追加します。", "追加する", false, ()=>{ A.groups = A.groups.concat(g); saveAges(); refresh(); toast("追加しました"); }); return;
  }
  const t = arr ? { people:arr } : d; if(!Array.isArray(t.people) || !t.people.length){ toast("人物のデータが見つかりませんでした", 4000); return; }
  const c = cleanTree(t), ph = cleanPhotos(t.photos), np = Object.keys(ph).length, ng = Array.isArray(t.ages) ? t.ages.length : 0;
  ask("読み込む", '<b>' + c.people.length + '名</b>の家系図' + (np ? "・写真" + np + "枚" : "") + (ng ? "・年齢管理のリスト" + ng + "件" : "") + 'を読み込み、いまの家系図と置き換えます。<br>あとから「元に戻す」で取り消せます。', "置き換える", false, ()=>{
    S.people = c.people; S.unions = c.unions; S.sel = null; S.flt = FLT0(); S.pos = t.lv === LAYOUT_V ? cleanPos(t.pos, new Set(c.people.map(p=> p.id))) : {}; S.sample = false;
    if(t.lv === LAYOUT_V && t.set) cleanSet(t.set);
    if(np){ Object.assign(PHOTOS, ph); savePhotos(); } if(ng) A.groups = cleanGroups(t.ages);
    recompute(); if(S.people.some(p=> !S.pos[p.id])) arrange(); if(S.mode !== "tree") setMode("tree"); refresh(); save(); saveAges(); fit(); toast(c.people.length + "名を読み込みました");
  });
}
function printTree(){ const o = buildSVG(); if(!o) return; el("print").innerHTML = o.svg.replace(/width="\d+" height="\d+"/, ""); let st = el("print-page"); if(!st){ st = document.createElement("style"); st.id = "print-page"; document.head.appendChild(st); } st.textContent = "@page{size:A4 " + (o.w > o.h ? "landscape" : "portrait") + ";margin:8mm}"; setTimeout(()=> window.print(), 60); }

function menuDialog(){
  const it = (a, i, t, s)=> '<button data-act="' + a + '">' + ic(i) + '<span><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span></button>';
  const days = META.backup ? Math.floor((Date.now() - META.backup)/864e5) : -1;
  openModal("メニュー", '<div class="menu"><h3>データを守る</h3><p class="note">家系図はこの端末のブラウザの中だけにあります。機種変更や履歴の消去にそなえて、ときどきファイルに残してください。' + (S.sample ? "" : '<br><b>' + (days < 0 ? "まだバックアップがありません" : days === 0 ? "今日バックアップしました" : days + "日前にバックアップしました") + '</b>') + '</p>'
    + it("backup","save","バックアップを保存","家系図・写真・年齢管理をまとめて1つのファイルに") + it("restore","load","バックアップから読み込む","別の端末から移すときもこちら") + it("codes","link","文字で受け渡す","コピーと貼り付けで移す（写真は含みません）")
    + '<h3>見せる・配る</h3>' + it("png","image","画像で保存","いま表示している範囲の全員") + it("print","print","印刷する","A4 1枚に収めます") + it("svg","image","SVG で保存","拡大しても荒れない図面用")
    + '<h3>アプリ</h3>' + it("dark","moon", isDark() ? "白い画面にする" : "黒い画面にする") + it("help","help","使い方") + it("start","plus","新しくつくり直す","いまの家系図を消して最初から") + it("sample","tree","見本を表示する") + '</div><input type="file" id="m-file" accept=".json,.txt,application/json" hidden>');
}
function codesDialog(){
  openModal("文字で受け渡す", '<div class="field"><label for="c-out">いまのデータ</label><textarea class="inp code" id="c-out" rows="4" readonly></textarea></div><button class="btn wide" id="c-copy">コピーする</button><hr><div class="field"><label for="c-in">読み込むデータ</label><textarea class="inp code" id="c-in" rows="4" placeholder="ここに貼り付け"></textarea></div>', '<button class="btn" data-close>閉じる</button><button class="btn primary" id="c-go">読み込む</button>');
  el("c-out").value = JSON.stringify(backupObj(false));
  el("c-copy").onclick = async ()=>{ try{ await navigator.clipboard.writeText(el("c-out").value); toast("コピーしました"); }catch(e){ el("c-out").select(); toast("選択しました。長押しなどでコピーしてください"); } };
  el("c-go").onclick = ()=> readBackup(el("c-in").value);
}
function helpDialog(){
  const r = a => '<dl class="help">' + a.map(x=> '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>').join("") + '</dl>', k = s => '<kbd>' + s + '</kbd>';
  openModal("使い方", '<h3>家系図</h3>' + r([["人物をタップ","選ぶ。続柄と親等が出て、直系の線が太くなります"],["もう一度タップ","詳細を開く"],["カードの下のボタン","親・配偶者・子・きょうだいを追加"],["選んでからドラッグ","カードを動かす"],["何もない所をタップ","選択をやめる"],["2本指・ホイール","拡大と縮小。％を押すと全体表示"]])
    + '<h3>道具</h3>' + r([["整列","並べ直して全体を表示"],["時系列","生まれた順に家族が増える様子を再生"],["続柄","2人を選ぶと、関係と道のりが分かります"]])
    + (isPhone() ? '' : '<h3>キーボード</h3>' + r([[k("/"),"人物をさがす"],[k("↑")+k("↓")+k("←")+k("→"),"親・子・となりへ"],[k("Enter"),"詳細"],[k("N"),"追加"],[k("F"),"整列"],[k("0"),"全体を表示"],[k("Ctrl")+k("Z"),"元に戻す"],[k("1")+k("2")+k("3"),"画面の切り替え"]])));
}
function startNew(){
  const go = ()=>{ S.people = []; S.unions = []; S.pos = {}; S.sel = null; S.flt = FLT0(); S.sample = false; closePanel(true); if(S.mode !== "tree") setMode("tree"); recompute(); refresh(); save(); addDialog("", null); };
  if(S.sample || !S.people.length) go(); else ask("新しくつくり直す", "いまの家系図（" + S.people.length + "名）を消して、最初からつくります。<br>あとから「元に戻す」で取り消せます。", "消してつくり直す", true, go);
}

/* ============================================================
   12. 操作の受け口
   ============================================================ */
const ACT = {
  add:()=> addDialog("", null), arrange:()=>{ const f = Object.assign({}, S.pos); arrange(); drawTree(f); fit(); save(); toast("整列しました"); }, time:tlStart,
  pair:()=> PAIR.on ? pairStop() : pairStart(S.sel), filter:()=> P.open && P.kind === "filter" ? closePanel() : openPanel("filter"), view:()=> P.open && P.kind === "view" ? closePanel() : openPanel("view"),
  detail:()=> openPanel("person"), desel:()=> select(null), "flt-clear":clearFilter, start:()=>{ closeModal(); startNew(); }, "p-close":()=> closePanel(), "p-edit":()=>{ P.edit = true; pBody.scrollTop = 0; drawPanel(); }, "p-done":()=>{ P.edit = false; pBody.scrollTop = 0; refresh(); }, see:()=> jump(S.sel),
  "pair-from":()=> pairStart(S.sel), relink:()=> linkDialog(S.sel), del:()=>{ const p = byId(S.sel); ask("人物を削除", '<b>' + esc(KZ.fullName(p)) + '</b> を家系図から削除します。<br>あとから「元に戻す」で取り消せます。', "削除する", true, ()=>{ const n = KZ.fullName(p); removePerson(p.id); toast(n + " を削除しました"); }); },
  "photo-del":()=>{ delete byId(S.sel).photo; commit({ layout:false }); },
  backup:()=>{ closeModal(); backup(); }, restore:()=> el("m-file").click(), codes:codesDialog, png:()=>{ closeModal(); toPNG(b=> deliver("家系図-" + stamp() + ".png", b)); }, svg:()=>{ closeModal(); const o = buildSVG(); if(o) deliver("家系図-" + stamp() + ".svg", new Blob([o.svg], { type:"image/svg+xml" })); }, print:()=>{ closeModal(); printTree(); },
  dark:()=>{ setTheme(!isDark()); closeModal(); }, help:helpDialog,
  sample:()=> ask("見本を表示する", "いまの家系図を見本に置き換えます。<br>あとから「元に戻す」で取り消せます。", "見本にする", false, ()=>{ Object.assign(S, sampleTree(), { sample:true, sel:null, flt:FLT0() }); closePanel(true); if(S.mode !== "tree") setMode("tree"); recompute(); arrange(); refresh(); save(); fit(); })
};
document.addEventListener("click", e=>{
  const t = e.target.closest("[data-act],[data-rel],[data-go],[data-union],[data-mode]"); if(!t || t.disabled || t === el("app")) return; const d = t.dataset;
  if(d.mode) setMode(d.mode); else if(d.rel) addDialog(d.rel, S.sel); else if(d.go){ if(S.mode === "tree") jump(d.go, { panel:P.open && P.kind === "person" }); else{ S.sel = d.go; recompute(); P.edit = false; pBody.scrollTop = 0; drawPanel(); } } else if(d.union) unionDialog(d.union); else if(ACT[d.act]) ACT[d.act](t);
});
document.addEventListener("change", e=>{ if(e.target.id === "m-file" && e.target.files[0]) { const r = new FileReader(); r.onload = ()=> readBackup(r.result); r.readAsText(e.target.files[0]); } });
el("p-body").addEventListener("toggle", e=>{ if(e.target.matches("details.sect")) P.kinOpen = e.target.open; }, true);

/* 矢印キー：上は親、下は子、左右は同じ段のとなり */
function navigate(dir){
  if(!S.sel){ const id = Array.from(VIS)[0]; if(id) select(id); return; }
  const c = geo(S.sel); let pool = dir === "up" ? KZ.parentsOf(S.sel, IX) : dir === "down" ? KZ.childrenOf(S.sel, IX) : []; pool = pool.filter(i=> VIS.has(i)); if(!pool.length) pool = Array.from(VIS);
  let best = null, sc = Infinity; const v = dir === "up" || dir === "down", s = dir === "up" || dir === "left" ? -1 : 1;
  for(const id of pool){ if(id === S.sel) continue; const g = geo(id), m = s*(v ? g.cy - c.cy : g.cx - c.cx), x = Math.abs(v ? g.cx - c.cx : g.cy - c.cy); if(m > 4 && m + x*(v ? 1.2 : 4) < sc){ sc = m + x*(v ? 1.2 : 4); best = id; } }
  if(best) select(best);
}
document.addEventListener("keydown", e=>{
  if(e.isComposing) return; const t = e.target, typing = /^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === "INPUT" && !/^(checkbox|range|button)$/.test(t.type)), k = e.key;
  if(k === "Escape"){ if(modal.firstChild) closeModal(); else if(typing) t.blur(); else if(PAIR.on) pairStop(); else if(TL.on) tlStop(); else if(P.open && P.kind !== "person") closePanel(); else if(S.sel) select(null); else closePanel(); return; }
  if((e.ctrlKey || e.metaKey) && !typing){ const l = k.toLowerCase(); if(l === "z"){ e.preventDefault(); e.shiftKey ? redo() : undo(); } else if(l === "y"){ e.preventDefault(); redo(); } else if(l === "k"){ e.preventDefault(); findDialog(); } return; }
  if(typing || modal.firstChild || e.ctrlKey || e.metaKey || e.altKey) return;
  const go = f =>{ e.preventDefault(); f(); };
  if(k === "/") return go(findDialog); if(k === "1" || k === "2" || k === "3") return go(()=> setMode(MODES[k-1][0])); if(S.mode !== "tree") return;
  if(TL.on){ if(k === " ") go(()=> el("tl-play").click()); return; }
  const m = { "+":()=> zoomBy(1.25), ";":()=> zoomBy(1.25), "=":()=> zoomBy(1.25), "-":()=> zoomBy(.8), "0":()=> fit(), f:ACT.arrange, n:ACT.add, ArrowUp:()=> navigate("up"), ArrowDown:()=> navigate("down"), ArrowLeft:()=> navigate("left"), ArrowRight:()=> navigate("right") }[k.length === 1 ? k.toLowerCase() : k];
  if(m) go(m); else if(k === "Enter" && S.sel && t === document.body || k === "Enter" && t === canvas && S.sel) go(()=> openPanel("person")); else if((k === "Delete" || k === "Backspace") && S.sel) go(ACT.del);
});

function setMode(m){
  if(TL.on) tlStop(); if(PAIR.on) pairStop(); closePanel(true); S.mode = m; el("app").dataset.mode = m;
  MODES.forEach(x=>{ el("v-" + x[0]).hidden = x[0] !== m; }); drawChrome(); put(LS + "-mode", m); refresh(); if(m === "tree" && S._fit){ S._fit = false; fit(false); }
}
el("b-find").innerHTML = ic("find") + '<span>人物をさがす</span><kbd>/</kbd>'; el("b-find").onclick = findDialog;
[["b-undo","undo","元に戻す（Ctrl+Z）",undo],["b-redo","redo","やり直す（Ctrl+Y）",redo],["b-menu","menu","メニュー",menuDialog],["z-in","plus","拡大",()=> zoomBy(1.3)],["z-out","minus","縮小",()=> zoomBy(1/1.3)],["tl-close","x","時系列を終える",tlStop]].forEach(b=>{ const n = el(b[0]); n.innerHTML = ic(b[1]); n.title = b[2]; n.setAttribute("aria-label", b[2]); n.onclick = b[3]; });
el("z-pct").onclick = ()=> fit();
let rsz = 0, lastW = innerWidth;
addEventListener("resize", ()=>{ clearTimeout(rsz); rsz = setTimeout(()=>{ if(S.mode !== "tree"){ lastW = innerWidth; return; } applyView(); if(innerWidth !== lastW){ lastW = innerWidth; if(S.sel) centerOn(S.sel); else fit(); } }, 160); });
addEventListener("pagehide", ()=>{ if(H.last != null) save(); });
try{ matchMedia("(prefers-color-scheme:dark)").addEventListener("change", ()=>{ themeColor(); }); }catch(e){}
