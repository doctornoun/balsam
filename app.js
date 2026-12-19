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
function gateOpen(k){ return !!(window.BalsamAuth && BalsamAuth.hasGate && BalsamAuth.hasGate(k)); }
function subActive(){ return gateOpen('followup') || (isCustomer() && st.auth.exp && Date.now() < st.auth.exp); }
function nutritionOpen(){ return gateOpen('nutrition') || gateOpen('followup') || subActive(); }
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
  else if(view==='follow'){ html=renderFollow(); }
  else if(view==='move'){ html=renderMove(); }
  else if(view==='nutrition'){ html=renderNutrition(); }
  else if(view==='show'){ html=renderShow(); }
  else if(view==='notes'){ html=renderNotes(); }
  else if(view==='remind'){ html=renderRemind(); }
  else if(view==='comfort'){ html=renderComfort(); }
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
  selIdx=0; paintSel(false);
  var mm=document.getElementById('mini');
  if(mm && !mm.hidden && location.hash.indexOf('support/sounds')>=0){ setTimeout(keepTimerVisible,150); }
}


/* ---------- أيقونات SVG ---------- */
var ICONS={
  play:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.6v12.8L19 12z"/></svg>',
  hands:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 13V6.5a1.5 1.5 0 0 1 3 0V12"/><path d="M10 11V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M13 12V7a1.5 1.5 0 0 1 3 0v6"/><path d="M16 11.5V9a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1.6a5 5 0 0 1-4.2-2.3L4 15.2a1.6 1.6 0 0 1 2.4-2.1l1.6 1.6"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-9.4A3.9 3.9 0 0 1 12 7a3.9 3.9 0 0 1 7 3.6c0 5-7 9.4-7 9.4z"/></svg>',
  note:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h5"/></svg>',
  bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15V10a6 6 0 1 0-12 0v5l-1.6 2.4h15.2z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
  leaf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14 1 9-4 15-11 15"/><path d="M5 19c3-5 6-7 10-8"/></svg>',
  bowl:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18"/><path d="M4.5 12a7.5 7.5 0 0 0 15 0"/><path d="M9 8c0-1.5 1-2.5 3-3"/></svg>',
  bulb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17h6"/><path d="M10 20h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V17h7v-3.1A6 6 0 0 0 12 3z"/></svg>',
  grid:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>',
  eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
  flask:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6L5.5 18a2 2 0 0 0 1.8 3h9.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7.5 15h9"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 3 20h18z"/><path d="M12 10v4.5"/><path d="M12 17.5h.01"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v6c0 4.5 3 7.7 7 9 4-1.3 7-4.5 7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  building:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V6l7-3 7 3v15"/><path d="M9 21v-5h6v5"/><path d="M9 9h.01M12 9h.01M15 9h.01M9 12h.01M12 12h.01M15 12h.01"/></svg>',
  headphones:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="2.5" y="14" width="4.5" height="6" rx="2"/><rect x="17" y="14" width="4.5" height="6" rx="2"/></svg>',
  wind:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h9a3 3 0 1 0-3-3"/><path d="M3 12h13a3 3 0 1 1-3 3"/><path d="M3 16h6"/></svg>',
  beads:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="4" r="1.6"/><circle cx="18" cy="7" r="1.3"/><circle cx="20" cy="13" r="1.3"/><circle cx="17" cy="18" r="1.3"/><circle cx="10" cy="20" r="1.3"/><circle cx="5" cy="17" r="1.3"/><circle cx="4" cy="11" r="1.3"/><circle cx="7" cy="6" r="1.3"/></svg>',
  bubbles:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="4.2"/><circle cx="17" cy="15" r="3"/><circle cx="8" cy="18" r="2"/></svg>',
  hand:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 11V6a1.5 1.5 0 0 1 3 0v5"/><path d="M11 11V5a1.5 1.5 0 0 1 3 0v6"/><path d="M14 11V7a1.5 1.5 0 0 1 3 0v7a6 6 0 0 1-6 6h-1a4 4 0 0 1-3.3-1.7L4 14.6a1.6 1.6 0 0 1 2.4-2l1.6 1.6"/></svg>',
  moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
  battery:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="16" height="10" rx="3"/><path d="M21 10.5v3"/><path d="M6 11v2M9.5 11v2"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M7.5 15l3.5-4 3 2.5 4.5-6"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6 1.3A3.5 3.5 0 0 1 17 18z"/></svg>'
};
var EMO={'🔒':'lock','🎬':'play','🤝':'hands','🫶':'heart','📝':'note','⏰':'bell','🌿':'leaf','🍽':'bowl','💡':'bulb','🧩':'grid','👁':'eye','🧪':'flask','⚠️':'alert','🛡':'shield','🏥':'building','🎧':'headphones','🌬':'wind','📿':'beads','🫧':'bubbles','🖐':'hand','💗':'heart','🌙':'moon','🔋':'battery','📈':'chart','💭':'cloud'};
function iconHtml(k){ var key=EMO[k]||k; return ICONS[key]||('<span>'+k+'</span>'); }

/* ---------- shared bits ---------- */
function payCard(){
  return '<div class="card pay">'
   + '<div class="pill">🔒 محتوى ومتابعة للمشتركين</div>'
   + '<h2 style="margin-top:10px">'+esc(C.pay.offer)+'</h2>'
   + '<div class="price"><b>'+esc(C.pay.price)+'</b><span>'+esc(C.pay.per)+'</span><s>'+esc(C.pay.old)+'</s></div>'
   + '<div class="gal-label">الاشتراك شامل</div>'
   + '<ul class="list check">'+(C.pay.includes||[]).map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'
   + '<p class="sustain">✦ '+esc(C.pay.sustain||'دعم ومتابعة مستمرة')+'</p>'
   + '<a class="btn" href="'+waLink(C.pay.waText)+'" target="_blank" rel="noopener">اشترك على واتساب</a>'
   + '<button class="btn alt sm" style="width:100%;margin-top:10px" data-action="open-unlock">عندي كود بالفعل</button>'
   + '<p class="tiny muted" style="margin-top:10px">الكود بيوصلك من فريق نوفا ويلنس على واتساب بعد الاشتراك، وبيتقفل على أول موبايل يفعّله.</p>'
   + '</div>';
}
function waLink(text){ return 'https://wa.me/'+WA+'?text='+encodeURIComponent(text); }
function lockBadge(){ return '<span class="lock">'+iconHtml('lock')+'</span>'; }

/* ---------- TODAY ---------- */
function installBanner(){
  var standalone=false;
  try{ standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone; }catch(e){}
  if(standalone) return '';
  return '<div class="card art installbanner">'
   + '<div class="gal-label">خطوة أولى</div>'
   + '<h2>ثبّتي بلسم على موبايلك</h2>'
   + '<p class="sub">زرار واحد، والتطبيق يبقى على الشاشة الرئيسية زي أي تطبيق.</p>'
   + '<button class="btn" data-action="install">تثبيت التطبيق</button>'
   + '</div>';
}
function subBanner(){
  var msg='عايزة أشترك في المتابعة التوعوية من بلسم والمساندة النفسية — خصم ٥٠٪ بـ٢٥٠ جنيه، وعايزة أتواصل مع الفريق.';
  return '<div class="card art subbanner">'
   + '<div class="gal-label">عرض الاشتراك</div>'
   + '<h2>الاشتراك في المتابعة التوعوية من بلسم والمساندة النفسية</h2>'
   + '<div class="subprice"><b>250</b><span>جنيه للاشتراك</span><s>500</s><i>خصم <bdi dir="ltr">50%</bdi></i></div>'
   + '<p class="sub">اضغطي للتحويل على واتساب عشان تتواصلي مع فريقنا.</p>'
   + '<a class="btn wa" href="'+waLink(msg)+'" target="_blank" rel="noopener">تحويل على واتساب</a>'
   + '</div>';
}
function renderToday(){
  var k=todayKey(), log=st.logs[k];
  var hour=new Date().getHours();
  var greet = hour<12? 'صباح الخير' : (hour<18? 'نهارك سعيد' : 'مساء الخير');
  var name = (isCustomer()&&st.auth.name)? (' يا '+st.auth.name) : '';
  var line = C.lines[dayIndex()%C.lines.length];
  var streak=0; var d=new Date();
  for(var i=0;i<400;i++){ var kk=todayKey(new Date(d.getTime()-i*86400000)); if(st.logs[kk]) streak++; else if(i>0) break; }
  var html='';
  html+=installBanner();
  html+=subBanner();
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
  html+=tile('t-violet','لوحة العرض','إيه جوه بلسم وإزاي يساعدك','#/show','🎬');
  html+=tile('t-rose','المتابعة','تغذية ودعم نفسي وتوعية','#/follow','🤝');
  html+=tile('t-sky','طبطبة','كلمة حلوة على قد اليوم','#/comfort','🫶');
  html+=tile('t-navy','نوت','ملاحظاتك محفوظة عندك','#/notes','📝');
  html+=tile('t-turq','ذكرني','تذكير بدوا أو مية أو نوم','#/remind','⏰');
  html+=tile('t-turq','حركة لطيفة','تمارين صغيرة تناسب الحالة','#/move','🌿');
  html+=tile('t-gold','الأنظمة التغذوية','أكل عملي لأيامك','#/nutrition','🍽');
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
   + '<span class="ic">'+iconHtml(ic)+'</span><span><b>'+esc(t)+'</b><span>'+esc(s)+'</span></span></button>';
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
  html+=tile('t-turq','حركة لطيفة','تمارين وإطالة وخطة فلير','#/move','🌿');
  html+=tile('t-gold','الأنظمة التغذوية','أنظمة أكل عملية','#/nutrition','🍽');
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
  html+=followCard();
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
  html+=followCard();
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
  html+='<div class="card" style="border:1.5px solid rgba(215,165,74,.5)"><b>ملاحظة مهمة</b><p class="tiny">أكواد بلسم بقت بتتولد من <b>لوحة نون</b> (noon-admin) على السيرفر، وهي اللي بتفتح المحتوى. المولّد اللي تحت قديم — لو ولّدتي بيه كود، مش هيفتح الأنظمة.</p></div>';
  html+='<div class="card solid"><h3>توليد كود لعميلة (قديم)</h3><p class="tiny muted">اكتبي اسمها بالحروف اللاتينية (مثال: SARA). الكود بيطلع مرة واحدة وبيتسجل هنا.</p>'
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


/* ---------- بلوك المتابعة ---------- */
function followMsg(n,a,c){
  n=String(n||'').trim(); a=String(a||'').trim(); c=String(c||'فايبروميالجيا').trim();
  return 'السلام عليكم، أنا '+(n||'—')+'، سني '+(a||'—')+' سنة، حالتي: '+c+'، وعايزة أشترك في المتابعة.';
}
function followLink(){
  var n=($('#fname')||{}).value||'';
  var a=($('#fage')||{}).value||'';
  var c=($('#fcond')||{}).value||'فايبروميالجيا';
  return waLink(followMsg(n,a,c));
}
window.BalsamFollowLink=function(n,a,c){ return waLink(followMsg(n,a,c)); };

function followCard(){
  var items=C.follow.items.map(function(it){
    return '<div class="fitem">'
      + '<b>'+esc(it.t)+'</b>'
      + '<span>'+esc(it.d)+'</span>'
      + (it.badge? '<span class="fbadge">'+esc(it.badge)+'</span>' : '')
      + '</div>';
  }).join('');
  var html='<div class="card art follow">'
   + '<div class="gal-label">'+esc(C.follow.title)+'</div>'
   + '<h2>متابعة على واتساب</h2>'
   + '<p class="sub">'+esc(C.follow.lead)+'</p>'
   + '<div class="flist">'+items+'</div>'
   + '<p class="tiny muted" style="margin-top:12px">'+esc(C.follow.note)+'</p>'
   + '<div class="fform">'
   +   '<label>'+esc(C.follow.form.name)+'<input type="text" id="fname" placeholder="اسمك" autocomplete="name"></label>'
   +   '<label>'+esc(C.follow.form.age)+'<input type="text" id="fage" inputmode="numeric" placeholder="مثال: 32"></label>'
   + '</div>'
   + '<div class="fform" style="margin-top:10px"><label style="width:100%">'+esc(C.follow.form.cond)
   +   '<select id="fcond"><option>فايبروميالجيا</option><option>سمنة</option><option>نحافة</option></select></label></div>'
   + '<a class="btn wa" id="followBtn" data-action="follow-go" href="'+followLink()+'" target="_blank" rel="noopener">'+esc(C.follow.form.cta)+'</a>'
   + '<p class="tiny muted" style="margin-top:8px">الرسالة بتوصل على 01060713242 — ابعتيها وإحنا نرد عليك.</p>'
   + '</div>';
  return html;
}
function renderFollow(){
  var html='<button class="linkbtn" data-action="back">→ رجوع</button>';
  html+='<h1>المتابعة</h1><p class="sub">تغذية، وتفريغ نفسي، وتوعية — مع فريق نوفا ويلنس.</p>';
  html+=followCard();
  html+=payCard();
  html+='<p class="disclaim">'+esc(C.disclaimer)+'</p>';
  return html;
}

/* ---------- حركة لطيفة ---------- */
function renderMove(){
  var html='<button class="linkbtn" data-action="back">→ رجوع</button>';
  html+='<h1>'+esc(C.exercises.title)+'</h1><p class="sub">'+esc(C.exercises.lead)+'</p>';
  html+='<div class="card art"><div class="gal-label">ليه الحركة؟</div><p>'+esc(C.exercises.why)+'</p></div>';
  html+='<div class="card"><h3 style="margin-top:0">قبل ما تبدأي</h3><ul class="list check">'+C.exercises.rules.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
  C.exercises.sessions.forEach(function(se){
    html+='<div class="card move">'
     + '<div class="row between"><b>'+esc(se.n)+'</b><span class="pill">'+esc(se.t)+'</span></div>'
     + '<p class="tiny muted" style="margin-top:4px">'+esc(se.d)+'</p>'
     + '<ol class="steps">'+se.steps.map(function(st){return '<li>'+esc(st)+'</li>';}).join('')+'</ol>'
     + (se.note? '<p class="tiny muted">'+esc(se.note)+'</p>':'')
     + '</div>';
  });
  html+='<div class="card emergency"><b>وقفي فورًا لو</b><ul class="list">'+C.exercises.safety.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
  html+='<div class="card"><h3 style="margin-top:0">المصادر</h3><ul class="src">'+C.exercises.sources.map(function(s){
    return '<li><a href="'+esc(s.u)+'" target="_blank" rel="noopener">'+esc(s.n)+'</a></li>';
  }).join('')+'</ul></div>';
  html+='<p class="disclaim">'+esc(C.disclaimer)+'</p>';
  return html;
}

/* ---------- الأنظمة التغذوية ---------- */
function renderNutrition(){
  var open=nutritionOpen();
  var html='<button class="linkbtn" data-action="back">→ رجوع</button>';
  html+='<h1>'+esc(C.nutrition.title)+'</h1><p class="sub">'+esc(C.nutrition.lead)+'</p>';
  if(!open){
    html+='<div class="card art lockcard"><div class="lockbig">🔒</div><h2>الأنظمة مقفولة بكود</h2>'
     + '<p class="sub">الأنظمة التغذوية الكاملة بتتفتح بكود بيوصلك من فريق نوفا ويلنس بعد الاشتراك.</p>'
     + '<button class="btn" data-action="open-unlock">عندي كود</button>'
     + '<a class="btn alt" style="margin-top:10px" href="'+waLink('عايزة أشترك في المتابعة وأخد كود الأنظمة التغذوية')+'" target="_blank" rel="noopener">عايزة كود — كلّمي واتساب</a>'
     + '</div>';
    html+='<div class="gal-label">نظرة سريعة</div>';
    C.nutrition.systems.forEach(function(sy){
      html+='<div class="card tight"><div class="row between"><b>'+esc(sy.n)+'</b><span class="lock">'+iconHtml('lock')+'</span></div><div class="tiny muted">'+esc(sy.for)+'</div></div>';
    });
  } else {
    C.nutrition.systems.forEach(function(sy){
      html+='<div class="card art nut"><div class="gal-label">نظام</div><h2>'+esc(sy.n)+'</h2>'
       + '<p class="tiny muted">'+esc(sy.for)+'</p>'
       + '<h4>الأساسيات</h4><ul class="list check">'+sy.principles.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'
       + '<h4>يوم نموذجي</h4>'+Object.keys(sy.day).map(function(k){return '<div class="testrow"><b>'+esc(k)+'</b><span>'+esc(sy.day[k])+'</span></div>';}).join('')
       + (sy.note? '<p class="note" style="margin-top:10px">'+esc(sy.note)+'</p>':'')
       + '</div>';
    });
    html+='<div class="card"><h3 style="margin-top:0">المصادر</h3><ul class="src">'+C.nutrition.sources.map(function(s){
      return '<li><a href="'+esc(s.u)+'" target="_blank" rel="noopener">'+esc(s.n)+'</a></li>';
    }).join('')+'</ul><p class="note" style="margin-top:10px">'+esc(C.nutrition.note)+'</p></div>';
  }
  html+='<p class="disclaim">'+esc(C.disclaimer)+'</p>';
  return html;
}


/* ---------- لوحة العرض ---------- */
function renderShow(){
  var cards=[
    {t:"التوعية التغذوية", d:"تعرفي إيه اللي بيسند الطاقة والنوم والهضم، وإيه اللي بيتعبك في يومك.", w:"بتاكلي بوعي، مش بحساب.", to:"#/nutrition", ic:"🍽", cls:"t-gold"},
    {t:"التوعية النفسية", d:"تفهمي إن الألم المزمن بيرفع القلق، وإن ده مش ضعف — وده أول خطوة تهدي.", w:"بتقللي الخوف اللي بيزوّد الألم.", to:"#/support/panic", ic:"🌬", cls:"t-violet"},
    {t:"التوعية الشعورية", d:"تفريغ النفس الشعوري: تكتبي اللي جواك، وتعرفي تسمّي إحساسك.", w:"مشاعرك بتتسمّى، مش بتتخزن.", to:"#/notes", ic:"💭", cls:"t-rose"},
    {t:"المتابعة مع الفريق", d:"متابعة تغذوية، وتفريغ نفسي، وتوعية — خطوة بخطوة على واتساب.", w:"مش لوحدك في الخطة.", to:"#/follow", ic:"🤝", cls:"t-turq"},
    {t:"حركة لطيفة", d:"تمارين صغيرة وإطالة وخطة فلير، من غير ما تجهدي نفسك.", w:"جسمك بيتحرك بأمان.", to:"#/move", ic:"🌿", cls:"t-sky"},
    {t:"أدوات اليوم الصعب", d:"أصوات تهدئة، تنفّس، تأريض، أذكار، وألعاب بسيطة.", w:"لما النوبة تيجي، عندك حاجة تعمليها.", to:"#/support", ic:"🎧", cls:"t-navy"},
    {t:"متابعتي اليومية", d:"تسجيلي ألمك ونومك ومزاجك، وتشوفي أسبوعك بيتحسن إزاي.", w:"تشوفي تقدمك بعينك.", to:"#/mine", ic:"📈", cls:"t-gold"},
    {t:"أفهم حالتي", d:"الفايبروميالجيا بكلام بسيط: إيه اللي بيحصل، والتحاليل، وعلامات متتجاهلهاش.", w:"فهمك للمرض بيقلل الخوف.", to:"#/learn", ic:"💡", cls:"t-sky"}
  ];
  var html='<button class="linkbtn" data-action="back">→ رجوع</button>';
  html+='<h1>لوحة العرض</h1><p class="sub">كل حاجة جوه بلسم، وإزاي بتوصلك لهدفك: يوم أهدى وجسم مفهوم أكتر.</p>';
  cards.forEach(function(c){
    html+='<button class="tile showtile '+c.cls+'" data-action="go" data-to="'+c.to+'">'
     + '<span class="ic">'+iconHtml(c.ic)+'</span>'
     + '<span class="stx"><b>'+esc(c.t)+'</b><span>'+esc(c.d)+'</span><em>'+esc(c.w)+'</em></span>'
     + '</button>';
  });
  html+='<div class="card art"><div class="gal-label">الهدف</div><p>إنك تعيشي يومك بهدوء أكتر، وتفهمي جسمك بدل ما تحاربيه — وإنك تلاقي حد جانبك لما تحتاجي.</p></div>';
  html+='<p class="disclaim">'+esc(C.disclaimer)+'</p>';
  return html;
}

/* ---------- نوت ---------- */
function notesList(){ st.notes = st.notes || []; return st.notes; }
function renderNotes(){
  var list=notesList().slice().reverse().map(function(n){
    return '<div class="noteitem"><div class="tiny muted">'+esc(n.date||'')+'</div><p>'+esc(n.text)+'</p>'
     + '<button class="linkbtn danger" data-action="note-del" data-id="'+esc(n.id)+'">حذف</button></div>';
  }).join('');
  var html='<button class="linkbtn" data-action="back">→ رجوع</button>';
  html+='<h1>نوت</h1><p class="sub">اكتبي أي حاجة — إحساس، وجع، فكرة، أو حاجة عايزة تقوليها لنفسك. بتتحفظ على تليفونك بس.</p>';
  html+='<div class="card"><textarea id="notebox" placeholder="اكتبي هنا… مفيش حد هيقراها غيرك."></textarea>'
   + '<button class="btn" style="margin-top:10px" data-action="note-add">احفظي الملاحظة</button></div>';
  html+='<div class="gal-label">ملاحظاتك</div>'+(list||'<p class="empty">لسه مفيش ملاحظات. أول سطر بيفرق.</p>');
  return html;
}

/* ---------- ذكرني ---------- */
function reminders(){ st.reminders = st.reminders || []; return st.reminders; }
function renderRemind(){
  var types=[{id:'med',n:'دوا',ic:'💊'},{id:'water',n:'مية',ic:'💧'},{id:'sleep',n:'نوم',ic:'🌙'},{id:'move',n:'حركة',ic:'🌿'},{id:'mood',n:'تفريغ شعوري',ic:'💭'},{id:'appt',n:'موعد',ic:'📅'}];
  var opts=types.map(function(t){return '<option value="'+t.id+'">'+t.ic+' '+t.n+'</option>';}).join('');
  var list=reminders().map(function(r){
    var ty=types.filter(function(t){return t.id===r.type;})[0]||{n:r.type,ic:'⏰'};
    return '<div class="remrow"><b>'+ty.ic+' '+esc(ty.n)+'</b><span class="pill">'+esc(r.time)+'</span>'
     + '<button class="linkbtn danger" data-action="rem-del" data-id="'+esc(r.id)+'">حذف</button></div>';
  }).join('');
  var html='<button class="linkbtn" data-action="back">→ رجوع</button>';
  html+='<h1>ذكرني</h1><p class="sub">اختاري نوع التذكير ووقته، وأنا أفكرك — براحة، من غير زن.</p>';
  html+='<div class="card"><div class="fform"><label>النوع<select id="rtype">'+opts+'</select></label>'
   + '<label>الوقت<input type="time" id="rtime" value="09:00"></label></div>'
   + '<button class="btn" style="margin-top:12px" data-action="rem-add">ضيفي التذكير</button>'
   + '<p class="tiny muted" style="margin-top:10px">التذكير بيظهر وإنتي فاتحة التطبيق. لو قفلتيه، هتلاقيه مستنيك أول ما تفتحي.</p></div>';
  html+='<div class="gal-label">تذكيراتك</div>'+(list||'<p class="empty">مفيش تذكيرات لسه.</p>');
  html+='<div class="card tight"><div class="row between"><span class="tiny muted">إشعارات الموبايل</span><button class="linkbtn" data-action="notif-ask">اسمحي بالإشعارات</button></div></div>';
  return html;
}

/* ---------- طبطبة ---------- */
function renderComfort(){
  var msg=C.comfort[Math.floor(Math.random()*C.comfort.length)];
  var html='<button class="linkbtn" data-action="back">→ رجوع</button>';
  html+='<h1>طبطبة</h1><p class="sub">كلمة حلوة على قد اليوم — مش نصيحة، ولا واجب.</p>';
  html+='<div class="card art comfort"><div class="halo"></div><p class="bigmsg">'+esc(msg)+'</p></div>';
  html+='<button class="btn alt" data-action="go" data-to="#/comfort">كلمة تانية</button>';
  html+='<div class="card"><h3 style="margin-top:0">حاجات صغيرة بتطبطب</h3><div class="tiles">'
   + tile('t-turq','أصوات تهدئة','مطر وبحر','#/support/sounds','🎧')
   + tile('t-violet','تنفّس','٤-٧-٨','#/support/breath','🌬')
   + tile('t-gold','أذكار','ومسبحة','#/support/adhkar','📿')
   + tile('t-rose','ألعاب','فقاعات ورسم','#/support/games','🫧')
   + '</div></div>';
  return html;
}

/* ---------- gallery focus nav (TV-style) ---------- */
var selIdx=0;
function navItems(){ return $$('#view .tile, #view .snd-tile'); }
function setSpot(el){
  var sp=document.getElementById('spot'); if(!sp) return;
  if(!el){ sp.style.opacity='0'; return; }
  var r=el.getBoundingClientRect();
  sp.style.opacity='1';
  sp.style.transform='translate('+Math.round(r.left+r.width/2-260)+'px,'+Math.round(r.top+r.height/2-260)+'px)';
}
function paintSel(scroll){
  var items=navItems();
  if(!items.length){ setSpot(null); return; }
  if(selIdx<0) selIdx=0; if(selIdx>=items.length) selIdx=items.length-1;
  items.forEach(function(el,i){ el.classList.toggle('is-focus', i===selIdx); });
  var el=items[selIdx];
  if(scroll){ try{ el.scrollIntoView({block:'nearest',behavior:'smooth'}); }catch(e){} }
  setSpot(el);
}
function moveSel(dx,dy){
  var items=navItems(); if(!items.length) return;
  var cur=items[selIdx]; if(!cur) return;
  var cr=cur.getBoundingClientRect(), cx=cr.left+cr.width/2, cy=cr.top+cr.height/2;
  var best=-1, bestScore=1e9;
  items.forEach(function(el,i){
    if(i===selIdx) return;
    var r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
    var ddx=x-cx, ddy=y-cy;
    if(dx && (dx>0? ddx<=4 : ddx>=-4)) return;
    if(dy && (dy>0? ddy<=4 : ddy>=-4)) return;
    var along=dx? Math.abs(ddx):Math.abs(ddy);
    var perp=dx? Math.abs(ddy):Math.abs(ddx);
    var sc=along+perp*2.2;
    if(sc<bestScore){ bestScore=sc; best=i; }
  });
  if(best>=0){ selIdx=best; paintSel(true); }
}
document.addEventListener('keydown',function(e){
  var tag=(e.target.tagName||'').toLowerCase();
  if(tag==='input'||tag==='textarea'||tag==='select') return;
  var items=navItems(); if(!items.length) return;
  if(e.key==='ArrowUp'){ e.preventDefault(); moveSel(0,-1); }
  else if(e.key==='ArrowDown'){ e.preventDefault(); moveSel(0,1); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); moveSel(-1,0); }
  else if(e.key==='ArrowRight'){ e.preventDefault(); moveSel(1,0); }
  else if(e.key==='Enter'||e.key===' '){ var el=items[selIdx]; if(el && document.activeElement!==el){ e.preventDefault(); el.click(); } }
});
document.addEventListener('input',function(e){
  if(e.target && (e.target.id==='fname'||e.target.id==='fage'||e.target.id==='fcond')){
    var b=document.getElementById('followBtn'); if(b) b.setAttribute('href', followLink());
  }
});
window.addEventListener('scroll',function(){
  var items=navItems(); if(items.length && items[selIdx]) setSpot(items[selIdx]);
},{passive:true});

/* ---------- reminders engine ---------- */
function askNotif(){
  if(!('Notification' in window)){ toast('المتصفح ده مش بيدعم الإشعارات'); return; }
  Notification.requestPermission().then(function(p){ toast(p==='granted'?'تمام، هفكرك':'مفيش إذن — هخليها رسالة جوه التطبيق'); });
}
function remindTick(){
  var now=new Date(); var hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  var k=todayKey();
  st.remFired=st.remFired||{};
  (st.reminders||[]).forEach(function(r){
    var key=k+'|'+r.id+'|'+r.time;
    if(r.time===hm && !st.remFired[key]){
      st.remFired[key]=1; save();
      var types={med:'وقت الدوا 💊',water:'كوباية مية 💧',sleep:'وقت النوم 🌙',move:'حركة خفيفة 🌿',mood:'تفريغ شعوري 💭',appt:'عندك موعد 📅'};
      var msg=types[r.type]||'تذكير ⏰';
      toast(msg);
      try{ if('Notification' in window && Notification.permission==='granted'){ new Notification('بلسم', {body:msg, icon:'icon-192.png'}); } }catch(e){}
      if(navigator.vibrate) try{ navigator.vibrate(120); }catch(e){}
    }
  });
}

/* ---------- theme sheet ---------- */
function themeSheet(){
  var cur=(st.settings&&st.settings.theme)||'sky';
  var sw=THEMES.map(function(t){
    return '<button class="swatch" data-action="theme" data-theme="'+t.id+'" aria-pressed="'+(cur===t.id)+'">'
      +'<span class="chip-preview sw-'+t.id+'"></span><span>'+esc(t.n)+'</span></button>';
  }).join('');
  openSheet('<div class="sheet-head"><h2>الثيم</h2><button class="iconbtn" data-action="close">✕</button></div>'
   +'<p class="tiny muted">نفس الشكل، ألوان مختلفة. اختيارك بيتحفظ على تليفونك.</p>'
   +'<div class="themes" style="margin-top:12px">'+sw+'</div>');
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
  if(a==='theme'){ st.settings=st.settings||{}; st.settings.theme=el.getAttribute('data-theme'); save(); applyTheme(st.settings.theme); closeSheet(); render(); toast('اتغير الثيم'); return; }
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
  if(a==='note-add'){
    var box=$('#notebox'); var txt=box? box.value.trim():'';
    if(!txt){ toast('اكتبي حاجة الأول'); return; }
    st.notes=st.notes||[];
    st.notes.push({id:'n'+Date.now(), text:txt, date:fmtDate(todayKey())});
    save(); render(); toast('اتحفظت ✓'); return;
  }
  if(a==='note-del'){ var nid=el.getAttribute('data-id'); st.notes=(st.notes||[]).filter(function(n){return n.id!==nid;}); save(); render(); return; }
  if(a==='rem-add'){
    var rt=($('#rtype')||{}).value||'med'; var rm=($('#rtime')||{}).value||'09:00';
    st.reminders=st.reminders||[];
    st.reminders.push({id:'r'+Date.now(), type:rt, time:rm});
    save(); render(); toast('هفكرك ✓'); return;
  }
  if(a==='rem-del'){ var rid=el.getAttribute('data-id'); st.reminders=(st.reminders||[]).filter(function(r){return r.id!==rid;}); save(); render(); return; }
  if(a==='notif-ask'){ askNotif(); return; }
  if(a==='theme-open'){ themeSheet(); return; }
  if(a==='follow-go'){
    var fn=(($('#fname')||{}).value||'').trim();
    var fa=(($('#fage')||{}).value||'').trim();
    if(!fn){ e.preventDefault(); toast('اكتبي اسمك الأول'); return; }
    if(!fa || !/^[0-9]{1,3}$/.test(fa)){ e.preventDefault(); toast('اكتبي سنك بالأرقام'); return; }
    el.setAttribute('href', followLink());
    return;
  }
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
   +'<div class="q"><label>الكود</label><input type="text" id="ucode" dir="ltr" placeholder="XXXX-XXXX" autocapitalize="characters"></div>'
   +'<button class="btn" id="unlockbtn">افتحي المحتوى</button>'
   +'<p class="tiny muted" style="margin-top:10px">الكود بيوصلك من فريق نوفا ويلنس على واتساب بعد تحويل الاشتراك، وبيشتغل على موبايل واحد.</p>');
  $('#unlockbtn').onclick=function(){
    var n=($('#uname')||{}).value||''; var c=($('#ucode')||{}).value||'';
    if(!n.trim()){ toast('اكتبي اسمك'); return; }
    if(!c.trim()){ toast('اكتبي الكود'); return; }
    var btn=$('#unlockbtn'); btn.disabled=true; btn.textContent='بنفتح…';
    var finish=function(res){
      btn.disabled=false; btn.textContent='افتحي المحتوى';
      if(res && res.ok){
        st.auth={role:'customer', name:n.trim(), code:res.code||c.trim().toUpperCase(), at:Date.now(), exp:Date.now()+30*86400000};
        save(); closeSheet(); toast('اتفتح ✓'); go('#/nutrition');
      } else if(res && res.offline){
        toast('مفيش اتصال — جرّبي تاني');
      } else {
        toast((window.BalsamAuth && BalsamAuth.errorText)? BalsamAuth.errorText(res && res.error) : 'الكود مش صح');
      }
    };
    if(window.BalsamAuth){
      BalsamAuth.activate(c.trim()).then(finish, function(){ finish({offline:true}); });
    } else {
      unlock(n.trim(), c).then(function(r){ finish(r.ok? {ok:true, code:c.trim()} : {ok:false, error:'code_not_found'}); });
    }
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
  var bt=$('#btn-theme'); if(bt) bt.onclick=themeSheet;
  $('#btn-settings').onclick=function(){ go('#/settings'); };
  $$('.tabbar button').forEach(function(b){ b.onclick=function(){ go('#/'+b.getAttribute('data-view')); }; });
  applyTheme((st.settings&&st.settings.theme)||'sky');
  startMotiv();
  setInterval(remindTick, 30000); remindTick();
  updateMini();
  if(location.search.indexOf('debug=1')>=0){ window.__motiv=showMotiv; }
  window.addEventListener('hashchange',render);
  render();
  if(window.BalsamAuth && BalsamAuth.check){
    try{ BalsamAuth.check().then(function(){ render(); }).catch(function(){}); }catch(e){}
  }
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(function(){}); }
});
})();
