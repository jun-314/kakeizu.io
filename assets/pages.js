/* ============================================================
   家系図ドラフター — 「年齢管理」と「記録」の画面、起動
   ============================================================ */
"use strict";

function drawPage(){ if(S.mode === "age") drawAge(); else if(S.mode === "log") drawLog(); }

/* ============================================================
   1. 年齢管理
   家系図の人物はそのまま参照する。自分のリストの人が家系図の人物
   （pid）なら、名前や生年月日は家系図の最新の内容を使い、二重に数えない。
   ============================================================ */
const AG = { on:"all", sort:"next", dead:false, q:"" };
function members(on){
  const map = new Map(), add = (k, o, list)=>{ if(!map.has(k)) map.set(k, Object.assign({ key:k, lists:[] }, o)); map.get(k).lists.push(list); };
  if(on === "all" || on === "tree") S.people.forEach(p=> add("p:" + p.id, { p:p, pid:p.id }, "家系図"));
  A.groups.forEach(g=>{ if(on !== "all" && on !== g.id) return;
    g.people.forEach(m=>{ const t = m.pid && byId(m.pid);
      if(t) add("p:" + t.id, { p:t, pid:t.id, gid:g.id, mid:m.id }, g.name);
      else add("m:" + m.id, { p:{ id:"m:" + m.id, surname:"", given:m.name, birth:m.dob, gender:"plain" }, gid:g.id, mid:m.id }, g.name); }); });
  return Array.from(map.values());
}
const ageBig = p =>{ const a = KZ.ageOf(p); return !a ? "—" : (a.dead ? "<i>享年</i>" : "") + (a.approx ? "<i>約</i>" : "") + a.y + (a.dead ? "" : "<i>歳</i>"); };
const leftText = n => !n ? "" : n.days === 0 ? "今日！" : n.days === 1 ? "明日" : "あと" + n.days + "日";

function drawAge(){
  const g = A.groups.find(x=> x.id === AG.on); if(AG.on !== "all" && AG.on !== "tree" && !g) AG.on = "all";
  const every = members(AG.on), deadN = every.filter(m=> KZ.isDead(m.p)).length, live = every.filter(m=> !KZ.isDead(m.p));
  let l = every.filter(m=> (AG.dead || !KZ.isDead(m.p)) && KZ.matches(m.p, AG.q));
  const nx = m => KZ.isDead(m.p) ? null : KZ.nextBirthday(m.p.birth), num = m =>{ const n = nx(m); return n ? n.days : 9999; };
  l.sort(AG.sort === "next" ? (a, b)=> num(a) - num(b) || KZ.byBirth(a.p, b.p) : (a, b)=> (!KZ.parseDate(a.p.birth)) - (!KZ.parseDate(b.p.birth)) || (AG.sort === "old" ? 1 : -1)*KZ.byBirth(a.p, b.p));
  const known = live.filter(m=> KZ.ageOf(m.p)).sort((a, b)=> KZ.byBirth(a.p, b.p)), ages = known.map(m=> KZ.ageOf(m.p).y), first = live.filter(nx).sort((a, b)=> num(a) - num(b))[0];
  const cnt = on => members(on).filter(m=> !KZ.isDead(m.p)).length, title = AG.on === "all" ? "すべて" : AG.on === "tree" ? "家系図" : g ? g.name : "";
  let h = '<div class="ph"><div><h1>年齢管理</h1></div><div>' + (g ? '<button class="btn small" data-ag="rename">名前を変える</button><button class="btn small danger" data-ag="drop">リストを削除</button>' : '') + '<button class="btn small primary only-pc" data-ag="add">' + ic("plus") + '追加</button></div></div>';
  h += '<div class="chips">' + [["all","すべて"],["tree","家系図"]].concat(A.groups.map(x=> [x.id, x.name])).map(c=> '<button data-list="' + c[0] + '" aria-pressed="' + (AG.on === c[0]) + '">' + esc(c[1]) + '<i>' + cnt(c[0]) + '</i></button>').join("") + '<button data-ag="new">' + ic("plus") + 'リスト</button></div>';
  if(first && !AG.q){ const n = nx(first); h += '<button class="hero" data-key="' + first.key + '">' + face(first.p) + '<span><small>つぎの誕生日・' + n.date.m + '月' + n.date.d + '日</small><b>' + esc(KZ.fullName(first.p)) + '</b><small>' + n.age + '歳になります' + milestoneNote(n.age) + '</small></span><strong>' + (n.days ? '<i>あと</i>' + n.days + '<i>日</i>' : '今日') + '</strong></button>'; }
  if(!AG.q) h += '<div class="nums"><div><small>' + esc(title) + '</small><b>' + live.length + '<i>名</i></b></div><div><small>平均年齢</small><b>' + (ages.length ? (ages.reduce((a, b)=> a + b, 0)/ages.length).toFixed(1) + '<i>歳</i>' : "—") + '</b></div>' + [["最年長", known[0]],["最年少", known[known.length-1]]].map(x=> '<div><small>' + x[0] + (x[1] ? " " + esc(KZ.shortName(x[1].p)) : "") + '</small><b>' + (x[1] ? ageBig(x[1].p) : "—") + '</b></div>').join("") + '</div>';
  h += '<div class="bar"><input class="inp" id="ag-q" type="search" placeholder="名前でさがす" value="' + esc(AG.q) + '"><div class="seg small" id="ag-s">' + [["next","誕生日が近い"],["young","年下から"],["old","年上から"]].map(x=> '<button data-v="' + x[0] + '" aria-pressed="' + (AG.sort === x[0]) + '">' + x[1] + '</button>').join("") + '</div>' + (deadN ? '<label class="chk"><input type="checkbox" id="ag-d"' + (AG.dead ? " checked" : "") + '>故人も（' + deadN + '）</label>' : '') + '</div>';
  h += '<div class="rows">' + (l.map(m=>{
    const p = m.p, b = KZ.parseDate(p.birth), n = nx(m), ex = m.lists.filter(x=> x !== title);
    return '<div class="row"><button class="main" data-key="' + m.key + '">' + face(p) + '<span class="nm"><b>' + esc(KZ.fullName(p)) + (n && n.days <= 30 ? ' <span class="tag' + (n.days ? "" : " fill") + '">' + leftText(n) + '</span>' : '') + '</b><small>' + (b ? esc(DJ(p.birth)) + '・' + KZ.eto(b.y).k + '年' : "生年月日が未登録です") + (AG.on === "all" && A.groups.some(x=> x.people.length) || ex.length > 1 ? ' <span class="ls">' + esc(m.lists.join("・")) + '</span>' : "") + '</small></span><span class="left' + (n && n.days <= 30 ? " soon" : "") + '">' + leftText(n) + '</span><span class="age">' + ageBig(p) + '</span></button>'
      + (m.pid ? '<button class="ib" data-tree="' + m.pid + '" aria-label="家系図で見る" title="家系図で見る">' + ic("tree") + '</button>' : '<button class="ib" data-key="' + m.key + '" aria-label="編集">' + ic("edit") + '</button>') + '</div>';
  }).join("") || '<p class="none">' + (AG.q ? "当てはまる人がいません" : g ? "まだだれもいません。<br>職場や友人など、家系図に載せない人も登録できます。" : "家系図に人物を登録すると、ここに並びます。") + '</p>') + '</div><button class="fab" data-ag="add">' + ic("plus") + '追加</button>';
  const root = el("age"), had = document.activeElement && document.activeElement.id === "ag-q", pos = had && document.activeElement.selectionStart; root.innerHTML = h;
  const q = el("ag-q"); let t = 0; q.addEventListener("input", e=>{ clearTimeout(t); t = setTimeout(()=>{ AG.q = q.value; drawAge(); }, e.isComposing ? 500 : 160); }); if(had){ q.focus(); q.setSelectionRange(pos, pos); }
  bindSeg(el("ag-s"), v=>{ AG.sort = v; drawAge(); }); if(el("ag-d")) el("ag-d").onchange = function(){ AG.dead = this.checked; drawAge(); };
}
const milestoneNote = a =>{ const n = { 18:"成人", 20:"二十歳", 60:"還暦", 70:"古希", 77:"喜寿", 80:"傘寿", 88:"米寿", 90:"卒寿", 99:"白寿", 100:"百寿" }[a]; return n ? "（" + n + "）" : ""; };

el("age").addEventListener("click", e=>{
  const t = e.target.closest("[data-list],[data-ag],[data-tree],[data-key]"); if(!t) return; const d = t.dataset;
  if(d.list){ AG.on = d.list; drawAge(); }
  else if(d.tree) jump(d.tree);
  else if(d.key){ const m = members("all").find(x=> x.key === d.key); if(!m) return; if(m.pid){ S.sel = m.pid; recompute(); openPanel("person"); } else memberDialog(m.gid, m.mid); }
  else if(d.ag === "add") ageAdd(); else if(d.ag === "new" || d.ag === "rename") listDialog(d.ag === "rename" ? AG.on : null);
  else if(d.ag === "drop"){ const g = A.groups.find(x=> x.id === AG.on); ask("リストを削除", "「<b>" + esc(g.name) + "</b>」と、その中の" + g.people.length + "名を削除します。<br>家系図の人物は消えません。あとから「元に戻す」で取り消せます。", "削除する", true, ()=>{ A.groups = A.groups.filter(x=> x !== g); AG.on = "all"; saveAges(); drawAge(); toast("削除しました"); }); }
});
function listDialog(id, then){
  const g = A.groups.find(x=> x.id === id);
  openModal(g ? "リストの名前" : "新しいリスト", '<div class="field"><label for="l-n">名前</label><input class="inp" id="l-n" value="' + esc(g ? g.name : "") + '" placeholder="職場、友人など" autocomplete="off"></div>', '<button class="btn" data-close>やめる</button><button class="btn primary" id="l-ok">保存する</button>', { focus:true });
  el("l-ok").onclick = ()=>{ const n = el("l-n").value.trim(); if(!n){ el("l-n").focus(); return; } if(g) g.name = n; else{ const x = { id:uid("g"), name:n, people:[] }; A.groups.push(x); AG.on = x.id; } closeModal(); saveAges(); drawAge(); if(then) then(); };
}
/* 追加：手で入力するか、家系図の人物をまとめて選ぶ */
function ageAdd(){
  if(AG.on === "tree"){ addDialog("", null); return; }
  const own = A.groups.find(x=> x.id === AG.on) || A.groups[0]; let to = own ? own.id : "tree", src = "new"; const pick = new Set();
  openModal("人を追加", '<div class="field"><label for="g-to">追加先</label><select class="inp" id="g-to">' + A.groups.map(x=> '<option value="' + x.id + '"' + (x.id === to ? " selected" : "") + '>' + esc(x.name) + '</option>').join("") + '<option value="tree">家系図（人物として登録）</option></select></div><div class="seg" id="g-src"><button data-v="new" aria-pressed="true">新しく入力</button><button data-v="tree" aria-pressed="false">家系図から選ぶ</button></div><div id="g-b" style="margin-top:16px"></div>', '<button class="btn" data-close>やめる</button><button class="btn primary" id="g-ok">追加する</button>', { focus:true });
  const draw = ()=>{
    if(src === "new"){ el("g-b").innerHTML = '<div class="field"><label for="g-n">名前</label><input class="inp" id="g-n" autocomplete="off"></div><div class="field"><label>生年月日</label>' + dateField("g-d", "") + '</div>'; bindDate("g-d"); }
    else{ const g = A.groups.find(x=> x.id === to), inn = new Set(g ? g.people.map(m=> m.pid) : []); el("g-b").innerHTML = '<p class="note">名前や生年月日は家系図と連動します。</p><div class="picks">' + (S.people.slice().sort(KZ.byBirth).map(p=> '<button data-id="' + p.id + '"' + (inn.has(p.id) || !KZ.parseDate(p.birth) ? " disabled" : "") + ' aria-pressed="' + pick.has(p.id) + '">' + face(p, "xs") + '<span><b>' + esc(KZ.fullName(p)) + '</b><small>' + (inn.has(p.id) ? "登録済み" : esc(DJ(p.birth)) || "生年月日が未登録です") + '</small></span></button>').join("") || '<p class="note">家系図にまだ人物がいません</p>') + '</div>'; }
    el("g-ok").textContent = src === "tree" && pick.size ? pick.size + "名を追加する" : "追加する";
  };
  bindSeg(el("g-src"), v=>{ src = v; draw(); }); draw();
  el("g-to").onchange = function(){ to = this.value; pick.clear(); if(to === "tree"){ closeModal(); addDialog("", null); } else draw(); };
  el("g-b").addEventListener("click", e=>{ const b = e.target.closest("button[data-id]"); if(!b) return; const i = b.dataset.id; pick.has(i) ? pick.delete(i) : pick.add(i); b.setAttribute("aria-pressed", pick.has(i)); el("g-ok").textContent = pick.size ? pick.size + "名を追加する" : "追加する"; });
  el("g-ok").onclick = ()=>{
    const g = A.groups.find(x=> x.id === to); if(!g) return; let n = "";
    if(src === "tree"){ if(!pick.size){ toast("追加する人を選んでください"); return; } pick.forEach(i=>{ const p = byId(i); g.people.push({ id:uid("m"), pid:i, name:KZ.fullName(p), dob:p.birth }); }); n = pick.size + "名"; }
    else{ n = el("g-n").value.trim(); const r = readDate("g-d"); if(!n){ el("g-n").focus(); toast("名前を入れてください"); return; } if(!r.v){ toast(r.bad || "生年月日を入れてください"); return; } g.people.push({ id:uid("m"), pid:"", name:n, dob:r.v }); }
    closeModal(); saveAges(); drawAge(); toast(n + "を「" + g.name + "」に追加しました");
  };
}
function memberDialog(gid, mid){
  const g = A.groups.find(x=> x.id === gid), m = g && g.people.find(x=> x.id === mid); if(!m) return; const p = { given:m.name, birth:m.dob }, b = KZ.parseDate(m.dob), n = KZ.nextBirthday(m.dob);
  openModal(m.name, '<dl class="facts" style="margin:0 0 20px">' + row("年齢", KZ.ageText(p)) + row("生まれ年", b.y + "年（" + KZ.eraYear(b.y, b.m, b.d) + "年）・" + KZ.eto(b.y).k + "年") + row("次の誕生日", leftText(n)) + '</dl><div class="field"><label for="m-n">名前</label><input class="inp" id="m-n" value="' + esc(m.name) + '"></div><div class="field"><label>生年月日</label>' + dateField("m-d", m.dob) + '</div>', '<button class="btn danger" id="m-x">削除</button><button class="btn primary" id="m-ok">保存する</button>');
  bindDate("m-d");
  el("m-ok").onclick = ()=>{ const v = el("m-n").value.trim(), r = readDate("m-d"); if(!v || !r.v){ toast(r.bad || "名前と生年月日を入れてください"); return; } m.name = v; m.dob = r.v; closeModal(); saveAges(); drawAge(); };
  el("m-x").onclick = ()=>{ g.people = g.people.filter(x=> x !== m); closeModal(); saveAges(); drawAge(); toast("削除しました（「元に戻す」で取り消せます）"); };
}

/* ============================================================
   2. 記録：行事・年表・数字・クイズ
   ============================================================ */
const LG = { tab:"event", off:{}, me:null, view:"list" };
const TABS = [["event","行事"],["year","年表"],["stat","数字"],["quiz","クイズ"]];
function drawLog(){
  el("log").innerHTML = '<div class="ph"><div><h1>記録</h1></div></div><div class="chips">' + TABS.map(t=> '<button data-tab="' + t[0] + '" aria-pressed="' + (LG.tab === t[0]) + '">' + t[1] + '</button>').join("") + '</div><div id="lg"></div>';
  ({ event:logEvents, year:logYears, stat:logStats, quiz:logQuiz })[LG.tab](el("lg"));
}
el("log").addEventListener("click", e=>{ const t = e.target.closest("[data-tab],[data-see]"); if(!t) return; if(t.dataset.tab){ LG.tab = t.dataset.tab; drawLog(); el("v-log").scrollTop = 0; } else if(byId(t.dataset.see)){ S.sel = t.dataset.see; recompute(); openPanel("person"); } });

/* ---------- 行事 ---------- */
const EV = { birth:"誕生日", rite:"成長の節目", wedding:"結婚記念日", memorial:"年忌" };
function logEvents(n){
  const t = KZ.today(), extra = members("all").filter(m=> !m.pid).map(m=> m.p), M = { people:S.people.concat(extra), unions:S.unions };
  const all = KZ.events(M, t, 366).filter(e=> !(e.type === "rite" && String(e.ids[0]).startsWith("m:"))), l = all.filter(e=> !LG.off[e.type]), who = new Map(M.people.map(p=> [p.id, p]));
  const icon = e => e.type === "wedding" ? '<span class="face plain">' + ic("heart") + '</span>' : e.type === "memorial" ? '<span class="face plain">' + ic("flower") + '</span>' : face(who.get(e.ids[0])), wd = d => "日月火水木金土"[new Date(d.y, d.m - 1, d.d).getDay()];
  let h = '<div class="bar"><div class="tags">' + Object.keys(EV).filter(k=> all.some(e=> e.type === k)).map(k=> '<button data-ev="' + k + '" aria-pressed="' + !LG.off[k] + '">' + EV[k] + '</button>').join("") + '</div></div>';
  if(l.length){ const f = l[0], same = l.filter(e=> e.days === f.days);
    h += '<button class="hero" data-see="' + f.ids[0] + '">' + icon(f) + '<span><small>つぎの行事・' + f.date.m + '月' + f.date.d + '日（' + wd(f.date) + '）</small><b>' + esc(f.title) + '</b><small>' + esc(f.sub) + (f.tag ? "・" + f.tag : "") + (same.length > 1 ? "　ほか" + (same.length - 1) + "件" : "") + '</small></span><strong>' + (f.days > 1 ? '<i>あと</i>' + f.days + '<i>日</i>' : f.days ? "明日" : "今日") + '</strong></button>'; }
  let ym = ""; l.forEach(e=>{ const k = e.date.y + "-" + e.date.m; if(k !== ym){ h += (ym ? '</div>' : '') + '<h2 class="month">' + e.date.m + '月<small>' + e.date.y + '年</small></h2><div class="rows">'; ym = k; }
    h += '<div class="row"><button class="main" data-see="' + e.ids[0] + '"><span class="ev-d">' + e.date.d + '<small>' + wd(e.date) + '</small></span>' + icon(e) + '<span class="nm"><b>' + esc(e.title) + '</b><small>' + esc(e.sub) + (e.tag ? ' <span class="tag fill">' + e.tag + '</span>' : '') + '</small></span><span class="left' + (e.days <= 30 ? " soon" : "") + '" style="padding-right:18px">' + (e.days === 0 ? "今日" : e.days === 1 ? "明日" : "あと" + e.days + "日") + '</span></button></div>'; });
  h += l.length ? '</div><div style="margin-top:26px"><button class="btn wide" id="ev-ics">' + ic("cal") + 'スマホやPCのカレンダーに入れる</button><p class="note" style="margin-top:10px">誕生日は毎年くり返す予定に、節目・記念日・年忌は10年分をまとめたファイル（.ics）を作ります。年忌の数え方は宗派や地域で異なることがあります。長寿の祝いは満年齢で数えています。</p></div>' : '<p class="none">これから1年の行事はありません。<br>生年月日・没年月日・結婚した日を登録すると、ここに並びます。</p>';
  n.innerHTML = h;
  $(".tags", n).onclick = e=>{ const b = e.target.closest("button"); if(b){ LG.off[b.dataset.ev] = !LG.off[b.dataset.ev]; logEvents(n); } };
  if(el("ev-ics")) el("ev-ics").onclick = ()=> deliver("家族の行事.ics", new Blob([KZ.ics(M)], { type:"text/calendar" }));
}

/* ---------- 年表 ---------- */
function logYears(n){
  const ev = KZ.chronicle(S), ppl = S.people.filter(p=> KZ.parseDate(p.birth)).sort(KZ.byBirth);
  if(!ev.length){ n.innerHTML = '<p class="none">生年月日を登録すると、家族の年表ができます。</p>'; return; }
  if(!ppl.some(p=> p.id === LG.me)) LG.me = ppl[0].id; const me = byId(LG.me), mb = KZ.parseDate(me.birth), md = KZ.parseDate(me.death);
  let h = '<div class="bar"><div class="seg small" id="y-v"><button data-v="list" aria-pressed="' + (LG.view === "list") + '">できごと</button><button data-v="life" aria-pressed="' + (LG.view === "life") + '">生きた年月</button></div>' + (LG.view === "list" ? '<select class="inp" id="y-me" aria-label="主役">' + ppl.map(p=> '<option value="' + p.id + '"' + (p.id === LG.me ? " selected" : "") + '>' + esc(KZ.fullName(p)) + ' の歳を添える</option>').join("") + '</select>' : '') + '</div>';
  if(LG.view === "list"){
    let y0 = null; h += '<div class="years">' + ev.map(e=>{
      const er = KZ.eraOf(e.y, 12, 31), a = e.y - mb.y, w = { birth:"誕生", wedding:"結婚", death:"逝去" }[e.type], pa = e.type === "birth" ? KZ.parentsOf(e.ids[0], IX).map(byId).filter(p=> KZ.parseDate(p.birth)).map(p=> pickP(p) + KZ.shortName(p) + (e.y - KZ.parseDate(p.birth).y) + "歳") : [];
      const s = '<button class="yr ' + e.type + '" data-see="' + e.ids[0] + '"><time>' + (e.y === y0 ? "" : e.y + '<small>' + (er ? er.name + (er.n === 1 ? "元" : er.n) : "") + '</small>') + '</time>' + e.ids.map(i=> face(byId(i), "xs")).join("") + '<span><b>' + esc(e.ids.map(nameOf).join("・")) + '</b><em>' + w + '</em>' + (pa.length ? '<small class="s">' + esc(pa.join("・")) + '</small>' : e.age ? '<small class="s">' + KZ.ageText(byId(e.ids[0])) + '</small>' : '') + '</span><i>' + (e.ids[0] === LG.me || a < 0 || (md && e.y > md.y) ? "" : esc(KZ.shortName(me)) + " " + a + "歳") + '</i></button>'; y0 = e.y; return s; }).join("") + '</div><p class="note" style="margin-top:12px">歳は、その年の誕生日で迎える年齢です。</p>';
  }else{
    const lo = Math.floor(KZ.parseDate(ppl[0].birth).y/10)*10, hi = KZ.today().y + 1, W = hi - lo, st = W > 110 ? 20 : 10, pc = v => (v/W*100).toFixed(2) + "%"; let ax = ""; for(let y = lo; y < hi - 4; y += st) ax += '<span style="left:' + pc(y - lo) + '">' + y + '</span>';
    h += '<div class="lives"><div class="ax">' + ax + '</div>' + ppl.map(p=>{ const b = KZ.parseDate(p.birth).y, d = KZ.parseDate(p.death), un = KZ.isDead(p) && !d, e = d ? d.y : un ? b + 1 : hi - 1, right = (b - lo)/W > .6; return '<button class="life" data-see="' + p.id + '"><span style="' + (right ? "right:" + pc(hi - Math.max(e, b + 1)) : "left:" + pc(b - lo)) + '">' + esc(KZ.shortName(p)) + '<small>' + (KZ.ageText(p) || "没年不明") + '</small></span><i class="' + p.gender + (KZ.isDead(p) ? " dead" : "") + '" style="left:' + pc(b - lo) + ';width:' + pc(Math.max(1, e - b)) + '"></i></button>'; }).join("") + '</div><p class="note" style="margin-top:12px">同じ時代をだれとだれが生きたかが分かります。</p>';
  }
  n.innerHTML = h; bindSeg(el("y-v"), v=>{ LG.view = v; logYears(n); }); if(el("y-me")) el("y-me").onchange = function(){ LG.me = this.value; logYears(n); };
}
const pickP = p => p.gender === "male" ? "父 " : p.gender === "female" ? "母 " : "親 ";

/* ---------- 数字 ---------- */
function logStats(n){
  const P1 = S.people, live = P1.filter(p=> !KZ.isDead(p)), dead = P1.filter(p=> KZ.isDead(p)), avg = a => a.length ? (a.reduce((x, y)=> x + y, 0)/a.length).toFixed(1) : null, ag = l => l.map(p=> KZ.ageOf(p)).filter(Boolean).map(a=> a.y);
  if(!P1.length){ n.innerHTML = '<p class="none">家系図に人物を登録すると、家族の数字が見られます。</p>'; return; }
  const depth = new Map(), dp = id =>{ if(depth.has(id)) return depth.get(id); depth.set(id, 0); const v = 1 + Math.max(0, ...KZ.childrenOf(id, IX).map(dp)); depth.set(id, v); return v; }, gens = Math.max(...P1.map(p=> dp(p.id)));
  const mon = Array(12).fill(0); P1.forEach(p=>{ const b = KZ.parseDate(p.birth); if(b && b.m) mon[b.m - 1]++; }); const mm = Math.max(1, ...mon);
  const sn = {}; P1.forEach(p=>{ if(p.surname) sn[p.surname] = (sn[p.surname]||0) + 1; }); const sl = Object.entries(sn).sort((a, b)=> b[1] - a[1]).slice(0, 6);
  const old = live.filter(p=> KZ.ageOf(p)).sort(KZ.byBirth)[0], longest = dead.filter(p=> KZ.ageOf(p)).sort((a, b)=> KZ.ageOf(b).y - KZ.ageOf(a).y)[0], desc = P1.map(p=> [p, KZ.descendants(p.id, IX).size]).sort((a, b)=> b[1] - a[1])[0];
  const same = {}; P1.forEach(p=>{ const b = KZ.parseDate(p.birth); if(b && b.prec === 3){ const k = b.m + "月" + b.d + "日"; (same[k] = same[k] || []).push(p); } }); const twin = Object.entries(same).filter(x=> x[1].length > 1);
  const wed = S.unions.filter(u=> u.date && u.status !== "divorced" && u.partners.length > 1 && u.partners.every(x=> byId(x) && !KZ.isDead(byId(x)))).sort((a, b)=> KZ.sortKey(a.date) < KZ.sortKey(b.date) ? -1 : 1)[0], fa = S.unions.flatMap(u=> u.children.map(byId).flatMap(c=> u.partners.map(byId).filter(Boolean).map(p=> { const a = KZ.parseDate(p.birth), b = KZ.parseDate(c.birth); return a && b ? b.y - a.y : null; }))).filter(x=> x != null && x > 0);
  const tile = (t, v, u, s, w)=> '<div class="tile' + (w ? " w" : "") + '"><h3>' + t + '</h3>' + (v != null ? '<b>' + v + '<i>' + u + '</i></b>' : '') + (s || '') + '</div>', who = (p, s)=> '<button class="pchip" data-see="' + p.id + '">' + face(p, "xs") + '<span><b>' + esc(KZ.fullName(p)) + '</b><small>' + s + '</small></span></button>';
  const y = [];
  y.push(tile("家族", P1.length, "名", '<p>いま' + live.length + '名・故人' + dead.length + '名</p>')); y.push(tile("つながる世代", gens, "世代", '<p>' + S.unions.filter(u=> u.partners.filter(byId).length > 1).length + '組の夫婦</p>'));
  if(ag(live).length) y.push(tile("いまの平均年齢", avg(ag(live)), "歳", dead.length && ag(dead).length ? '<p>故人の平均は享年' + avg(ag(dead)) + '</p>' : '')); if(fa.length) y.push(tile("親子の歳の差", avg(fa), "歳", '<p>いちばん若い親は' + Math.min(...fa) + '歳</p>'));
  if(old) y.push(tile("最年長", null, "", who(old, KZ.ageText(old)))); if(longest) y.push(tile("いちばん長生き", null, "", who(longest, KZ.ageText(longest)))); if(desc && desc[1]) y.push(tile("子孫がいちばん多い", null, "", who(desc[0], "子孫" + desc[1] + "名")));
  if(wed) y.push(tile("いちばん長い夫婦", null, "", who(byId(wed.partners[0]), KZ.shortName(byId(wed.partners[1])) + "と" + (KZ.today().y - KZ.parseDate(wed.date).y) + "年"))); if(twin.length) y.push(tile("誕生日が同じ", null, "", twin.map(x=> '<p><b>' + x[0] + '</b>　' + x[1].map(p=> esc(KZ.shortName(p))).join("・") + '</p>').join("")));
  if(mon.some(Boolean)) y.push(tile("生まれた月", null, "", '<div class="hist">' + mon.map((c, i)=> '<div class="' + (c ? "" : "z") + '">' + (c || "") + '<i style="height:' + (c/mm*72) + '%"></i><small>' + (i + 1) + '<u>月</u></small></div>').join("") + '</div>', true)); if(sl.length) y.push(tile("名字", null, "", sl.map(x=> '<div class="share"><b>' + esc(x[0]) + '</b><span><i style="width:' + x[1]/sl[0][1]*100 + '%"></i></span><em>' + x[1] + '</em></div>').join(""), true));
  n.innerHTML = '<div class="tiles">' + y.join("") + '</div>';
}

/* ---------- 続柄クイズ ---------- */
const QZ = { list:null, i:0, log:[] };
const shuffle = a =>{ a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random()*(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function makeQuiz(){
  const P1 = shuffle(S.people), out = [], used = new Set(), pool = new Set(); const kin = new Map(P1.slice(0, 40).map(p=> [p.id, KZ.kinship(p.id, IX)]));
  kin.forEach(m=> m.forEach(r=>{ if(r.kind !== "self") pool.add(r.label); })); const labels = Array.from(pool).concat(["いとこ","はとこ","叔父","叔母","義兄","姪","甥","祖父","ひ孫"]).filter((x, i, a)=> a.indexOf(x) === i);
  const rel = ()=>{ for(let k = 0; k < 60; k++){ const a = P1[Math.floor(Math.random()*P1.length)], m = kin.get(a.id); if(!m) continue; const c = shuffle(Array.from(m).filter(x=> x[1].kind !== "self" && (x[1].deg !== 1 || Math.random() < .3))); if(!c.length) continue; const b = byId(c[0][0]), r = c[0][1], key = a.id + b.id; if(used.has(key)) continue; used.add(key);
    /* 性別が違うだけの選択肢は、答えがすぐ分かるので後回しにする */
    return { a:a.id, b:b.id, q:KZ.shortName(a) + "さんから見て、" + KZ.shortName(b) + "さんは？", ok:r.label, no:shuffle(labels.filter(x=> x !== r.label)).slice(0, 3), ex:KZ.degText(r) || "配偶者に親等はありません" }; } return null; };
  const dated = P1.filter(p=> (KZ.parseDate(p.birth)||{}).prec === 3), eto = ()=>{ const p = shuffle(dated).find(x=> !used.has("e" + x.id)); if(!p) return null; used.add("e" + p.id); const y = KZ.parseDate(p.birth).y, e = KZ.eto(y); return { a:p.id, q:KZ.shortName(p) + "さんの干支は？", ok:e.k + "（" + e.yomi + "）", no:shuffle([1,2,3,4,5,6,7,8,9,10,11]).slice(0, 3).map(i=>{ const t = KZ.eto(y + i); return t.k + "（" + t.yomi + "）"; }), ex:DJ(p.birth) + "生まれ" }; };
  const older = ()=>{ for(let k = 0; k < 40; k++){ const c = shuffle(dated).slice(0, 2); if(c.length < 2) return null; const [a, b] = c, g = Math.abs(KZ.parseDate(a.birth).y - KZ.parseDate(b.birth).y), key = "o" + [a.id, b.id].sort().join(""); if(!g || g > 12 || used.has(key)) continue; used.add(key); const o = KZ.byBirth(a, b) < 0 ? a : b; return { a:a.id, b:b.id, q:"年上なのはどちら？", ok:KZ.shortName(o), no:[KZ.shortName(o === a ? b : a)], ex:KZ.shortName(a) + " " + DJ(a.birth) + "／" + KZ.shortName(b) + " " + DJ(b.birth) }; } return null; };
  [rel, rel, older, rel, eto, rel, rel, older, rel, rel].forEach(f=>{ const q = f() || rel(); if(q && q.no.length) out.push(Object.assign(q, { an:shuffle([q.ok].concat(q.no)) })); });
  return out;
}
function logQuiz(n){
  if(S.people.length < 5){ n.innerHTML = '<p class="none">5名以上登録すると、家族の続柄クイズで遊べます。</p>'; return; }
  if(QZ.list && QZ.list.some(q=> !byId(q.a) || q.b && !byId(q.b))) QZ.list = null;
  if(!QZ.list){ n.innerHTML = '<div class="quiz"><div class="q"><div class="pp">' + shuffle(S.people).slice(0, 3).map(p=> face(p, "xl")).join("") + '</div><p>家族のこと、どれくらい知っていますか？</p></div><div class="ex"><p>続柄・干支・年の順。あなたの家系図から10問出題します。</p><button class="btn primary" id="qz-go">はじめる</button></div></div>'; el("qz-go").onclick = ()=>{ QZ.list = makeQuiz(); QZ.i = 0; QZ.log = []; logQuiz(n); }; return; }
  const all = QZ.list, done = QZ.i >= all.length, dots = '<div class="no">' + all.map((q, i)=> '<i class="' + (i < QZ.log.length ? (QZ.log[i] ? "ok" : "ng") : "") + (i === QZ.i ? " now" : "") + '"></i>').join("") + '</div>';
  if(done){ const s = QZ.log.filter(Boolean).length, r = s/all.length; n.innerHTML = '<div class="quiz"><div class="q">' + dots + '<div class="score">' + s + '<i> / ' + all.length + '問</i></div><p>' + (r === 1 ? "全問正解。家系図の生き字引です" : r >= .7 ? "お見事。家族のことをよくご存じです" : r >= .4 ? "なかなかです。もう一度いかがですか" : "これから覚えていきましょう") + '</p></div><div class="ex"><button class="btn primary" id="qz-go">もう一度</button></div></div>'; el("qz-go").onclick = ()=>{ QZ.list = null; logQuiz(n); el("qz-go").click(); }; return; }
  const q = all[QZ.i]; n.innerHTML = '<div class="quiz"><div class="q">' + dots + '<div class="pp">' + [q.a, q.b].filter(Boolean).map(i=> '<div>' + face(byId(i), "xl") + '<b>' + esc(KZ.shortName(byId(i))) + '</b></div>').join("") + '</div><p>' + esc(q.q) + '</p></div><div class="an">' + q.an.map((a, i)=> '<button data-i="' + i + '">' + esc(a) + '</button>').join("") + '</div><div class="ex" aria-live="polite"></div></div>';
  $(".an", n).onclick = e=>{ const b = e.target.closest("button"); if(!b || QZ.log.length > QZ.i) return; const ok = q.an[+b.dataset.i] === q.ok; QZ.log.push(ok);
    $$(".an button", n).forEach((x, i)=>{ x.disabled = true; if(q.an[i] === q.ok) x.classList.add("ok"); else if(x === b) x.classList.add("ng"); }); $$(".no i", n)[QZ.i].className = (ok ? "ok" : "ng") + " now";
    $(".ex", n).innerHTML = '<b>' + (ok ? "正解！" : "正解は「" + esc(q.ok) + "」") + '</b>' + esc(q.ex) + '<br>' + (q.b && q.q.includes("から見て") ? '<button class="btn" id="qz-see">家系図で見る</button>' : '') + '<button class="btn primary" id="qz-nx">' + (QZ.i + 1 < all.length ? "つぎへ" : "結果を見る") + '</button>';
    el("qz-nx").onclick = ()=>{ QZ.i++; logQuiz(n); }; if(!isPhone()) el("qz-nx").focus(); if(el("qz-see")) el("qz-see").onclick = ()=>{ QZ.i++; setMode("tree"); pairStart(q.a); pairPick(q.b); }; };
}

/* ============================================================
   3. 起動
   ============================================================ */
(function(){
  const r = loadAll(); recompute();
  /* 前回と画面の幅が大きく違うときは、前回の表示位置が合わないので全体を出し直す */
  const vw = +get(LS + "-vw"), refit = r.fresh || r.relayout || (vw && Math.abs(vw - innerWidth) > 120); put(LS + "-vw", innerWidth);
  if(r.fresh || r.relayout || S.people.some(p=> !S.pos[p.id])) arrange();
  themeColor(); const m = get(LS + "-mode"); S.mode = MODES.some(x=> x[0] === m) ? m : "tree";
  el("app").dataset.mode = S.mode; MODES.forEach(x=>{ el("v-" + x[0]).hidden = x[0] !== S.mode; });
  drawChrome(); far = level(S.view.k); refresh(); if(S.mode !== "tree") S._fit = refit; else if(refit) fit(false); else applyView();
  H.last = snap(); histUI(); if(!r.fresh) save();
  if("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(()=>{});
  window.kzReady = true;
})();
