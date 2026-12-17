/* بلسم — هيكل التطبيق */
(function(){
'use strict';

var LS='balsam.v3';
var SALT='balsam-9f2c1a7d4b6e8c05-x7';
var ADMIN_DEFAULT='ADM-K7M2Q9';
var WA='201060713242';
var B32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function cssv(n,fb){ try{ var v=getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v||fb; }catch(e){ return fb; } }

/* ---------- state ---------- */
var st = load();
function load(){
  try{ var r=localStorage.getItem(LS); if(r){ var o=JSON.parse(r); if(o&&o.v===3) return o; } }catch(e){}
  return {v:3, auth:null, logs:{}, codes:[], settings:{}};
}
function save(){ try{ localStorage.setItem(LS, JSON.stringify(st)); }catch(e){} }

/* ---------- utils ---------- */
function $(s,r){ return (r||document).querySelector(s); }
function $$(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function todayKey(d){ d=d||new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function fmtDate(k){ var p=k.split('-'); return p[2]+'/'+p[1]+'/'+p[0].slice(2); }
function toast(msg){ var t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._t); t._t=setTimeout(function(){t.classList.remove('show');},2600); }
function copyText(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText){ return navigator.clipboard.writeText(txt).then(function(){toast('اتنسخ');},function(){toast('مقدرتش أنسخ، اختاري الكود بإيدك');}); }
  toast('مقدرتش أنسخ، اختاري الكود بإيدك');
}
function dayIndex(){ var d=new Date(); var s=new Date(d.getFullYear(),0,0); return Math.floor((d-s)/86400000); }

/* ---------- codes ---------- */
function sha(str){
  var enc=new TextEncoder().encode(str);
  return crypto.subtle.digest('SHA-256',enc).then(function(buf){ return new Uint8Array(buf); });
}
function checkFor(label){
  return sha(SALT+'|'+label.toUpperCase()).then(function(d){
    var out=''; for(var i=0;i<4;i++){ out+=B32[d[i]%32]; } return out;
  });
}
function makeCode(label){
  var L=String(label||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,10);
  if(L.length<2) return Promise.reject(new Error('الاسم لازم حرفين على الأقل بالحروف اللاتينية'));
  return checkFor(L).then(function(ch){ return 'BSM-'+L+'-'+ch; });
}
function parseCode(code){
  var m=String(code||'').trim().toUpperCase().replace(/\s/g,'').match(/^BSM-([A-Z0-9]{2,10})-([A-Z0-9]{4})$/);
  return m? {label:m[1], check:m[2]} : null;
}
function verifyCode(code){
  var p=parseCode(code); if(!p) return Promise.resolve(false);
  return checkFor(p.label).then(function(ch){ return ch===p.check; });
}

/* ---------- auth ---------- */
function isCustomer(){ return st.auth && st.auth.role==='customer'; }
function isAdmin(){ return st.auth && st.auth.role==='admin'; }
function subActive(){ return isCustomer() && st.auth.exp && Date.now() < st.auth.exp; }
function adminCode(){ return st.settings.adminCode || ADMIN_DEFAULT; }

function unlock(name, code){
  return verifyCode(code).then(function(ok){
    if(!ok) return {ok:false, msg:'الكود مش صح. راجعي الكود اللي وصلك على واتساب.'};
    var p=parseCode(code);
    var now=Date.now();
    st.auth={role:'customer', name:name, label:p.label, code:code.trim().toUpperCase(), at:now, exp:now+30*86400000};
    save();
    return {ok:true};
  });
}

/* ---------- themes ---------- */
var THEMES=[
  {id:'sky', n:'سماوي (الأساسي)'},
  {id:'rose', n:'وردي'},
  {id:'violet', n:'بنفسجي'},
  {id:'gold', n:'ذهبي'},
  {id:'sand', n:'رملي'},
  {id:'mint', n:'نعناعي'}
];
function applyTheme(id){
  var ok=THEMES.some(function(t){return t.id===id;});
  var t=ok? id : 'sky';
  document.documentElement.setAttribute('data-theme', t);
  var m=document.querySelector('meta[name=theme-color]');
  if(m){ var c=getComputedStyle(document.documentElement).getPropertyValue('--bg-1').trim(); if(c) m.setAttribute('content',c); }
}

/* ---------- nav ---------- */
var TABS=[
  {id:'today', label:'النهارده'},
  {id:'learn', label:'أفهم'},
  {id:'food',  label:'أكلي'},
  {id:'support', label:'دعمي'},
  {id:'mine',  label:'متابعتي'}
];

function go(hash){ if(location.hash!==hash){ location.hash=hash; } else { render(); } }

/* ---------- render root ---------- */
function render(){
  var h=(location.hash||'#/today').replace(/^#\/?/,'');
  var parts=h.split('/');
  var view=parts[0]||'today';
  var sub=parts[1]||'';
  var sub2=parts[2]||'';
  var html='';
  if(view==='settings'){ html=renderSettings(); }
  else if(view==='admin'){ html=renderAdmin(); }
  else if(view==='today'){ html=renderToday(); }
  else if(view==='learn'){ html=renderLearn(sub); }
  else if(view==='food'){ html=renderFood(); }
  else if(view==='support'){ html=renderSupport(sub,sub2); }
  else if(view==='game'){ html=renderGame(sub); }
  else if(view==='mine'){ html=renderMine(); }
  else { html=renderToday(); }
  if(typeof stopGame==='function') stopGame();
  $('#view').innerHTML='<div class="view">'+html+'</div>';
  $$('.tabbar button').forEach(function(b){
    var id=b.getAttribute('data-view');
    var cur = (view===id) || (view==='admin' && id==='mine');
    b.setAttribute('aria-current', cur? 'true':'false');
    if(id==='food' && !subActive()) b.classList.add('lockedtab'); else b.classList.remove('lockedtab');
  });
  window.scrollTo(0,0);
  bindView();
  var mm=document.getElementById('mini');
  if(mm && !mm.hidden && location.hash.indexOf('support/sounds')>=0){ setTimeout(keepTimerVisible,150); }
}

/* ---------- shared bits ---------- */
function payCard(){
  return '<div class="card pay">'
   + '<div class="pill">🔒 مقفول للمشتركين</div>'
   + '<h2 style="margin-top:10px">'+esc(C.pay.offer)+'</h2>'
   + '<div class="price"><b>'+esc(C.pay.price)+'</b><span>'+esc(C.pay.per)+'</span><s>'+esc(C.pay.old)+'</s></div>'
   + '<ul class="list check">'+C.pay.inside.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'
   + '<a class="btn" href="'+waLink(C.pay.waText)+'" target="_blank" rel="noopener">اشترك على واتساب</a>'
   + '<button class="btn alt sm" style="width:100%;margin-top:10px" data-action="open-unlock">عندي كود بالفعل</button>'
   + '<p class="tiny muted" style="margin-top:10px">التفعيل في النسخة دي تجريبي، وكل اللي بتسجليه بيتحفظ على تليفونك بس.</p>'
   + '</div>';
}
function waLink(text){ return 'https://wa.me/'+WA+'?text='+encodeURIComponent(text); }
function lockBadge(){ return '<span class="lock">🔒</span>'; }

/* ---------- TODAY ---------- */
function renderToday(){
  var k=todayKey(), log=st.logs[k];
  var hour=new Date().getHours();
  var greet = hour<12? 'صباح الخير' : (hour<18? 'نهارك سعيد' : 'مساء الخير');
  var name = (isCustomer()&&st.auth.name)? (' يا '+st.auth.name) : '';
  var line = C.lines[dayIndex()%C.lines.length];
  var streak=0; var d=new Date();
  for(var i=0;i<400;i++){ var kk=todayKey(new Date(d.getTime()-i*86400000)); if(st.logs[kk]) streak++; else if(i>0) break; }
  var html='';
  html+='<h1>'+greet+esc(name)+'</h1>';
  html+='<p class="sub">'+esc(line)+'</p>';
  html+='<div class="card solid">';
  if(log){
    html+='<div class="row between"><b>سجل النهارده</b><span class="pill">ألم '+log.pain+'/10</span></div>';
    html+='<div class="row" style="gap:8px;margin-top:8px"><span class="pill">طاقة '+log.energy+'/5</span><span class="pill">نوم '+log.sleep+' س</span><span class="pill">مزاج '+log.mood+'/5</span></div>';
    html+='<button class="btn alt sm" style="width:100%;margin-top:12px" data-action="checkin">تعديل التسجيل</button>';
  }else{
    html+='<h2>سجّلي حالك في أقل من دقيقة</h2><p class="sub">ألم، طاقة، نوم، مزاج — وبس.</p>';
    html+='<button class="btn" data-action="checkin">ابدأي التسجيل</button>';
  }
  if(streak>1) html+='<p class="tiny muted" style="margin:10px 0 0">'+streak+' أيام متتابعة بتسجلي — من غير أي لوم لو غبتي.</p>';
  html+='</div>';

  html+='<div class="tiles">';
  html+=tile('t-sky','فايبروميالجيا','إيه اللي بيحصل في جسمك','#/learn/fm','💡');
  html+=tile('t-violet','أنواع وأنماط','مفيش تصنيف رسمي، بس في زوايا','#/learn/types','🧩');
  html+=tile('t-rose','أعراض خفية','اللي مش باين للناس','#/learn/symptoms','👁');
  html+=tile('t-turq','التحاليل','استبعاد أسباب تانية','#/learn/tests','🧪');
  html+=tile('t-rose','علامات متتجاهلهاش','أعراض محتاجة فحص فورًا','#/learn/redflags','⚠️');
  html+=tile('t-gold','أمراض مناعية','١٤ حالة بشرح مختصر','#/learn/auto','🛡');
  html+=tile('t-navy','المعامل','هنعلن المعامل الشريكة قريب','#/learn/labs','🏥');
  html+='</div>';

  html+='<div class="card tight"><div class="row between"><b>دعم سريع</b><button class="linkbtn" data-action="go" data-to="#/support">كل الأدوات</button></div>'
   + '<div class="grid3" style="margin-top:10px">'
   + '<button class="btn turq sm" data-action="go" data-to="#/support/breath" style="width:100%">نفس</button>'
   + '<button class="btn violet sm" data-action="go" data-to="#/support/ground" style="width:100%">تأريض</button>'
   + '<button class="btn rose sm" data-action="go" data-to="#/support/panic" style="width:100%">نوبة</button>'
   + '</div></div>';
  html+='<p class="disclaim">'+esc(C.disclaimer)+'</p>';
  return html;
}
function tile(cls,t,s,to,ic){
  return '<button class="tile '+cls+'" data-action="go" data-to="'+to+'">'
   + '<span class="ic">'+ic+'</span><span><b>'+esc(t)+'</b><span>'+esc(s)+'</span></span></button>';
}

/* ---------- LEARN ---------- */
function renderLearn(sub){
  if(sub==='fm') return article(C.about.title, C.about.lead, C.about.body.map(function(b){return '<h3>'+esc(b.h)+'</h3><p>'+esc(b.p)+'</p>';}).join(''), C.about.note);
  if(sub==='types'){
    var b=C.types.items.map(function(it){return '<div class="acc-open"><h3>'+esc(it.t)+'</h3><p>'+esc(it.p)+'</p></div>';}).join('');
    return article(C.types.title,C.types.lead,b,C.types.note);
  }
  if(sub==='symptoms'){
    var b2='<h3>الأعراض الظاهرة</h3><ul class="list">'+C.symptomsPage.visible.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'
      +'<h3>الأعراض الخفية</h3><ul class="list">'+C.symptomsPage.hidden.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
    return article(C.symptomsPage.title,C.symptomsPage.lead,b2,C.symptomsPage.note);
  }
  if(sub==='tests'){
    var rows=C.testsPage.items.map(function(x){return '<div class="testrow"><b>'+esc(x.n)+'</b><span>'+esc(x.w)+'</span></div>';}).join('');
    return article(C.testsPage.title,C.testsPage.lead,rows+'<a class="btn alt" style="margin-top:14px" href="#/learn/labs" data-action="go" data-to="#/learn/labs">المعامل</a>',C.testsPage.note);
  }
  if(sub==='redflags') return renderRedFlags();
  if(sub==='auto') return renderAuto();
  if(sub && sub.indexOf('c-')===0){ return renderCondition(sub.slice(2)); }
  if(sub==='labs') return renderLabs();
  var html='<h1>أفهم</h1><p class="sub">المرض بكلام بسيط، من غير تهويل ولا تهوين.</p>';
  html+='<div class="tiles">';
  html+=tile('t-sky','الفايبروميالجيا','إيه اللي بيحصل في جسمك','#/learn/fm','💡');
  html+=tile('t-violet','الأنواع','زوايا وصف الحالة','#/learn/types','🧩');
  html+=tile('t-rose','الأعراض','الظاهرة والخفية','#/learn/symptoms','👁');
  html+=tile('t-turq','التحاليل','اللي بتتطلب وليه','#/learn/tests','🧪');
  html+=tile('t-rose','علامات متتجاهلهاش','أعراض محتاجة فحص فورًا','#/learn/redflags','⚠️');
  html+=tile('t-gold','أمراض مناعية','١٤ حالة','#/learn/auto','🛡');
  html+=tile('t-navy','المعامل','هنعلن المعامل الشريكة قريب','#/learn/labs','🏥');
  html+='</div><p class="disclaim">'+esc(C.disclaimer)+'</p>';
  return html;
}
function article(title, lead, body, note){
  return '<button class="linkbtn" data-action="back">→ رجوع</button>'
   + '<h1>'+esc(title)+'</h1><p class="sub">'+esc(lead)+'</p>'
   + '<div class="card">'+body+'</div>'
   + (note? '<p class="note">'+esc(note)+'</p>':'');
}
function renderRedFlags(){
  var items=C.redflags.items.map(function(it){
    return '<div class="rf"><b>'+esc(it.t)+'</b><p>'+esc(it.w)+'</p></div>';
  }).join('');
  return '<button class="linkbtn" data-action="back">→ رجوع</button>'
   +'<h1>'+esc(C.redflags.title)+'</h1><p class="sub">'+esc(C.redflags.lead)+'</p>'
   +'<div class="card rf-card">'+items+'</div>'
   +'<div class="card emergency"><b>لو أي حاجة من دي حصلت</b><p>'+esc(C.redflags.emergency)+'</p>'
   +'<p class="tiny" style="margin-top:8px"><b>'+esc(C.redflags.disclaimer)+'</b></p>'
   +'<a class="btn rose" href="tel:123">اتصلي بالإسعاف ١٢٣</a></div>'
   +'<p class="note">'+esc(C.redflags.rule)+'</p>';
}

function renderAuto(){
  var items=C.autoimmune.items.map(function(it){
    return '<button class="acc" data-action="go" data-to="#/learn/c-'+it.id+'" style="width:100%;text-align:right"><div style="padding:14px 15px"><b>'+esc(it.n)+'</b><div class="tiny muted">'+esc(it.w)+'</div></div></button>';
  }).join('');
  return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>'+esc(C.autoimmune.title)+'</h1><p class="sub">'+esc(C.autoimmune.lead)+'</p>'+items+'<p class="note">'+esc(C.autoimmune.note)+'</p>';
}
function renderCondition(id){
  var it=null; C.autoimmune.items.forEach(function(x){ if(x.id===id) it=x; });
  if(!it) return '<p class="empty">الصفحة مش موجودة</p>';
  var b='<p>'+esc(it.w)+'</p><h3>التحاليل اللي بتساعد في التشخيص</h3><p>'+esc(it.t)+'</p>';
  return article(it.n,'من الأمراض المناعية اللي ممكن تشبه الفايبروميالجيا في الأعراض',b,'⚠️ تعريفي بس. التشخيص عند الطبيب.');
}
function renderLabs(){
  return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>'+esc(C.labs.title)+'</h1>'
   +'<p class="sub">'+esc(C.labs.lead)+'</p>'
   +'<div class="card center" style="padding:26px 18px"><div style="font-size:38px;line-height:1">🏥</div>'
   +'<h2 style="margin-top:10px">قريبًا</h2><p>'+esc(C.labs.closed)+'</p></div>'
   +'<p class="note">'+esc(C.labs.note)+'</p>';
}

/* ---------- FOOD ---------- */
function renderFood(){
  var locked = !subActive();
  var html='<h1>أكلي</h1><p class="sub">'+esc(C.programIntro)+'</p>';
  html+='<div class="card"><h2>'+esc(C.plate.title)+'</h2><ul class="list">'+C.plate.items.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
  html+='<h3>برنامج ٤ أسابيع</h3>';
  C.weeks.forEach(function(w){
    if(locked){
      html+='<div class="acc locked" data-action="paywall"><span class="wk">أسبوع '+w.n+'</span><b>'+esc(w.title)+'</b>'+lockBadge()+'</div>';
    }else{
      html+='<details class="acc"><summary><span class="wk">أسبوع '+w.n+'</span> '+esc(w.title)+'</summary><div class="body">'
        +'<p><b>'+esc(w.focus)+'</b></p><p>'+esc(w.why)+'</p>'
        +'<h4>التغييرات</h4><ul class="list check">'+w.changes.map(function(c){return '<li>'+esc(c)+'</li>';}).join('')+'</ul>'
        +'<h4>يوم نموذجي</h4>'+Object.keys(w.day).map(function(k){return '<div class="testrow"><b>'+esc(k)+'</b><span>'+esc(w.day[k])+'</span></div>';}).join('')
        +'<h4>عادة الأسبوع</h4><p>'+esc(w.habit)+'</p><h4>لو اليوم صعب</h4><p>'+esc(w.hard)+'</p>'
        +'</div></details>';
    }
  });
  ['flareFood','noCook','outEating'].forEach(function(key){
    var o=C[key];
    if(locked){ html+='<div class="acc locked" data-action="paywall"><b>'+esc(o.title)+'</b>'+lockBadge()+'</div>'; }
    else { html+='<div class="card"><h3>'+esc(o.title)+'</h3>'+(o.intro?'<p class="tiny">'+esc(o.intro)+'</p>':'')+'<ul class="list">'+o.items.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'+(o.avoid?'<p class="note">'+esc(o.avoid)+'</p>':'')+'</div>'; }
  });
  if(locked) html+=payCard();
  html+='<p class="disclaim">'+esc(C.disclaimer)+'</p>';
  return html;
}

/* ---------- SUPPORT ---------- */
function renderSupport(sub,sub2){
  if(sub==='sounds') return soundsView();
  if(sub==='adhkar') return adhkarView(sub2);
  if(sub==='tasbeeh') return tasbeehView();
  if(sub==='games') return gamesView();
  if(sub==='breath') return breathView(sub2);
  if(sub==='ground') return groundView();
  if(sub==='panic') return article(C.panic.title, C.panic.intro, '<ul class="list">'+C.panic.steps.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>', C.panic.warn);
  if(sub==='sleep') return article(C.sleep.title, C.sleep.intro, '<ul class="list check">'+C.sleep.items.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>', '');
  if(sub==='pace') return article(C.pacing.title, C.pacing.intro, '<ul class="list check">'+C.pacing.rules.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>', '');
  var html='<h1>دعمي</h1><p class="sub">أدوات صغيرة بتفرق في اليوم الصعب. دعم بسيط، مش علاج نفسي.</p><div class="tiles">';
  html+=tile('t-turq','أصوات تهدئة','مطر وبحر وضوضاء للنوم','#/support/sounds','🎧');
  html+=tile('t-violet','تدريبات تنفّس','٤-٧-٨ وصندوق وبطني','#/support/breath','🌬');
  html+=tile('t-gold','أذكار ومسبحة','صباح ومساء ووقت الضيق','#/support/adhkar','📿');
  html+=tile('t-rose','ألعاب تهدئة','فقاعات ونقطة ورسم','#/support/games','🫧');
  html+=tile('t-sky','تأريض','٥-٤-٣-٢-١ خطوة خطوة','#/support/ground','🖐');
  html+=tile('t-rose','نوبة قلق','خطوات وقت النوبة','#/support/panic','💗');
  html+=tile('t-sky','النوم','روتين قبل النوم','#/support/sleep','🌙');
  html+=tile('t-gold','ميزانية الطاقة','قفي قبل ما تخلصي','#/support/pace','🔋');
  html+='</div>';
  html+='<div class="card"><h3>'+esc(C.safety.title)+'</h3><ul class="list">'+C.safety.items.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
  return html;
}
var breathTimer=null, breathCycles=0;
function breathView(pid){
  if(!pid){
    var cards=C.breathPatterns.map(function(p){
      return '<button class="acc" data-action="go" data-to="#/support/breath/'+p.id+'" style="width:100%;text-align:right"><div style="padding:14px 15px"><b>'+esc(p.n)+'</b><div class="tiny muted">'+esc(p.d)+'</div></div></button>';
    }).join('');
    return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>تدريبات تنفّس</h1>'
      +'<p class="sub">اختاري نمط، واقعدي ٣ دقايق. مفيش وعد بعلاج، بس التنفس البطيء بيهدي.</p>'
      +cards;
  }
  var pat=null; C.breathPatterns.forEach(function(x){ if(x.id===pid) pat=x; });
  if(!pat) return '<p class="empty">النمط مش موجود</p>';
  return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>'+esc(pat.n)+'</h1><p class="sub">'+esc(pat.d)+'</p>'
   +'<div class="card center"><div class="breath-stage"><div class="breath-orb" id="orb">ابدأي</div></div>'
   +'<div class="timerbig" id="bcount">—</div>'
   +'<p class="tiny muted" id="bcyc">دورات: ٠</p>'
   +'<button class="btn turq" id="bstart" data-pattern="'+pat.id+'" style="margin-top:8px">ابدأي</button>'
   +'<button class="btn alt sm" id="bstop" style="width:100%;margin-top:8px">وقفي</button></div>';
}
function groundView(){
  var steps=C.grounding.steps.map(function(s,i){
    return '<div class="testrow"><b>'+s.n+'</b><span>'+esc(s.label)+' <i class="tiny muted">'+esc(s.hint)+'</i></span></div>';
  }).join('');
  return article('تأريض ٥-٤-٣-٢-١', C.grounding.intro, steps, '');
}

/* ---------- MINE ---------- */
function renderMine(){
  var html='<h1>متابعتي</h1>';
  if(isAdmin()){
    html+='<div class="card solid"><b>إنتي داخلة كمسؤولة</b><p class="tiny muted">لوحة التحكم فيها توليد الأكواد ومتابعة المشتركات.</p><button class="btn violet" data-action="go" data-to="#/admin">لوحة التحكم</button></div>';
  }else if(subActive()){
    var left=Math.ceil((st.auth.exp-Date.now())/86400000);
    html+='<div class="card solid"><span class="pill">✓ مشتركة</span><h2 style="margin-top:8px">'+esc(st.auth.name)+'</h2>'
     +'<p class="tiny muted">الكود: '+esc(st.auth.code)+' — فاضل '+left+' يوم</p>'
     +'<a class="btn alt sm" style="width:100%;margin-top:8px" target="_blank" rel="noopener" href="'+waLink('تم تفعيل الكود '+st.auth.code+' باسم '+st.auth.name)+'">ابعتيلنا تأكيد التفعيل</a></div>';
  }else if(isCustomer()){
    html+='<div class="card"><h2>اشتراكك خلص</h2><p class="sub">جددي الشهر وهنبعتلك كود جديد.</p><a class="btn" href="'+waLink(C.pay.waText)+'" target="_blank" rel="noopener">تجديد على واتساب</a></div>';
  }else{
    html+='<div class="card"><h2>مشتركة بالفعل؟</h2><p class="sub">دخلي اسمك والكود اللي وصلك على واتساب.</p><button class="btn" data-action="open-unlock">دخول بالكود</button></div>';
    html+=payCard();
  }
  html+='<div class="card"><h3>خلاصة أسبوعك</h3>'+weekSummary()+'</div>';
  html+='<div class="card tight"><div class="row between"><span class="tiny muted">دخول المسؤولة</span><button class="linkbtn" data-action="open-admin">دخول</button></div></div>';
  html+='<p class="disclaim">'+esc(C.disclaimer)+'</p>';
  return html;
}
function weekSummary(){
  var rows=[], sum=0, n=0, fl=0;
  for(var i=0;i<7;i++){
    var k=todayKey(new Date(Date.now()-i*86400000));
    var l=st.logs[k];
    if(l){ rows.push('<div class="dayrow"><span class="d">'+fmtDate(k)+'</span><div class="bar pain"><i style="width:'+(l.pain*10)+'%"></i></div><span class="tiny">'+l.pain+'</span></div>'); sum+=l.pain; n++; if(l.flare) fl++; }
  }
  if(!n) return '<p class="empty">لسه مفيش تسجيلات. أول ما تسجلي أسبوع، هتلاقي هنا متوسط الألم وأيام الفلير.</p>';
  return '<div class="grid3" style="margin-bottom:10px"><div class="stat"><b>'+(sum/n).toFixed(1)+'</b><span>متوسط الألم</span></div><div class="stat"><b>'+fl+'</b><span>أيام فلير</span></div><div class="stat"><b>'+n+'</b><span>أيام مسجلة</span></div></div>'+rows;
}

/* ---------- SETTINGS ---------- */
function renderSettings(){
  var cur=(st.settings&&st.settings.theme)||'sky';
  var sw=THEMES.map(function(t){
    return '<button class="swatch" data-action="theme" data-theme="'+t.id+'" aria-pressed="'+(cur===t.id)+'">'
      +'<span class="chip-preview sw-'+t.id+'"></span><span>'+esc(t.n)+'</span></button>';
  }).join('');
  var html='<button class="linkbtn" data-action="back">→ رجوع</button><h1>الإعدادات</h1>';
  html+='<div class="card"><h3 style="margin-top:0">الثيمات</h3><p class="tiny muted">نفس الشكل، ألوان مختلفة. اختيارك بيتحفظ على تليفونك.</p><div class="themes">'+sw+'</div></div>';
  html+='<div class="card tight"><div class="row between"><b>تثبيت التطبيق</b><button class="btn sm" data-action="install">تثبيت</button></div></div>';
  html+='<div class="card"><h3 style="margin-top:0">عن التطبيق</h3><p class="tiny">بلسم تطبيق توعية ودعم ومتابعة. المحتوى مبني على مصادر منشورة: NHS، NICE NG193 (٢٠٢١)، EULAR 2017، ومراجعات منشورة عن التغذية في الفايبروميالجيا.</p>'
    +'<p class="disclaim" style="margin-top:8px">'+esc(C.disclaimer)+'</p></div>';
  html+='<div class="card tight"><div class="row between"><span class="tiny muted">دخول المسؤولة</span><button class="linkbtn" data-action="open-admin">دخول</button></div></div>';
  return html;
}

/* ---------- ADMIN ---------- */
function renderAdmin(){
  if(!isAdmin()){
    return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>دخول المسؤولة</h1>'
     +'<div class="card"><p class="sub">الكود الخاص بيكي إنتي، مش كود عميلة.</p>'
     +'<input type="text" id="adcode" placeholder="ADM-XXXXXX" autocomplete="off" style="margin-bottom:10px">'
     +'<button class="btn violet" data-action="admin-login">دخول</button></div>';
  }
  var used=st.codes.filter(function(c){return c.used;});
  var list=st.codes.slice().reverse().map(function(c){
    return '<div class="coderow"><div><b dir="ltr" style="display:inline-block">'+esc(c.code)+'</b><div class="tiny muted">'+esc(c.label)+' — '+fmtDate(c.date)+'</div></div>'
     +'<div class="row" style="gap:6px">'
     +'<button class="btn sm '+(c.used?'turq':'alt')+'" data-action="toggle-used" data-code="'+esc(c.code)+'">'+(c.used?'مفعّل':'غير مفعّل')+'</button>'
     +'<button class="btn sm alt" data-action="copy" data-code="'+esc(c.code)+'">نسخ</button>'
     +'</div></div>';
  }).join('');
  var html='<button class="linkbtn" data-action="back">→ رجوع</button><h1>لوحة التحكم</h1>';
  html+='<div class="card solid"><h3>توليد كود لعميلة</h3><p class="tiny muted">اكتبي اسمها بالحروف اللاتينية (مثال: SARA). الكود بيطلع مرة واحدة وبيتسجل هنا.</p>'
   +'<input type="text" id="newlabel" placeholder="SARA" dir="ltr" autocapitalize="characters" style="margin-bottom:10px">'
   +'<button class="btn violet" data-action="gen">توليد كود</button>'
   +'<div id="genout" class="tiny" style="margin-top:10px"></div></div>';
  html+='<div class="card"><div class="row between"><h3 style="margin:0">الأكواد ('+st.codes.length+')</h3><button class="linkbtn" data-action="copy-all">نسخ الكل</button></div>'
   +(list||'<p class="empty">مفيش أكواد لسه.</p>')+'</div>';
  html+='<div class="card"><h3>المشتركات ('+used.length+')</h3>'+(used.length? used.map(function(c){return '<div class="tiny">'+esc(c.code)+' — '+esc(c.label)+'</div>';}).join('') : '<p class="empty">لسه محدش فعّل.</p>')+'</div>';
  html+='<p class="note">⚠️ الأكواد محفوظة على التليفون ده بس. لو مسحتي بيانات المتصفح هتضيع — استخدمي «نسخ الكل» واحفظيهم عندك.</p>';
  html+='<div class="card tight"><div class="row between"><span class="tiny muted">كود المسؤولة</span><button class="linkbtn" data-action="admin-out">خروج</button></div></div>';
  return html;
}

/* ---------- check-in sheet ---------- */
function openSheet(html){
  $('#sheet').innerHTML=html;
  $('#sheet-wrap').hidden=false;
  document.body.style.overflow='hidden';
}
function closeSheet(){ $('#sheet-wrap').hidden=true; document.body.style.overflow=''; }
var draft=null;
function checkinSheet(){
  var k=todayKey();
  draft=st.logs[k]? JSON.parse(JSON.stringify(st.logs[k])) : {pain:5,energy:3,sleep:7,mood:3,flare:false,sym:[],note:''};
  openSheet('<div class="sheet-head"><h2>تسجيل النهارده</h2><button class="iconbtn" data-action="close">✕</button></div>'+checkinBody());
}
function checkinBody(){
  var s='';
  s+='<div class="q"><span class="qlabel">الألم دلوقتي</span><div class="scale warm">';
  for(var i=0;i<=10;i++) s+='<button data-action="pain" data-v="'+i+'" aria-pressed="'+(draft.pain===i)+'">'+i+'</button>';
  s+='</div><div class="hint">'+esc(C.painWords[draft.pain])+'</div></div>';
  s+='<div class="q"><span class="qlabel">الطاقة</span><div class="scale">';
  for(var j=1;j<=5;j++) s+='<button data-action="energy" data-v="'+j+'" aria-pressed="'+(draft.energy===j)+'">'+j+'</button>';
  s+='</div></div>';
  s+='<div class="q"><span class="qlabel">نوم امبارح (ساعات)</span><div class="stepper"><button data-action="sleep-" >−</button><div class="bignum" id="sleepv">'+draft.sleep+'</div><button data-action="sleep+">+</button></div></div>';
  s+='<div class="q"><span class="qlabel">المزاج</span><div class="scale">';
  for(var m=1;m<=5;m++) s+='<button data-action="mood" data-v="'+m+'" aria-pressed="'+(draft.mood===m)+'">'+m+'</button>';
  s+='</div></div>';
  s+='<div class="q"><label>أعراض النهارده (اختياري)</label><div class="chips">';
  C.symptoms.forEach(function(sy){ s+='<button class="chip" data-action="sym" data-id="'+sy.id+'" aria-pressed="'+(draft.sym.indexOf(sy.id)>=0)+'">'+esc(sy.label)+'</button>'; });
  s+='</div></div>';
  s+='<div class="q"><label>حاجات لازم تتفحص (لو موجودة)</label><div class="chips redchips">';
  C.redChips.forEach(function(sy){ s+='<button class="chip redchip" data-action="sym" data-id="'+sy.id+'" aria-pressed="'+(draft.sym.indexOf(sy.id)>=0)+'">'+esc(sy.label)+'</button>'; });
  s+='</div></div>';
  s+='<div class="q"><label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="flarechk" '+(draft.flare?'checked':'')+' style="width:22px;height:22px"> النهارده فلير</label></div>';
  s+='<div class="q"><label>ملاحظة</label><textarea id="notev" placeholder="إيه اللي حصل النهارده؟">'+esc(draft.note||'')+'</textarea></div>';
  s+='<button class="btn" data-action="save-log">حفظ</button>';
  return s;
}

/* ---------- red flag rule ---------- */
function redChip(id){
  var f=null;
  (C.redChips||[]).forEach(function(c){ if(c.id===id) f=c; });
  return f;
}
function needsCheck(log){
  if(!log || !log.sym) return false;
  var hit=false;
  log.sym.forEach(function(id){ if(redChip(id)) hit=true; });
  return hit;
}
function redAlert(id){
  var c=redChip(id) || C.redChips[0];
  var urgent=(c.level==='urgent');
  var body='<div class="card emergency" style="margin-top:6px"><b>'+esc(c.head||c.label)+'</b>'
   +'<p>'+esc(c.msg)+'</p>'
   +'<p class="tiny" style="margin-top:8px"><b>'+esc(C.redflags.disclaimer)+'</b></p>'
   +'<a class="btn rose" href="tel:123" style="margin-top:10px">اتصلي بالإسعاف ١٢٣</a>'
   +'<p class="tiny" style="margin-top:10px">'+esc(urgent
      ? 'لو الأعراض خفيفة وبتعدي، اتصلي بدكتورك النهارده واشرحي العَرَض زي ما هو. متستنيش لحد ما يزيد.'
      : 'لو الأعراض بتتكرر، اكتبيها في ورقة وورّيها للدكتور، واطلبي رسم قلب.')+'</p></div>'
   +'<p class="note">'+esc(C.redflags.rule)+'</p>'
   +'<button class="btn alt" data-action="back-checkin">رجوع للتسجيل</button>'
   +'<button class="btn alt" data-action="close" style="margin-top:8px">فهمت</button>';
  openSheet('<div class="sheet-head"><h2>وقفي لحظة</h2><button class="iconbtn" data-action="close">✕</button></div>'+body);
}
function backToCheckin(){
  if(!draft) draft={pain:5,energy:3,sleep:7,mood:3,flare:false,sym:[],note:''};
  openSheet('<div class="sheet-head"><h2>تسجيل النهارده</h2><button class="iconbtn" data-action="close">✕</button></div>'+checkinBody());
}

/* ---------- events ---------- */
function bindView(){
  var bs=$('#bstart');
  if(bs){ bs.onclick=function(){ startBreath(bs.getAttribute('data-pattern')); }; }
  var bst=$('#bstop'); if(bst){ bst.onclick=stopBreath; }
  var vol=$('#vol');
  if(vol){ vol.oninput=function(){ var a=snd(); var v=parseFloat(vol.value); if(a){ a.volume=v; } st.settings=st.settings||{}; st.settings.vol=v; save(); var l=document.getElementById('vlab'); if(l) l.textContent=Math.round(v*100)+'%'; }; }
  if(typeof initGame==='function') initGame();
}
document.addEventListener('click',function(e){
  var el=e.target.closest('[data-action]');
  if(!el) return;
  var a=el.getAttribute('data-action');
  if(a==='go'){ e.preventDefault(); go(el.getAttribute('data-to')); return; }
  if(a==='back'){ e.preventDefault(); history.back(); return; }
  if(a==='checkin'){ checkinSheet(); return; }
  if(a==='close'){ closeSheet(); return; }
  if(a==='pain'||a==='energy'||a==='mood'){ draft[a]=+el.getAttribute('data-v'); $('#sheet').innerHTML='<div class="sheet-head"><h2>تسجيل النهارده</h2><button class="iconbtn" data-action="close">✕</button></div>'+checkinBody(); return; }
  if(a==='sleep+'||a==='sleep-'){ draft.sleep=Math.min(14,Math.max(0,draft.sleep+(a==='sleep+'?0.5:-0.5))); $('#sleepv').textContent=draft.sleep; return; }
  if(a==='sym'){ var id=el.getAttribute('data-id');
    if(redChip(id)){ redAlert(id); return; }
    var i=draft.sym.indexOf(id); if(i>=0) draft.sym.splice(i,1); else draft.sym.push(id); el.setAttribute('aria-pressed', i<0?'true':'false'); return; }
  if(a==='back-checkin'){ backToCheckin(); return; }
  if(a==='save-log'){
    draft.note=($('#notev')||{}).value||'';
    draft.flare=!!($('#flarechk')&&$('#flarechk').checked);
    if(needsCheck(draft)){ var bad=null; draft.sym.forEach(function(x){ if(redChip(x)) bad=x; }); redAlert(bad); return; }
    st.logs[todayKey()]=draft; save(); closeSheet(); toast('اتسجل ✓');
    render(); return;
  }
  if(a==='theme'){ st.settings=st.settings||{}; st.settings.theme=el.getAttribute('data-theme'); save(); applyTheme(st.settings.theme); render(); return; }
  if(a==='install'){ doInstall(); return; }
  if(a==='snd'){ var sid=el.getAttribute('data-id'); if(curSound && curSound.id===sid){ stopSound(); } else { playSound(sid); } go('#/support/sounds'); return; }
  if(a==='snd-stop'){ stopSound(); go('#/support/sounds'); return; }
  if(a==='sleeptimer'){ setSleep(parseInt(el.getAttribute('data-min'),10)||0); toast('اتظبط المؤقت'); go('#/support/sounds'); return; }
  if(a==='dhikr'){ var gg=el.getAttribute('data-g'), idx=+el.getAttribute('data-i'); var pr=adhkarProg(gg); pr[idx]=(pr[idx]||0)+1; save(); if(navigator.vibrate) try{navigator.vibrate(12);}catch(e3){} render(); return; }
  if(a==='ts-tap'){ var tt=tasbeehState(); tt.count++; tt.total++; save(); if(navigator.vibrate) try{navigator.vibrate(12);}catch(e4){} render(); return; }
  if(a==='ts-reset'){ var t2=tasbeehState(); t2.count=0; save(); render(); return; }
  if(a==='ts-dhikr'){ var t3=tasbeehState(); t3.dhikr=+el.getAttribute('data-i'); save(); render(); return; }
  if(a==='ts-target'){ var t4=tasbeehState(); t4.target=+el.getAttribute('data-n'); save(); render(); return; }
  if(a==='drw-color'){ if(window.__drw) window.__drw.ctx.strokeStyle=el.getAttribute('data-c'); return; }
  if(a==='drw-clear'){ if(window.__drw){ var dd=window.__drw; dd.ctx.clearRect(0,0,dd.W,dd.H); } return; }
  if(a==='paywall'){ go('#/mine'); return; }
  if(a==='open-unlock'){ unlockSheet(); return; }
  if(a==='open-admin'){ go('#/admin'); return; }
  if(a==='admin-login'){
    var v=($('#adcode')||{}).value||'';
    if(v.trim().toUpperCase()===adminCode().toUpperCase()){ st.auth={role:'admin',at:Date.now()}; save(); toast('أهلاً'); render(); }
    else toast('الكود غلط');
    return;
  }
  if(a==='admin-out'){ st.auth=null; save(); go('#/mine'); return; }
  if(a==='gen'){
    var label=($('#newlabel')||{}).value||'';
    makeCode(label).then(function(code){
      st.codes.push({code:code,label:label.toUpperCase().replace(/[^A-Z0-9]/g,''),date:todayKey(),used:false});
      save(); render();
      var out=$('#genout'); if(out){ out.innerHTML='الكود: <b dir="ltr" style="display:inline-block">'+esc(code)+'</b>'; }
      copyText(code);
    },function(err){ toast(err.message||'الاسم مش مناسب'); });
    return;
  }
  if(a==='toggle-used'){ var c=el.getAttribute('data-code'); st.codes.forEach(function(x){ if(x.code===c){ x.used=!x.used; x.usedAt=x.used?todayKey():null; } }); save(); render(); return; }
  if(a==='copy'){ copyText(el.getAttribute('data-code')); return; }
  if(a==='copy-all'){ copyText(st.codes.map(function(c){return c.code+' — '+c.label;}).join('\n')); return; }
});
function unlockSheet(){
  openSheet('<div class="sheet-head"><h2>دخول بالكود</h2><button class="iconbtn" data-action="close">✕</button></div>'
   +'<div class="q"><label>اسمك</label><input type="text" id="uname" placeholder="اسمك"></div>'
   +'<div class="q"><label>الكود</label><input type="text" id="ucode" dir="ltr" placeholder="BSM-XXXX-XXXX" autocapitalize="characters"></div>'
   +'<button class="btn" id="unlockbtn">افتحي متابعتي</button>'
   +'<p class="tiny muted" style="margin-top:10px">الكود بيوصلك على واتساب بعد تحويل الاشتراك.</p>');
  $('#unlockbtn').onclick=function(){
    var n=($('#uname')||{}).value||''; var c=($('#ucode')||{}).value||'';
    if(!n.trim()){ toast('اكتبي اسمك'); return; }
    unlock(n.trim(),c).then(function(r){
      if(r.ok){ closeSheet(); toast('اتفتح ✓'); go('#/mine'); }
      else toast(r.msg);
    });
  };
}
var bTimer=null;
function startBreath(pid){
  stopBreath();
  var pat=null; C.breathPatterns.forEach(function(x){ if(x.id===pid) pat=x; });
  if(!pat) pat=C.breathPatterns[0];
  var phases=pat.phases, i=0, left=phases[0].s;
  breathCycles=0;
  var orb=$('#orb'), cnt=$('#bcount'), cyc=$('#bcyc');
  function tick(){
    var ph=phases[i];
    if(orb){ orb.className='breath-orb '+ph.k; orb.textContent=ph.l; }
    if(cnt) cnt.textContent=left;
    if(left<=0){
      i=(i+1)%phases.length;
      if(i===0){ breathCycles++; if(cyc) cyc.textContent='دورات: '+breathCycles; if(navigator.vibrate) try{navigator.vibrate(30);}catch(e){} }
      left=phases[i].s;
    } else left--;
  }
  tick();
  breathTimer=setInterval(tick,1000);
}
function stopBreath(){ if(breathTimer){ clearInterval(breathTimer); breathTimer=null; } var o=$('#orb'); if(o){ o.className='breath-orb'; o.textContent='ابدأي'; } var c=$('#bcount'); if(c) c.textContent='—'; }


/* ---------- audio engine ---------- */
var sndEl=null, sleepTimer=null, sleepEnds=0, curSound=null;
function snd(){ if(!sndEl) sndEl=document.getElementById('snd'); return sndEl; }
function playSound(id){
  var item=null; C.sounds.items.forEach(function(x){ if(x.id===id) item=x; });
  if(!item) return;
  var a=snd(); if(!a) return;
  a.src=item.f; a.loop=true;
  a.volume=(st.settings&&st.settings.vol!=null)? st.settings.vol : 0.6;
  curSound=item; onPlaying(item);
  var pr=a.play();
  if(pr&&pr.then){ pr.then(function(){ if(location.hash.indexOf('support/sounds')>=0) render(); },function(){ curSound=null; updateMini(); toast('المتصفح منع التشغيل، دوسي تاني'); }); }
  else { if(location.hash.indexOf('support/sounds')>=0) render(); }
}
function onPlaying(item){
  curSound=item; st.settings=st.settings||{}; st.settings.sound=item.id; save();
  if('mediaSession' in navigator && window.MediaMetadata){ try{ navigator.mediaSession.metadata=new MediaMetadata({title:item.n, artist:'بلسم', album:'أصوات تهدئة'}); }catch(e){} }
  updateMini();
}
function stopSound(){
  var a=snd(); if(a){ try{ a.pause(); }catch(e){} a.removeAttribute('src'); try{ a.load(); }catch(e){} }
  curSound=null; clearSleep(); updateMini();
}
function keepTimerVisible(){
  var tc=document.getElementById('timercard'), m=document.getElementById('mini');
  if(!tc||!m||m.hidden) return;
  var mt=m.getBoundingClientRect().top, r=tc.getBoundingClientRect();
  if(r.bottom>mt-10){ try{ tc.scrollIntoView({block:'center',behavior:'smooth'}); }catch(e){ tc.scrollIntoView(); } }
}
function setSleep(min){
  clearSleep();
  if(!min){ updateMini(); return; }
  sleepEnds=Date.now()+min*60000;
  sleepTimer=setInterval(function(){
    var left=Math.ceil((sleepEnds-Date.now())/1000);
    if(left<=0){ stopSound(); toast('خلص وقت النوم'); }
    updateMini();
  },1000);
  updateMini();
}
function clearSleep(){ if(sleepTimer){ clearInterval(sleepTimer); sleepTimer=null; } sleepEnds=0; }
function updateMini(){
  var m=document.getElementById('mini'); if(!m) return;
  if(!curSound){ m.hidden=true; m.innerHTML=''; document.body.classList.remove('has-mini'); return; }
  m.hidden=false; document.body.classList.add('has-mini');
  var extra='';
  if(sleepEnds){ var l=Math.max(0,Math.ceil((sleepEnds-Date.now())/1000)); extra='<span class="mtimer">'+Math.floor(l/60)+':'+String(l%60).padStart(2,'0')+'</span>'; }
  m.innerHTML='<span class="mname">'+esc(curSound.n)+'</span>'+extra+'<button class="mstop" data-action="snd-stop">إيقاف</button>';
}

/* ---------- sounds ---------- */
function soundsView(){
  var vol=(st.settings&&st.settings.vol!=null)? st.settings.vol : 0.6;
  var tiles=C.sounds.items.map(function(it){
    var on=curSound && curSound.id===it.id;
    return '<button class="snd-tile'+(on?' on':'')+'" data-action="snd" data-id="'+it.id+'"><span class="sic">'+(on?'❚❚':'▶')+'</span><b>'+esc(it.n)+'</b></button>';
  }).join('');
  var timers=C.sounds.timers.map(function(t){ return '<button class="chip" data-action="sleeptimer" data-min="'+t+'">'+t+' دقيقة</button>'; }).join('');
  return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>أصوات تهدئة</h1>'
   +'<p class="sub">'+esc(C.sounds.lead)+'</p>'
   +'<div class="sndgrid">'+tiles+'</div>'
   +'<div class="card"><div class="row between"><b>مستوى الصوت</b><span class="tiny muted" id="vlab">'+Math.round(vol*100)+'%</span></div>'
   +'<input id="vol" type="range" min="0" max="1" step="0.05" value="'+vol+'" class="rng"></div>'
   +'<div class="card" id="timercard"><b>مؤقّت النوم</b><div class="chips" style="margin-top:8px">'+timers
   +'<button class="chip" data-action="sleeptimer" data-min="0">إلغاء</button></div>'
   +'<p class="tiny muted" style="margin-top:8px">'+esc(C.sounds.note)+'</p></div>';
}

/* ---------- adhkar ---------- */
function adhkarProg(gid){
  st.adhkar=st.adhkar||{};
  var k=todayKey(); st.adhkar[k]=st.adhkar[k]||{};
  st.adhkar[k][gid]=st.adhkar[k][gid]||[];
  return st.adhkar[k][gid];
}
function adhkarView(gid){
  if(!gid){
    var cards=C.adhkar.groups.map(function(g){
      var prog=adhkarProg(g.id), done=0;
      g.items.forEach(function(it,i){ if((prog[i]||0)>=it.c) done++; });
      return '<button class="acc" data-action="go" data-to="#/support/adhkar/'+g.id+'" style="width:100%;text-align:right"><div style="padding:14px 15px"><b>'+esc(g.n)+'</b><div class="tiny muted">'+done+' من '+g.items.length+' خلصوا</div></div></button>';
    }).join('');
    return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>أذكار ومسبحة</h1>'
     +'<p class="sub">'+esc(C.adhkar.lead)+'</p>'+cards
     +'<button class="btn violet" style="margin-top:6px" data-action="go" data-to="#/support/tasbeeh">افتحي المسبحة</button>';
  }
  var g=null; C.adhkar.groups.forEach(function(x){ if(x.id===gid) g=x; });
  if(!g) return '<p class="empty">المجموعة مش موجودة</p>';
  var prog=adhkarProg(g.id);
  var items=g.items.map(function(it,i){
    var c=prog[i]||0, done=c>=it.c;
    return '<div class="dhikr'+(done?' done':'')+'"><p class="dt">'+esc(it.t)+'</p>'
      +'<div class="row between"><span class="tiny muted">'+esc(it.s)+'</span>'
      +'<button class="taps" data-action="dhikr" data-g="'+g.id+'" data-i="'+i+'">'+(done?'✓':'+')+' '+c+'/'+it.c+'</button></div></div>';
  }).join('');
  return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>'+esc(g.n)+'</h1>'
   +'<p class="sub">دوسي على العدّاد مع كل ذكر. التقدم بيتصفّر كل يوم.</p>'
   +'<div class="card">'+items+'</div>';
}

/* ---------- tasbeeh ---------- */
function tasbeehState(){
  st.tasbeeh=st.tasbeeh||{};
  var k=todayKey();
  if(st.tasbeeh.date!==k){ st.tasbeeh={date:k, count:0, total:st.tasbeeh.total||0, dhikr:st.tasbeeh.dhikr||0, target:st.tasbeeh.target||33}; }
  return st.tasbeeh;
}
function tasbeehView(){
  var t=tasbeehState();
  var dhikrs=C.adhkar.tasbeeh.map(function(d,i){ return '<button class="chip" data-action="ts-dhikr" data-i="'+i+'" aria-pressed="'+(t.dhikr===i)+'">'+esc(d.t)+'</button>'; }).join('');
  var targets=[33,100,0].map(function(n){ return '<button class="chip" data-action="ts-target" data-n="'+n+'" aria-pressed="'+(t.target===n)+'">'+(n?n:'حر')+'</button>'; }).join('');
  var pct=t.target? Math.min(100,Math.round(t.count/t.target*100)) : 0;
  return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>المسبحة</h1>'
   +'<p class="sub">'+esc(C.adhkar.tasbeeh[t.dhikr].t)+'</p>'
   +'<div class="card center"><div class="tsring" style="background:conic-gradient(var(--sky) '+(pct*3.6)+'deg, var(--tint) '+(pct*3.6)+'deg)"><div class="tsinner" id="tsc">'+t.count+'</div></div>'
   +'<p class="tiny muted">'+(t.target? ('الهدف '+t.target+' — '+pct+'%') : 'من غير هدف')+'</p>'
   +'<button class="btn turq" data-action="ts-tap" style="margin-top:10px">سبّحي</button>'
   +'<div class="row" style="gap:8px;margin-top:10px"><button class="btn alt sm" style="flex:1" data-action="ts-reset">تصفير</button>'
   +'<span class="pill">النهارده: '+t.total+'</span></div></div>'
   +'<div class="card"><b>الذكر</b><div class="chips" style="margin-top:8px">'+dhikrs+'</div>'
   +'<b style="display:block;margin-top:12px">الهدف</b><div class="chips" style="margin-top:8px">'+targets+'</div></div>';
}

/* ---------- games ---------- */
function gamesView(){
  var cards=C.games.map(function(g){
    return '<button class="acc" data-action="go" data-to="#/game/'+g.id+'" style="width:100%;text-align:right"><div style="padding:14px 15px"><b>'+esc(g.n)+'</b><div class="tiny muted">'+esc(g.d)+'</div></div></button>';
  }).join('');
  return '<button class="linkbtn" data-action="back">→ رجوع</button><h1>ألعاب تهدئة</h1>'
   +'<p class="sub">حاجات بسيطة تشغلي بيها إيدك وعقلك لما النوبة تيجي.</p>'+cards;
}
function renderGame(id){
  var back='<button class="linkbtn" data-action="back">→ رجوع</button>';
  if(id==='circle'){
    return back+'<h1>تنفّسي مع الدايرة</h1><p class="sub">خليكي مع الدايرة وهي بتكبر وتصغر، ٤–٧–٨.</p>'
     +'<div class="card center"><div class="breath-stage"><div class="breath-orb" id="orb">ابدأي</div></div>'
     +'<div class="timerbig" id="bcount">—</div><p class="tiny muted" id="bcyc">دورات: ٠</p>'
     +'<button class="btn turq" id="bstart" data-pattern="478" style="margin-top:8px">ابدأي</button>'
     +'<button class="btn alt sm" id="bstop" style="width:100%;margin-top:8px">وقفي</button></div>';
  }
  if(id==='draw'){
    var cols=[cssv('--sky','#2f9ecf'),cssv('--turq','#2fb9a3'),cssv('--violet','#7a68d8'),cssv('--rose','#e2728f'),cssv('--gold','#d7a54a'),cssv('--navy','#10344d')];
    return back+'<h1>رسم حر</h1><p class="sub">مفيش قواعد. حرّكي صباعك وخلاص.</p>'
     +'<canvas id="cv" class="cv drawcv"></canvas>'
     +'<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">'
     +cols.map(function(c){ return '<button class="swatchdot" data-action="drw-color" data-c="'+c+'" style="background:'+c+'"></button>'; }).join('')
     +'<button class="btn alt sm" data-action="drw-clear" style="margin-right:auto">مسح</button></div>';
  }
  if(id==='bubbles'){
    return back+'<h1>فرقعة فقاعات</h1><p class="sub">دوسي على الفقاعة تشوفها بتفرقع.</p>'
     +'<canvas id="cv" class="cv"></canvas><p class="center pill" id="score">٠</p>';
  }
  if(id==='dot'){
    return back+'<h1>تتبّع النقطة</h1><p class="sub">حطي صباعك على النقطة وسيبه معاها.</p>'
     +'<canvas id="cv" class="cv"></canvas><p class="center pill" id="score">٠ ثانية</p>';
  }
  if(id==='rain'){
    return back+'<h1>مطر تظبطيه</h1><p class="sub">زوّدي المطر وقلّليه، والصوت بيمشي معاه.</p>'
     +'<canvas id="cv" class="cv"></canvas>'
     +'<div class="card"><div class="row between"><b>شدة المطر</b><span class="tiny muted" id="rlab">٥٠%</span></div>'
     +'<input id="rainint" type="range" min="0" max="1" step="0.05" value="0.5" class="rng">'
     +'<p class="tiny muted" style="margin-top:6px">حرّكي الشريط أو دوسي على الشاشة عشان يبدأ الصوت.</p></div>';
  }
  return '<p class="empty">اللعبة مش موجودة</p>';
}
var gLoop=null;
function stopGame(){ if(gLoop){ cancelAnimationFrame(gLoop); gLoop=null; } }
function fitCv(cv){
  var dpr=window.devicePixelRatio||1;
  var w=cv.clientWidth||320, h=cv.clientHeight||280;
  cv.width=w*dpr; cv.height=h*dpr;
  var ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx:ctx,w:w,h:h};
}
function initGame(){
  var id=(location.hash||'').split('/')[2];
  var cv=document.getElementById('cv');
  if(!cv){ if(id==='rain'){ var ri0=document.getElementById('rainint'); if(!curSound) playSound('rain'); } return; }
  if(id==='bubbles') return gameBubbles(cv);
  if(id==='dot') return gameDot(cv);
  if(id==='draw') return gameDraw(cv);
  if(id==='rain') return gameRain(cv);
}
function gameBubbles(cv){
  var f=fitCv(cv), ctx=f.ctx, W=f.w, H=f.h, bs=[], score=0;
  var sc=document.getElementById('score');
  var pal=[cssv('--sky','#2f9ecf'),cssv('--turq','#2fb9a3'),cssv('--violet','#7a68d8')];
  function spawn(){ bs.push({x:Math.random()*W, y:H+30, r:14+Math.random()*22, v:0.5+Math.random()*1.1, c:pal[Math.floor(Math.random()*pal.length)]}); }
  for(var i=0;i<7;i++){ spawn(); bs[i].y=Math.random()*H; }
  function draw(){
    ctx.clearRect(0,0,W,H);
    bs.forEach(function(b){
      b.y-=b.v;
      if(b.y< -40){ b.y=H+30; b.x=Math.random()*W; }
      var g=ctx.createRadialGradient(b.x-b.r*0.3,b.y-b.r*0.3,2,b.x,b.y,b.r);
      g.addColorStop(0,'rgba(255,255,255,.9)'); g.addColorStop(1,b.c);
      ctx.globalAlpha=.6; ctx.fillStyle=g; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,7); ctx.fill();
      ctx.globalAlpha=.7; ctx.strokeStyle=cssv('--card-2','rgba(255,255,255,.7)'); ctx.stroke(); ctx.globalAlpha=1;
    });
    gLoop=requestAnimationFrame(draw);
  }
  cv.addEventListener('pointerdown',function(e){
    var r=cv.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
    for(var i=bs.length-1;i>=0;i--){ var b=bs[i]; if(Math.hypot(b.x-x,b.y-y)<b.r+8){ bs.splice(i,1); spawn(); score++; if(sc) sc.textContent=score; if(navigator.vibrate) try{navigator.vibrate(15);}catch(e2){} break; } }
  });
  draw();
}
function gameDot(cv){
  var f=fitCv(cv), ctx=f.ctx, W=f.w, H=f.h, t=0, on=0, last=performance.now();
  var sc=document.getElementById('score');
  var px=0, py=0, has=false;
  cv.addEventListener('pointermove',function(e){ var r=cv.getBoundingClientRect(); px=e.clientX-r.left; py=e.clientY-r.top; has=true; });
  cv.addEventListener('pointerdown',function(e){ var r=cv.getBoundingClientRect(); px=e.clientX-r.left; py=e.clientY-r.top; has=true; });
  cv.addEventListener('pointerleave',function(){ has=false; });
  function draw(now){
    var dt=(now-last)/1000; last=now; t+=dt*0.7;
    var x=W/2+Math.sin(t)*W*0.32, y=H/2+Math.sin(t*1.6)*H*0.28;
    if(has && Math.hypot(x-px,y-py)<46){ on+=dt; if(sc) sc.textContent=on.toFixed(0)+' ثانية'; }
    ctx.clearRect(0,0,W,H);
    ctx.globalAlpha=1; ctx.beginPath(); ctx.arc(x,y,16,0,7); ctx.fillStyle=cssv('--violet','#7a68d8'); ctx.fill();
    ctx.globalAlpha=.4; ctx.beginPath(); ctx.arc(x,y,30,0,7); ctx.strokeStyle=cssv('--violet','#7a68d8'); ctx.stroke();
    if(has){ ctx.globalAlpha=.55; ctx.beginPath(); ctx.arc(px,py,10,0,7); ctx.fillStyle=cssv('--sky','#2f9ecf'); ctx.fill(); }
    ctx.globalAlpha=1;
    gLoop=requestAnimationFrame(draw);
  }
  gLoop=requestAnimationFrame(draw);
}
function gameDraw(cv){
  var f=fitCv(cv), ctx=f.ctx, W=f.w, H=f.h;
  ctx.lineCap='round'; ctx.lineJoin='round'; ctx.lineWidth=4; ctx.strokeStyle=cssv('--sky','#2f9ecf');
  var down=false, lx=0, ly=0;
  cv.addEventListener('pointerdown',function(e){ down=true; var r=cv.getBoundingClientRect(); lx=e.clientX-r.left; ly=e.clientY-r.top; });
  cv.addEventListener('pointerup',function(){ down=false; });
  cv.addEventListener('pointerleave',function(){ down=false; });
  cv.addEventListener('pointermove',function(e){
    if(!down) return; var r=cv.getBoundingClientRect();
    var x=e.clientX-r.left, y=e.clientY-r.top;
    ctx.beginPath(); ctx.moveTo(lx,ly); ctx.lineTo(x,y); ctx.stroke(); lx=x; ly=y;
  });
  window.__drw={ctx:ctx,W:W,H:H};
}
function gameRain(cv){
  var f=fitCv(cv), ctx=f.ctx, W=f.w, H=f.h, drops=[], intensity=0.5;
  var ri=document.getElementById('rainint');
  if(ri){ ri.oninput=function(){ intensity=parseFloat(ri.value); var l=document.getElementById('rlab'); if(l) l.textContent=Math.round(intensity*100)+'%'; if(curSound&&curSound.id==='rain'){ var a=snd(); if(a) a.volume=intensity; } }; }
  var started=false;
  function ensure(){
    if(started) return; started=true;
    if(!curSound || curSound.id!=='rain'){ playSound('rain'); }
    var a=snd(); if(a) a.volume=intensity;
  }
  cv.addEventListener('pointerdown', ensure);
  if(ri){ ri.addEventListener('pointerdown', ensure); ri.addEventListener('input', ensure); }
  for(var i=0;i<120;i++){ drops.push({x:Math.random()*W,y:Math.random()*H,l:8+Math.random()*16,v:2+Math.random()*4}); }
  function draw(){
    ctx.clearRect(0,0,W,H);
    var n=Math.round(drops.length*intensity);
    ctx.strokeStyle='rgba(90,160,210,.55)'; ctx.lineWidth=1.5;
    for(var i=0;i<n;i++){ var d=drops[i]; d.y+=d.v; if(d.y>H){ d.y=-10; d.x=Math.random()*W; }
      ctx.beginPath(); ctx.moveTo(d.x,d.y); ctx.lineTo(d.x,d.y-d.l); ctx.stroke(); }
    gLoop=requestAnimationFrame(draw);
  }
  draw();
}

/* ---------- motiv ---------- */
var motivTimer=null, motivShown=0;
function startMotiv(){
  if(motivTimer) return;
  motivTimer=setInterval(function(){
    if(document.hidden || motivShown>=3) return;
    motivShown++; showMotiv();
  }, 10*60000);
}
function showMotiv(){
  var el=document.getElementById('motiv'); if(!el) return;
  el.textContent=C.lines[Math.floor(Math.random()*C.lines.length)];
  el.hidden=false; requestAnimationFrame(function(){ el.classList.add('show'); });
  setTimeout(function(){ el.classList.remove('show'); setTimeout(function(){ el.hidden=true; },400); }, 9000);
}

/* ---------- install ---------- */
var deferredPrompt=null;
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault(); deferredPrompt=e;
  var b=$('#btn-install-top'); if(b) b.hidden=false;
});
window.addEventListener('appinstalled',function(){ var b=$('#btn-install-top'); if(b) b.hidden=true; });
function doInstall(){
  if(deferredPrompt){ deferredPrompt.prompt(); deferredPrompt=null; return; }
  openSheet('<div class="sheet-head"><h2>تثبيت التطبيق</h2><button class="iconbtn" data-action="close">✕</button></div>'
   +'<div class="q"><p><b>على أندرويد (كروم):</b> من القائمة (⋮) اختاري «إضافة إلى الشاشة الرئيسية».</p>'
   +'<p><b>على آيفون (سفاري):</b> زرار المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية».</p>'
   +'<p class="tiny muted">لو فتحتي اللينك جوه انستجرام أو فيسبوك، التثبيت مش هيشتغل — افتحيه في كروم أو سفاري.</p>'
   +'<a class="btn turq" style="margin-top:6px" href="https://doctornoun.github.io/balsam/balsam.apk">تنزيل نسخة أندرويد (APK)</a>'
   +'<p class="tiny muted" style="margin-top:8px">نسخة الأندرويد محتاجة إنترنت أول مرة، وبتفتح نفس التطبيق.</p></div>');
}

/* ---------- boot ---------- */
document.addEventListener('DOMContentLoaded',function(){
  $('#btn-install-top').onclick=doInstall;
  $('#btn-settings').onclick=function(){ go('#/settings'); };
  $$('.tabbar button').forEach(function(b){ b.onclick=function(){ go('#/'+b.getAttribute('data-view')); }; });
  applyTheme((st.settings&&st.settings.theme)||'sky');
  startMotiv();
  updateMini();
  if(location.search.indexOf('debug=1')>=0){ window.__motiv=showMotiv; }
  window.addEventListener('hashchange',render);
  render();
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(function(){}); }
});
})();
