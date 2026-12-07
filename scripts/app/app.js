'use strict';
/* ================== لوحه نگهبانی روزانه — منطق اپ ================== */

/* ---------- تقویم شمسی (بر پایه Intl مرورگر — دقیق و بی‌باگ) ---------- */
const PERSIAN_FMT=new Intl.DateTimeFormat('en-u-ca-persian-nu-latn',{year:'numeric',month:'numeric',day:'numeric'});
function jalOf(d){
  const p=PERSIAN_FMT.formatToParts(d).reduce((a,x)=>{a[x.type]=x.value;return a;},{});
  return{jy:+p.year,jm:+p.month,jd:+p.day};
}
function toJalaali(gy,gm,gd){return jalOf(new Date(gy,gm-1,gd,12));}
const g1Cache={};
function jalFirst(jy,jm){
  const ck=jy+'-'+jm;
  if(g1Cache[ck])return g1Cache[ck];
  let d=new Date(jy+621,2,1,12);
  let found=null;
  for(let i=0;i<400;i++){
    const r=jalOf(d);
    if(r.jy===jy){
      if(r.jm===jm&&r.jd===1){found=new Date(d.getTime());break;}
      if(r.jm>jm)break;
    }else if(r.jy>jy)break;
    d.setDate(d.getDate()+1);
  }
  if(found)g1Cache[ck]=found;
  return found;
}
function jalMonthLen(jy,jm){
  let ny=jy,nm=jm+1;
  if(nm>12){nm=1;ny++;}
  const a=jalFirst(jy,jm),b=jalFirst(ny,nm);
  if(!a||!b)return 30;
  return Math.round((b-a)/864e5);
}
function jalWeekday(jy,jm,jd){
  const a=jalFirst(jy,jm);
  if(!a)return 6;
  return (a.getDay()+jd-1)%7;
}
function toGregorian(jy,jm,jd){
  const a=jalFirst(jy,jm);
  if(!a)return{gy:0,gm:0,gd:0};
  const g=new Date(a.getTime()+(jd-1)*864e5);
  return{gy:g.getFullYear(),gm:g.getMonth()+1,gd:g.getDate()};
}

/* ---------- ثابت‌ها ---------- */
const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const WD_SHORT=['ی','د','س','چ','پ','ج','ش'];
const FA='۰۱۲۳۴۵۶۷۸۹';
const LS_KEY='lohhe_state_v2';
const LS_KEY_OLD='lohhe_state_v1';
const DEF_BANNER='لوحه نگهبانی شرکت پناه صنعت پارت پروژه طرح های توسعه پروژه های پتروشیمی پارس';
const DEF_POSTS=['درپ ورودی سایت PDH','فعال جنبی سایت (گریدبور)','فعال شماری'];
const toFa=s=>String(s).replace(/\d/g,d=>FA[+d]);
const pad2=n=>(n<10?'0':'')+n;
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

/* ---------- آیکون‌ها ---------- */
const IC={
  grid:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 3v18"/></svg>',
  person:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>',
  right:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>',
  left:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  copy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  pdf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg>',
  xls:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10M15 10v10"/></svg>',
  img:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M4 19l5-5 3 3 4-4 4 4"/></svg>',
  print:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 8V3h10v5M5 8h14a2 2 0 0 1 2 2v6h-4v5H7v-5H3v-6a2 2 0 0 1 2-2z"/></svg>',
  upload:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 20h16"/></svg>',
  down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v12M6 10l6 6 6-6"/><path d="M4 20h16"/></svg>',
  sliders:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h13"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18.5" cy="18" r="2"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
  eraser:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 20H8L3 15a2 2 0 0 1 0-3l8-8a2 2 0 0 1 3 0l6 6a2 2 0 0 1 0 3l-6 6"/><path d="M8 20l7-7"/></svg>'
};

/* ---------- وضعیت برنامه ---------- */
function defaultSettings(){
  return{
    bannerText:DEF_BANNER,
    bannerShow:true,
    panelTitle:'لوحه نگهبانی سایت',
    shiftNames:['روز','شب'],
    posts:DEF_POSTS.slice(),
    lineMode:'under',
    spareLine:false,
    printLayout:'side',
    paper:'A4',
    orient:'landscape',
    fillPage:false,
    logo:null,
    logoShow:true
  };
}
let S=null;
function loadState(){
  try{
    const raw=localStorage.getItem(LS_KEY);
    if(raw)S=JSON.parse(raw);
  }catch(e){S=null;}
  if(!S||typeof S!=='object'){
    S={personnel:[],settings:defaultSettings(),boards:{},activeDay:null};
    /* مهاجرت از نسخه ماهانه v1: پرسنل و لوگو منتقل می‌شود */
    try{
      const old=JSON.parse(localStorage.getItem(LS_KEY_OLD)||'null');
      if(old&&Array.isArray(old.personnel))S.personnel=old.personnel;
      if(old&&old.settings&&old.settings.logo)S.settings.logo=old.settings.logo;
    }catch(e){}
  }
  /* مهاجرت: اگر جهت کاغذ ذخیره نشده، از چیدمان قبلی حدس زده می‌شود */
  const sv=S.settings||{};
  if(!sv.orient)sv.orient=sv.printLayout==='stacked'?'portrait':'landscape';
  S.settings=Object.assign(defaultSettings(),sv);
  if(!Array.isArray(S.settings.posts)||!S.settings.posts.length)S.settings.posts=DEF_POSTS.slice();
  if(!S.boards)S.boards={};
  if(!Array.isArray(S.personnel))S.personnel=[];
  if(!S.activeDay)S.activeDay=todayKey();
}
function save(){try{localStorage.setItem(LS_KEY,JSON.stringify(S));}catch(e){toast('ذخیره‌سازی ناموفق بود (حافظه پر است؟)');}}

/* ---------- کلید روز ---------- */
function parseDayKey(k){const a=k.split('-');return{jy:+a[0],jm:+a[1],jd:+a[2]};}
function dayKeyOf(jy,jm,jd){return jy+'-'+jm+'-'+jd;}
function todayJal(){return jalOf(new Date());}
function todayKey(){const t=todayJal();return dayKeyOf(t.jy,t.jm,t.jd);}
function shiftMonth(jy,jm,dir){
  jm+=dir;
  if(jm>12){jm=1;jy++;}
  if(jm<1){jm=12;jy--;}
  return{jy:jy,jm:jm};
}
function prevDayKey(k){
  const{jy,jm,jd}=parseDayKey(k);
  const g=toGregorian(jy,jm,jd);
  const d=new Date(g.gy,g.gm-1,g.gd-1,12);
  const r=jalOf(d);
  return dayKeyOf(r.jy,r.jm,r.jd);
}
function monthLabel(jy,jm){return MONTHS[jm-1]+' '+toFa(jy);}
function dateLabel(k){
  const{jy,jm,jd}=parseDayKey(k);
  return'تاریخ: '+toFa(jy)+'/'+toFa(pad2(jm))+'/'+toFa(pad2(jd));
}
function boardMonthPrefix(){
  const{jy,jm}=parseDayKey(S.activeDay);
  return jy+'-'+jm+'-';
}
function getBoard(key){
  const n=S.settings.posts.length;
  let b=S.boards[key];
  if(!b||typeof b!=='object')b={};
  for(let s=0;s<2;s++){
    if(!Array.isArray(b['s'+s]))b['s'+s]=[];
    while(b['s'+s].length<n)b['s'+s].push([]);
    b['s'+s]=b['s'+s].slice(0,n).map(x=>Array.isArray(x)?x:[]);
  }
  S.boards[key]=b;
  return b;
}
function boardHasData(key){
  const b=S.boards[key];
  if(!b)return false;
  return[0,1].some(s=>Array.isArray(b['s'+s])&&b['s'+s].some(a=>Array.isArray(a)&&a.length));
}

/* ---------- توست ---------- */
let toastTimer=null;
function toast(msg,ms){
  const t=$('#toast');t.textContent=msg;t.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),ms||2200);
}

/* ---------- تب‌ها ---------- */
const TABS=['board','personnel','stats','settings'];
let curTab='board';
function switchTab(name){
  curTab=name;
  TABS.forEach(t=>{
    const b=$('#tab-'+t),v=$('#view-'+t);
    if(!b||!v)return;
    const on=t===name;
    b.classList.toggle('active',on);
    v.style.display=on?'':'none';
  });
  if(name==='board')renderBoard();
  if(name==='personnel')renderPersonnel();
  if(name==='stats')renderStats();
  if(name==='settings')renderSettings();
  window.scrollTo({top:0});
}

/* ================== لوحه ================== */
function navMonth(dir){
  const{jy,jm,jd}=parseDayKey(S.activeDay);
  const n=shiftMonth(jy,jm,dir);
  const len=jalMonthLen(n.jy,n.jm);
  S.activeDay=dayKeyOf(n.jy,n.jm,Math.min(jd,len));
  save();renderBoard();
}
function selectDay(k){S.activeDay=k;save();renderBoard();}
function goToday(){S.activeDay=todayKey();save();renderBoard();toast('رفتیم به امروز');}

function renderBoard(){
  const{jy,jm,jd}=parseDayKey(S.activeDay);
  const len=jalMonthLen(jy,jm);
  const t=todayJal();
  $('#month-title-label').textContent=monthLabel(jy,jm);
  /* ردیف روزها */
  const firstWd=jalWeekday(jy,jm,1);      /* 6=شنبه */
  const firstCol=(firstWd+1)%7;           /* ستون شنبه‌محور */
  let cells='';
  for(let i=0;i<firstCol;i++)cells+='<span class="day-chip" style="visibility:hidden"></span>';
  for(let d=1;d<=len;d++){
    const k=dayKeyOf(jy,jm,d);
    const wd=(firstCol+d-1)%7;
    const cls=['day-chip'];
    if(wd===6)cls.push('fri');
    if(k===S.activeDay)cls.push('sel');
    if(jy===t.jy&&jm===t.jm&&d===t.jd)cls.push('today');
    cells+=`<button class="${cls.join(' ')}" data-k="${k}">${toFa(d)}${boardHasData(k)?'<span class="dot"></span>':''}</button>`;
  }
  $('#day-grid').innerHTML=cells;
  const hasP=S.personnel.some(p=>p.active);
  $('#board-empty').style.display=hasP?'none':'';
  $('#btn-copy-prev-day').disabled=!boardHasData(prevDayKey(S.activeDay));
  $('#btn-clear-day').disabled=!boardHasData(S.activeDay);
  /* کادر کلی بالای لوحه */
  const st=S.settings;
  const bb=$('#banner-box');
  if(st.bannerShow){
    bb.style.display='';
    bb.innerHTML=(st.logoShow&&st.logo?'<span class="b-logo"><img src="'+st.logo+'"></span>':'')+esc(st.bannerText);
  }else bb.style.display='none';
  /* پنل‌ها */
  const wrap=$('#panels-wrap');
  wrap.innerHTML='';
  wrap.appendChild(buildPanel(0));
  wrap.appendChild(buildPanel(1));
}
function namesCellHTML(arr){
  const st=S.settings;
  const cls=['pcell'];
  if(arr.length>=2&&st.lineMode!=='none'){cls.push('multi');if(st.lineMode==='between')cls.push('between');}
  let h='';
  arr.forEach(n=>{h+=`<div class="nm">${esc(n)}</div>`;});
  if(st.spareLine&&arr.length)h+='<div class="nm spare"></div>';
  if(!arr.length)h='<div class="nm" style="opacity:.35">— خالی —</div>';
  return`<div class="${cls.join(' ')}">${h}</div>`;
}
function buildPanel(s){
  const st=S.settings;
  const b=getBoard(S.activeDay);
  const el=document.createElement('div');
  el.className='panel';
  el.dataset.s=s;
  let cols='';
  st.posts.forEach((p,i)=>{
    cols+=`<div class="pcol"><div class="pcol-h">${esc(p)}</div>${namesCellHTML(b['s'+s][i])}</div>`;
  });
  el.innerHTML=`
    <div class="panel-hd"><div class="ph-t" style="flex-grow:${Math.max(1,st.posts.length-2)}" title="برای تغییر عنوان بزن">${esc(st.panelTitle)}</div><div>شیفت ${esc(st.shiftNames[s]||'')}</div><div>${esc(dateLabel(S.activeDay))}</div></div>
    <div class="panel-cols">${cols}</div>`;
  return el;
}

/* --- انتخاب چندنفره (شیت) --- */
let pickCtx=null;
let pickSel=[];
function openPicker(s,i){
  pickCtx={s:s,i:i};
  const b=getBoard(S.activeDay);
  pickSel=b['s'+s][i].slice();
  const st=S.settings;
  $('#pick-title').textContent=`${st.shiftNames[s]} — ${st.posts[i]}`;
  $('#pick-search').value='';
  renderPickSel();
  renderPickList('');
  openSheet('#sheet-pick','#mask-pick');
}
function renderPickSel(){
  const box=$('#sel-chips');
  box.innerHTML=pickSel.map((n,idx)=>`<span class="sel-chip">${toFa(idx+1)}. ${esc(n)}<button data-ri="${idx}">${IC.x}</button></span>`).join('');
}
function renderPickList(q){
  q=(q||'').trim();
  const list=$('#pick-list');
  const items=S.personnel.filter(p=>p.active&&(!q||p.name.includes(q)));
  if(!items.length){list.innerHTML='<div class="hint" style="padding:16px;text-align:center">پرسنل فعالی با این نام پیدا نشد</div>';return;}
  list.innerHTML=items.map(p=>{
    const idx=pickSel.indexOf(p.name);
    const c=monthCount(p.name);
    return`<button class="p-item ${idx>=0?'picked':''}" data-name="${esc(p.name)}">
      <span class="p-av">${esc(p.name.trim()[0]||'؟')}</span><span>${esc(p.name)}</span>
      <span class="p-cnt">${idx>=0?toFa(idx+1)+' در نوبت':toFa(c)+' شیفت در ماه'}</span></button>`;
  }).join('');
}
function monthCount(name){
  const pre=boardMonthPrefix();
  let c=0;
  Object.keys(S.boards).forEach(k=>{
    if(!k.startsWith(pre))return;
    const b=S.boards[k];
    [0,1].forEach(s=>{(b['s'+s]||[]).forEach(a=>{if(Array.isArray(a)&&a.includes(name))c++;});});
  });
  return c;
}
function openSheet(sheet,mask){
  $(mask).classList.add('open');$(sheet).classList.add('open');
}
function closeSheets(){
  $$('.mask').forEach(m=>m.classList.remove('open'));
  $$('.sheet').forEach(s=>s.classList.remove('open'));
}

/* --- تغییر مستقیم نام محل نگهبانی و عنوان لوحه (لمس سرستون) --- */
let postEditIdx=null,postSheetMode='post';
function setPostSheet(mode){
  postSheetMode=mode;
  $('#sheet-post-ttl').textContent=mode==='title'?'تغییر عنوان لوحه':'تغییر نام محل نگهبانی';
  $('#sheet-post-hint').textContent=mode==='title'
    ?'این عنوان در بالای همه لوحه‌ها و در خروجی PDF، عکس و چاپ نشان داده می‌شود.'
    :'برای افزودن، حذف یا جابه‌جایی ترتیب محل‌ها، دکمه «قالب» را باز کن.';
}
function openPostRename(i){
  postEditIdx=i;setPostSheet('post');
  $('#post-name').value=S.settings.posts[i]||'';
  openSheet('#sheet-post','#mask-post');
  setTimeout(()=>$('#post-name').focus(),300);
}
function openTitleRename(){
  postEditIdx=null;setPostSheet('title');
  $('#post-name').value=S.settings.panelTitle||'';
  openSheet('#sheet-post','#mask-post');
  setTimeout(()=>$('#post-name').focus(),300);
}
function savePostRename(){
  const v=$('#post-name').value.trim();
  if(!v){toast('خالی است');return;}
  if(postSheetMode==='title'){
    S.settings.panelTitle=v;
    $('#tpl-paneltitle').value=v;
    toast('عنوان لوحه شد «'+v+'» ✓');
  }else{
    if(postEditIdx==null)return;
    S.settings.posts[postEditIdx]=v;
    toast('نام محل شد «'+v+'» ✓');
  }
  save();closeSheets();renderBoard();
}

/* --- کپی از روز قبل / پاک‌کردن روز --- */
function copyPrevDay(){
  const pk=prevDayKey(S.activeDay);
  if(!boardHasData(pk)){toast('روز قبل خالی است');return;}
  const src=S.boards[pk],dst=getBoard(S.activeDay);
  const n=S.settings.posts.length;
  for(let s=0;s<2;s++)
    for(let i=0;i<n;i++)
      dst['s'+s][i]=(src['s'+s]&&src['s'+s][i]?src['s'+s][i].slice():[]);
  save();renderBoard();
  toast('از روز قبل کپی شد ✓');
}
function clearDay(){
  if(!confirm('همه‌ی اسامی این روز پاک شوند؟'))return;
  const n=S.settings.posts.length;
  const b=getBoard(S.activeDay);
  for(let s=0;s<2;s++)for(let i=0;i<n;i++)b['s'+s][i]=[];
  save();renderBoard();
  toast('این روز پاک شد');
}

/* --- مودال قالب --- */
function openTemplate(){
  const st=S.settings;
  $('#tpl-banner').value=st.bannerText;
  $('#tpl-banner-show').checked=st.bannerShow;
  $('#tpl-paneltitle').value=st.panelTitle;
  $('#tpl-shift1').value=st.shiftNames[0];
  $('#tpl-shift2').value=st.shiftNames[1];
  $('#tpl-linemode').value=st.lineMode;
  $('#tpl-spare').checked=st.spareLine;
  $('#tpl-layout').value=st.printLayout;
  $('#tpl-paper').value=st.paper==='A5'?'A5':'A4';
  $('#tpl-orient').value=st.orient==='portrait'?'portrait':'landscape';
  $('#tpl-logoshow').checked=st.logoShow;
  $('#tpl-fillpage').checked=!!st.fillPage;
  renderTplPosts();
  $('#tpl-mask').classList.add('open');
}
function tplSyncPosts(){
  /* مقادیر تایپ‌شده داخل ورودی‌ها را قبل از هر رندر دوباره در st.posts ذخیره کن */
  const st=S.settings;
  $$('#tpl-posts input').forEach(inp=>{
    const i=+inp.dataset.i;
    if(i>=0&&i<st.posts.length&&inp.value.trim())st.posts[i]=inp.value.trim();
  });
}
function renderTplPosts(){
  const st=S.settings;
  const box=$('#tpl-posts');
  box.innerHTML=st.posts.map((p,i)=>`
    <div class="post-edit-row">
      <span class="chip on">${toFa(i+1)}</span>
      <input value="${esc(p)}" data-i="${i}">
      <button class="icon-btn" data-up="${i}" title="جابه‌جایی به راست" ${i===0?'disabled':''}>${IC.right}</button>
      <button class="icon-btn" data-down="${i}" title="جابه‌جایی به چپ" ${i===st.posts.length-1?'disabled':''}>${IC.left}</button>
      <button class="icon-btn red" data-delpost="${i}" title="حذف پست">${IC.trash}</button>
    </div>`).join('');
}
function tplMove(i,dir){
  const st=S.settings;
  const j=i+dir;
  if(j<0||j>=st.posts.length)return;
  tplSyncPosts();
  const tmp=st.posts[i];st.posts[i]=st.posts[j];st.posts[j]=tmp;
  /* اسامی هم با پست جابه‌جا شوند */
  Object.keys(S.boards).forEach(k=>{
    [0,1].forEach(s=>{
      const b=S.boards[k];
      if(Array.isArray(b['s'+s])){
        const t=b['s'+s][i];b['s'+s][i]=b['s'+s][j];b['s'+s][j]=t;
      }
    });
  });
  save();renderTplPosts();renderBoard();
}
function tplAddPost(){
  const st=S.settings;
  if(st.posts.length>=6){toast('حداکثر ۶ پست');return;}
  tplSyncPosts();
  st.posts.push('پست '+(st.posts.length+1));
  renderTplPosts();
}
function tplDelPost(i){
  const st=S.settings;
  if(st.posts.length<=1){toast('حداقل یک پست لازم است');return;}
  tplSyncPosts();
  if(!confirm('پست «'+st.posts[i]+'» حذف شود؟ اسامی آن در لوحه‌ها هم پاک می‌شود.'))return;
  st.posts.splice(i,1);
  Object.keys(S.boards).forEach(k=>{
    [0,1].forEach(s=>{const b=S.boards[k];if(Array.isArray(b['s'+s]))b['s'+s].splice(i,1);});
  });
  renderTplPosts();renderBoard();
}
function saveTemplate(){
  const st=S.settings;
  st.bannerText=$('#tpl-banner').value.trim()||DEF_BANNER;
  st.bannerShow=$('#tpl-banner-show').checked;
  st.panelTitle=$('#tpl-paneltitle').value.trim()||'لوحه نگهبانی سایت';
  st.shiftNames=[$('#tpl-shift1').value.trim()||'روز',$('#tpl-shift2').value.trim()||'شب'];
  st.lineMode=$('#tpl-linemode').value==='between'?'between':'under';
  st.spareLine=$('#tpl-spare').checked;
  st.printLayout=$('#tpl-layout').value==='stacked'?'stacked':'side';
  st.paper=$('#tpl-paper').value==='A5'?'A5':'A4';
  st.orient=$('#tpl-orient').value==='portrait'?'portrait':'landscape';
  st.logoShow=$('#tpl-logoshow').checked;
  st.fillPage=$('#tpl-fillpage').checked;
  const vals=$$('#tpl-posts input').map(inp=>inp.value.trim()).filter(v=>v);
  if(!vals.length){toast('حداقل یک پست لازم است');return;}
  st.posts=vals;
  Object.keys(S.boards).forEach(k=>{
    [0,1].forEach(s=>{
      const b=S.boards[k];
      if(Array.isArray(b['s'+s])){
        while(b['s'+s].length<vals.length)b['s'+s].push([]);
        b['s'+s]=b['s'+s].slice(0,vals.length);
      }
    });
  });
  save();$('#tpl-mask').classList.remove('open');renderBoard();refreshHeader();
  toast('قالب ذخیره شد ✓');
}
function resetTemplate(){
  if(!confirm('قالب به حالت پیش‌فرض برگردد؟ (اسامی لوحه‌ها دست‌نخورده می‌مانند)'))return;
  const logo=S.settings.logo;
  S.settings=defaultSettings();
  S.settings.logo=logo;
  save();$('#tpl-mask').classList.remove('open');renderBoard();refreshHeader();
  toast('قالب پیش‌فرض شد');
}

/* ================== پرسنل ================== */
let editPid=null;
function renderPersonnel(){
  const list=$('#personnel-list');
  const q=($('#per-search')?.value||'').trim();
  const items=S.personnel.filter(p=>!q||p.name.includes(q));
  if(!items.length){
    list.innerHTML=`<div class="hint" style="padding:20px;text-align:center">هنوز کسی اضافه نشده است.<br>با دکمه بالا نام نگهبان‌ها را وارد کن.</div>`;
  }else{
    list.innerHTML=items.map(p=>`
      <div class="p-row">
        <span class="p-av">${esc(p.name.trim()[0]||'؟')}</span>
        <span class="nm ${p.active?'':'off'}">${esc(p.name)}</span>
        <span class="chip ${p.active?'on':'off'}">${p.active?'فعال':'غیرفعان'}</span>
        <button class="icon-btn" data-edit="${p.id}" title="ویرایش">${IC.edit}</button>
        <button class="icon-btn ${p.active?'':'red'}" data-toggle="${p.id}" title="فعال/غیرفعان">${IC.check}</button>
        <button class="icon-btn red" data-del="${p.id}" title="حذف">${IC.trash}</button>
      </div>`).join('');
  }
  $('#per-count').textContent=toFa(S.personnel.length)+' نفر ('+toFa(S.personnel.filter(p=>p.active).length)+' فعال)';
}
function addPerson(){
  const inp=$('#per-input');
  const name=inp.value.trim().replace(/\s+/g,' ');
  if(!name){toast('نام را وارد کن');return;}
  if(S.personnel.some(p=>p.name===name)){toast('این نام قبلاً اضافه شده');return;}
  S.personnel.push({id:uid(),name:name,active:true});
  inp.value='';save();renderPersonnel();toast('«'+name+'» اضافه شد');
}
function personAction(e){
  const ed=e.target.closest('[data-edit]'),tg=e.target.closest('[data-toggle]'),dl=e.target.closest('[data-del]');
  if(ed){
    editPid=ed.dataset.edit;
    const p=S.personnel.find(x=>x.id===editPid);
    $('#edit-name').value=p.name;
    openSheet('#sheet-edit','#mask-edit');
    setTimeout(()=>$('#edit-name').focus(),300);
  }else if(tg){
    const p=S.personnel.find(x=>x.id===tg.dataset.toggle);
    p.active=!p.active;save();renderPersonnel();
  }else if(dl){
    const p=S.personnel.find(x=>x.id===dl.dataset.del);
    if(confirm('حذف «'+p.name+'»؟ (اسامی داخل لوحه‌های قبلی می‌ماند)')){
      S.personnel=S.personnel.filter(x=>x.id!==p.id);save();renderPersonnel();
    }
  }
}
function renameEverywhere(oldN,newN){
  Object.keys(S.boards).forEach(k=>{
    const b=S.boards[k];
    [0,1].forEach(s=>{
      if(!Array.isArray(b['s'+s]))return;
      b['s'+s]=b['s'+s].map(a=>Array.isArray(a)?a.map(x=>x===oldN?newN:x):a);
    });
  });
}

/* ================== آمار ================== */
let statMode='tot';
function renderStats(){
  const pre=boardMonthPrefix();
  const agg={};
  Object.keys(S.boards).forEach(k=>{
    if(!k.startsWith(pre))return;
    const b=S.boards[k];
    [0,1].forEach(s=>{
      (b['s'+s]||[]).forEach(a=>{
        if(!Array.isArray(a))return;
        a.forEach(n=>{
          if(!n)return;
          if(!agg[n])agg[n]={tot:0,s0:0,s1:0};
          agg[n].tot++;agg[n]['s'+s]++;
        });
      });
    });
  });
  const names=Object.keys(agg);
  const{jy,jm}=parseDayKey(S.activeDay);
  $('#stats-sub').textContent=monthLabel(jy,jm);
  if(!names.length){
    $('#stats-body').innerHTML='<div class="hint" style="padding:20px;text-align:center">در این ماه هنوز شیفت ثبت نشده است.</div>';
    return;
  }
  names.sort((a,c)=>agg[c][statMode]-agg[a][statMode]);
  const max=Math.max(...names.map(n=>agg[n][statMode]),1);
  $('#stats-body').innerHTML=names.map(n=>{
    const v=agg[n][statMode];
    return`<div class="st-row"><span class="st-name">${esc(n)}</span>
      <span class="st-bar-w"><span class="st-bar" style="width:${Math.round(v/max*100)}%"></span></span>
      <span class="st-num">${toFa(v)}</span></div>`;
  }).join('');
  $$('#stat-seg button').forEach(btn=>btn.classList.toggle('active',btn.dataset.m===statMode));
}

/* ================== تنظیمات ================== */
let deferredPrompt=null;
function renderSettings(){
  const lp=$('#logo-prev');
  lp.innerHTML=S.settings.logo?`<img src="${S.settings.logo}" alt="لوگو">`:'<span class="hint">جای لوگو</span>';
  $('#btn-install').style.display=deferredPrompt?'':'none';
}
function pickLogo(){
  const inp=$('#logo-file');
  inp.onchange=()=>{
    const f=inp.files[0];if(!f)return;
    if(!/^image\//.test(f.type)){toast('فقط تصویر');return;}
    const rd=new FileReader();
    rd.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        const M=256,r=img.width/img.height;
        let w=img.width,h=img.height;
        if(w>h&&w>M){w=M;h=M/r;}else if(h>M){h=M;w=M*r;}
        const cv=document.createElement('canvas');cv.width=w;cv.height=h;
        cv.getContext('2d').drawImage(img,0,0,w,h);
        S.settings.logo=cv.toDataURL('image/png');
        save();renderSettings();refreshHeader();toast('لوگو ذخیره شد');
      };
      img.src=rd.result;
    };
    rd.readAsDataURL(f);inp.value='';
  };
  inp.click();
}
function removeLogo(){S.settings.logo=null;save();renderSettings();refreshHeader();toast('لوگو حذف شد');}
function backupJSON(){
  const blob=new Blob([JSON.stringify(S,null,1)],{type:'application/json'});
  dlBlob(blob,'پشتیبان-لوحه-نگهبانی.json');toast('فایل پشتیبان دانلود شد');
}
function restoreJSON(){
  const inp=$('#restore-file');
  inp.onchange=()=>{
    const f=inp.files[0];if(!f)return;
    const rd=new FileReader();
    rd.onload=()=>{
      try{
        const d=JSON.parse(rd.result);
        if(!d||!Array.isArray(d.personnel)||!d.settings)throw 0;
        S=d;S.settings=Object.assign(defaultSettings(),S.settings||{});
        if(!S.boards)S.boards={};
        if(!S.activeDay)S.activeDay=todayKey();
        save();switchTab('board');refreshHeader();toast('بازیابی انجام شد ✓');
      }catch(e){toast('فایل پشتیبان معتبر نیست');}
    };
    rd.readAsText(f);inp.value='';
  };
  inp.click();
}
function resetAll(){
  if(!confirm('همه‌ی داده‌ها (پرسنل، لوحه‌ها، تنظیمات) پاک شوند؟'))return;
  if(!confirm('مطمئنی؟ این کار برگشت ندارد — اگر پشتیبان نگرفتی اول بگیر!'))return;
  localStorage.removeItem(LS_KEY);loadState();switchTab('board');refreshHeader();toast('همه‌چیز پاک شد');
}
/* داخل اپ اندروید (WebView) دانلود blob کار نمی‌کند؛ خروجی به data-URI تبدیل می‌شود
   تا DownloadListener بومی فایل را در پوشه Downloads ذخیره کند */
const IN_APP=navigator.userAgent.includes('lohhe-app');
function dlBlob(blob,name){
  const a=document.createElement('a');
  if(IN_APP){
    const r=new FileReader();
    r.onload=()=>{a.href=r.result;a.download=name;document.body.appendChild(a);a.click();a.remove();toast('فایل در پوشه Downloads ذخیره شد');};
    r.readAsDataURL(blob);
    return;
  }
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);
}

/* ================== خروجی‌ها ================== */
function fname(){
  const{jy,jm,jd}=parseDayKey(S.activeDay);
  return'لوحه-نگهبانی-'+toFa(jy)+'-'+toFa(pad2(jm))+'-'+toFa(pad2(jd));
}
function globalMaxNames(){
  const b=getBoard(S.activeDay);
  let m=1;
  [0,1].forEach(s=>(b['s'+s]||[]).forEach(a=>{if(a.length>m)m=a.length;}));
  return m;
}
function namesHTMLPrint(arr,cellH,fill){
  const st=S.settings;
  const cls=['namesc'];
  if(arr.length>=2&&st.lineMode!=='none'){cls.push('multi');if(st.lineMode==='between')cls.push('between');}
  let inner='';
  arr.forEach(n=>{inner+=`<div class="nm">${esc(n)}</div>`;});
  if(st.spareLine&&arr.length)inner+='<div class="nm spare"></div>';
  if(!arr.length)inner='<div class="nm" style="opacity:.4">—</div>';
  /* حالت fill: ارتفاع با CSS سیال توسط جدول تنظیم می‌شود، نه پیکسل ثابت */
  const h=fill?'':'height:'+cellH+'px';
  return`<td class="${cls.join(' ')}" style="${h}"><div style="display:flex;flex-direction:column;justify-content:space-around;height:100%">${inner}</div></td>`;
}
function panelHTMLPrint(s,cellH,fill){
  const st=S.settings;
  const b=getBoard(S.activeDay);
  let posts='',cells='';
  st.posts.forEach((p,i)=>{
    posts+=`<th>${esc(p)}</th>`;
    cells+=namesHTMLPrint(b['s'+s][i],cellH,fill);
  });
  return`<div class="panel-pr">
    <table class="pr-tb">
      <tr class="hd"><th class="ph-t"${st.posts.length-2>1?` colspan="${st.posts.length-2}"`:''}>${esc(st.panelTitle)}</th><th>شیفت ${esc(st.shiftNames[s]||'')}</th><th>${esc(dateLabel(S.activeDay))}</th></tr>
      <tr class="posts">${posts}</tr>
      <tr class="namesrow">${cells}</tr>
    </table>
  </div>`;
}
/* ابعاد کاغذ بر حسب پیکسل (۹۶dpi) — [عرض، ارتفاع] */
const PAGE_PX={A4:{portrait:[794,1123],landscape:[1123,794]},A5:{portrait:[559,794],landscape:[794,559]}};
/* ابعاد بر حسب پوینت برای jsPDF */
const PAGE_PT={A4:{portrait:[595,842],landscape:[842,595]},A5:{portrait:[420,595],landscape:[595,420]}};
function pageSpec(){
  const st=S.settings;
  const orient=st.orient==='portrait'?'portrait':'landscape';
  const paper=st.paper==='A5'?'A5':'A4';
  const[pageW,pageH]=PAGE_PX[paper][orient];
  /* A5 دقیقاً نصف مساحت A4: همه کادرها و فونت‌ها با همین نسبت خودکار تنظیم می‌شوند */
  const sc=paper==='A5'?0.7071:1;
  return{orient:orient,paper:paper,pageW:pageW,pageH:pageH,sc:sc};
}
function printableHTML(pg,cellH,fill){
  const st=S.settings;
  pg=pg||pageSpec();
  const stacked=st.printLayout==='stacked';
  if(!fill&&cellH==null){
    if(st.fillPage){
      /* حالت پرکردن کاغذ: سلول‌ها تا انتهای صفحه کشیده می‌شوند */
      const chrome=((st.bannerShow?80:0)+90+(stacked?14:0)+52)*pg.sc;
      cellH=Math.max(120*pg.sc,Math.floor((pg.pageH-24*pg.sc-chrome)/(stacked?2:1)));
    }else{
      /* حالت خودکار: ارتفاع هر خانه بر اساس بیشترین تعداد نگهبان آن روز
         (هر اسم ≈ ۴۲px + فاصله) — نه کشیدگی تا پر شدن کاغذ */
      const rows=Math.max(globalMaxNames()+(st.spareLine?1:0),1);
      cellH=Math.max(130*pg.sc,Math.ceil(rows*42*pg.sc+16*pg.sc));
    }
  }
  const logo=(st.logoShow&&st.logo)?`<span class="b-logo"><img src="${st.logo}"></span>`:'';
  const banner=st.bannerShow?`<div class="pr-banner">${logo}${esc(st.bannerText)}</div>`:'';
  /* ردیف امضاها در پایین فرم */
  const sign=`<div class="pr-sign"><span>امضای مسئول شیفت ${esc(st.shiftNames[0]||'روز')}</span><span>امضای مسئول شیفت ${esc(st.shiftNames[1]||'شب')}</span></div>`;
  return`<div class="print-sheet${fill?' fill':''}" dir="rtl"${pg.sc!==1?` style="--sc:${pg.sc}"`:''}>
    ${banner}
    <div class="pr-panels ${stacked?'stacked':''}">
      ${panelHTMLPrint(0,cellH,fill)}
      ${panelHTMLPrint(1,cellH,fill)}
    </div>
    ${sign}
  </div>`;
}
/* رندر در ظرف مخفی، اندازه‌گیری ارتفاع واقعی و تنظیم خودکار ارتفاع سلول‌ها
   تا خروجی سرریز نکند؛ در حالت «پرکردن کاغذ» تا لبه صفحه پر می‌شود */
function fitPrintHTML(force){
  const fill=force!=null?force:!!S.settings.fillPage;
  const pg=pageSpec();
  const stacked=S.settings.printLayout==='stacked';
  const wrap=$('#capWrap');
  const per=stacked?2:1;
  let cellH=null;
  for(let i=0;i<4;i++){
    wrap.style.width=pg.pageW+'px';
    wrap.innerHTML=printableHTML(pg,cellH,fill);
    const node=wrap.firstElementChild;
    const d=node.scrollHeight-pg.pageH;
    if(fill){
      if(Math.abs(d)<=4)break;
    }else{
      if(d<=4)break; /* حالت خودکار: فقط سرریز اصلاح می‌شود، کوتاه‌ماندن اشکال نیست */
    }
    cellH=Math.max(80*pg.sc,Math.floor(((wrap.querySelector('.namesc')?.offsetHeight)||300*pg.sc)-Math.ceil(d/per)));
  }
  return wrap.firstElementChild.outerHTML;
}
async function captureBoard(){
  if(typeof html2canvas==='undefined'){toast('کتابخانه بارگذاری نشده');return null;}
  await(document.fonts?document.fonts.ready:Promise.resolve());
  const pg=pageSpec();
  const wrap=$('#capWrap');
  wrap.style.width=pg.pageW+'px';
  const html=fitPrintHTML(); /* در همان wrap رندر و اندازه‌گیری شده */
  const node=wrap.firstElementChild;
  const canvas=await html2canvas(node,{scale:2,backgroundColor:'#ffffff',useCORS:true,logging:false});
  return{canvas:canvas,orient:pg.orient,paper:pg.paper};
}
async function exportPDF(){
  toast('در حال ساخت PDF…');
  const cap=await captureBoard();
  if(!cap)return;
  const{jsPDF}=window.jspdf;
  const{canvas,orient,paper}=cap;
  const[ptW,ptH]=PAGE_PT[paper][orient];
  const doc=new jsPDF({orientation:orient,unit:'pt',format:paper==='A5'?'a5':'a4'});
  const pxPerPt=canvas.width/ptW;
  const sliceH=Math.floor(ptH*pxPerPt);
  let y=0,page=0;
  while(y<canvas.height-2){
    const h=Math.min(sliceH,canvas.height-y);
    const cv=document.createElement('canvas');
    cv.width=canvas.width;cv.height=h;
    const cx=cv.getContext('2d');
    cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,h);
    cx.drawImage(canvas,0,y,canvas.width,h,0,0,canvas.width,h);
    if(page>0)doc.addPage();
    doc.addImage(cv.toDataURL('image/jpeg',.92),'JPEG',0,0,ptW,h/pxPerPt);
    y+=h;page++;
  }
  if(IN_APP){
    const a=document.createElement('a');
    a.href=doc.output('datauristring');a.download=fname()+'.pdf';
    document.body.appendChild(a);a.click();a.remove();
  }else{
    doc.save(fname()+'.pdf');
  }
  toast('PDF ساخته شد ✓');
}
async function exportPNG(){
  toast('در حال ساخت تصویر…');
  const cap=await captureBoard();
  if(!cap)return;
  cap.canvas.toBlob(bl=>{
    dlBlob(bl,fname()+'.png');
    toast('تصویر ساخته شد ✓');
  },'image/png');
}
function exportExcel(){
  if(typeof XLSX==='undefined'){toast('کتابخانه بارگذاری نشده');return;}
  const st=S.settings;
  const b=getBoard(S.activeDay);
  const nP=st.posts.length;
  const nCols=nP*2+1;
  const L=Math.max(globalMaxNames(),1);
  const aoa=[];
  const merges=[];
  let r=0;
  if(st.bannerShow){
    const row=Array(nCols).fill('');row[0]=st.bannerText;
    aoa.push(row);merges.push({s:{r:r,c:0},e:{r:r,c:nCols-1}});r++;
  }
  const rTtl=r;
  const ttl=[];
  ttl.push(st.panelTitle);
  for(let i=1;i<nP;i++)ttl.push('');
  ttl.push('');
  ttl.push(st.panelTitle);
  for(let i=1;i<nP;i++)ttl.push('');
  aoa.push(ttl);r++;
  const rShift=r;
  const sh=[];
  sh.push('شیفت '+st.shiftNames[0]);
  sh.push(dateLabel(S.activeDay));
  for(let i=2;i<nP;i++)sh.push('');
  sh.push('');
  sh.push('شیفت '+st.shiftNames[1]);
  sh.push(dateLabel(S.activeDay));
  for(let i=2;i<nP;i++)sh.push('');
  aoa.push(sh);r++;
  const rPosts=r;
  const pr=[];
  st.posts.forEach(p=>pr.push(p));
  pr.push('');
  st.posts.forEach(p=>pr.push(p));
  aoa.push(pr);r++;
  for(let li=0;li<L;li++){
    const row=[];
    [0,1].forEach((s,si)=>{
      st.posts.forEach((p,i)=>{row.push((b['s'+s][i]||[])[li]||'');});
      if(si===0)row.push('');
    });
    aoa.push(row);r++;
  }
  merges.push({s:{r:rTtl,c:0},e:{r:rShift,c:nP-1}});
  merges.push({s:{r:rTtl,c:nP+1},e:{r:rShift,c:nCols-1}});
  merges.push({s:{r:rShift,c:1},e:{r:rShift,c:nP-1}});
  merges.push({s:{r:rShift,c:nP+2},e:{r:rShift,c:nCols-1}});
  const cols=[];
  st.posts.forEach(()=>cols.push({wch:16}));
  cols.push({wch:3});
  st.posts.forEach(()=>cols.push({wch:16}));
  const ws=XLSX.utils.aoa_to_sheet(aoa);
  ws['!merges']=merges;
  ws['!cols']=cols;
  ws['!views']=[{RTL:true}];
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,'لوحه روز');
  XLSX.writeFile(wb,fname()+'.xlsx');
  toast('فایل اکسل ساخته شد ✓');
}
async function doPrint(){
  if(IN_APP){toast('در اپ اندروید از خروجی PDF استفاده کنید');return;}
  const pg=pageSpec();
  /* اندازه و جهت کاغذ چاپگر طبق انتخاب کاربر */
  let pr=$('#pageRule');
  if(!pr){pr=document.createElement('style');pr.id='pageRule';document.head.appendChild(pr);}
  pr.textContent=`@page{size:${pg.paper} ${pg.orient};margin:0}`;
  /* چاپ مستقیم: جدول با CSS سیال کل کاغذ را پر می‌کند (مستقل از اندازه/جهت دیالوگ چاپگر) */
  $('#printArea').innerHTML=printableHTML(null,null,true);
  window.print();
}

/* ================== رخدادها و شروع ================== */
function refreshHeader(){
  $('#hdr-org').textContent=S.settings.bannerText;
  const lp=$('#hdr-logo');
  lp.innerHTML=S.settings.logo?`<img src="${S.settings.logo}" alt="لوگو">`:'<span class="logo-ph">جای<br>لوگو</span>';
}
function bindEvents(){
  /* تب‌ها */
  TABS.forEach(t=>$('#tab-'+t)?.addEventListener('click',()=>switchTab(t)));
  /* ماه و روز */
  $('#m-prev').addEventListener('click',()=>navMonth(-1));
  $('#m-next').addEventListener('click',()=>navMonth(1));
  $('#btn-today').addEventListener('click',goToday);
  $('#day-grid').addEventListener('click',e=>{
    const c=e.target.closest('.day-chip');
    if(c&&c.dataset.k)selectDay(c.dataset.k);
  });
  $('#btn-copy-prev-day').addEventListener('click',copyPrevDay);
  $('#btn-clear-day').addEventListener('click',clearDay);
  $('#btn-template').addEventListener('click',openTemplate);
  $('#btn-template2').addEventListener('click',openTemplate);
  /* خروجی‌ها */
  $('#ex-pdf').addEventListener('click',exportPDF);
  $('#ex-xls').addEventListener('click',exportExcel);
  $('#ex-png').addEventListener('click',exportPNG);
  $('#ex-print').addEventListener('click',doPrint);
  /* پنل‌ها: عنوان/سرستون = تغییر نام، سلول = انتخاب نگهبان */
  $('#panels-wrap').addEventListener('click',e=>{
    const panel=e.target.closest('.panel');
    if(!panel)return;
    const ttl=e.target.closest('.ph-t');
    if(ttl){openTitleRename();return;}
    const hd=e.target.closest('.pcol-h');
    if(hd){
      openPostRename([...hd.parentNode.children].indexOf(hd));
      return;
    }
    const cell=e.target.closest('.pcell');
    if(!cell)return;
    const pcol=cell.closest('.pcol');
    if(!pcol)return;
    const idx=[...pcol.parentNode.children].indexOf(pcol);
    openPicker(+panel.dataset.s,idx);
  });
  /* شیت انتخاب چندنفره */
  $('#pick-search').addEventListener('input',e=>renderPickList(e.target.value));
  $('#pick-list').addEventListener('click',e=>{
    const it=e.target.closest('.p-item');if(!it)return;
    const nm=it.dataset.name;
    const ix=pickSel.indexOf(nm);
    if(ix>=0)pickSel.splice(ix,1);else pickSel.push(nm);
    renderPickSel();renderPickList($('#pick-search').value);
  });
  $('#sel-chips').addEventListener('click',e=>{
    const b=e.target.closest('[data-ri]');
    if(!b)return;
    pickSel.splice(+b.dataset.ri,1);
    renderPickSel();renderPickList($('#pick-search').value);
  });
  $('#pick-save').addEventListener('click',()=>{
    if(!pickCtx)return;
    const b=getBoard(S.activeDay);
    b['s'+pickCtx.s][pickCtx.i]=pickSel.slice();
    save();closeSheets();renderBoard();
    toast(pickSel.length?('ثبت شد — '+toFa(pickSel.length)+' نفر ✓'):'خانه خالی شد');
  });
  $('#pick-clear').addEventListener('click',()=>{
    if(!pickCtx)return;
    const b=getBoard(S.activeDay);
    b['s'+pickCtx.s][pickCtx.i]=[];
    save();closeSheets();renderBoard();
  });
  $$('.mask').forEach(m=>m.addEventListener('click',closeSheets));
  $$('.sheet .x').forEach(x=>x.addEventListener('click',closeSheets));
  /* پرسنل */
  $('#per-add').addEventListener('click',addPerson);
  $('#per-input').addEventListener('keydown',e=>{if(e.key==='Enter')addPerson();});
  $('#personnel-list').addEventListener('click',personAction);
  $('#edit-save').addEventListener('click',()=>{
    const p=S.personnel.find(x=>x.id===editPid);if(!p)return;
    const v=$('#edit-name').value.trim().replace(/\s+/g,' ');
    if(!v){toast('نام خالی است');return;}
    const old=p.name;p.name=v;
    renameEverywhere(old,v);
    save();closeSheets();renderPersonnel();toast('نام ویرایش شد');
  });
  $('#per-search').addEventListener('input',renderPersonnel);
  /* آمار */
  $('#stat-seg').addEventListener('click',e=>{
    const b=e.target.closest('button[data-m]');if(!b)return;
    statMode=b.dataset.m;renderStats();
  });
  /* تنظیمات */
  $('#logo-prev').addEventListener('click',pickLogo);
  $('#btn-logo').addEventListener('click',pickLogo);
  $('#btn-logo-del').addEventListener('click',removeLogo);
  $('#btn-backup').addEventListener('click',backupJSON);
  $('#btn-restore').addEventListener('click',restoreJSON);
  $('#btn-reset').addEventListener('click',resetAll);
  $('#btn-install').addEventListener('click',async()=>{
    if(!deferredPrompt)return;
    deferredPrompt.prompt();
    const{outcome}=await deferredPrompt.userChoice;
    if(outcome==='accepted'){toast('اپ نصب شد ✓');deferredPrompt=null;renderSettings();}
  });
  /* قالب */
  $('#tpl-save').addEventListener('click',saveTemplate);
  $('#tpl-cancel').addEventListener('click',()=>$('#tpl-mask').classList.remove('open'));
  $('#tpl-addpost').addEventListener('click',tplAddPost);
  $('#tpl-posts').addEventListener('click',e=>{
    const up=e.target.closest('[data-up]'),dn=e.target.closest('[data-down]');
    if(up&&!up.disabled){tplMove(+up.dataset.up,-1);return;}
    if(dn&&!dn.disabled){tplMove(+dn.dataset.down,1);return;}
    const b=e.target.closest('[data-delpost]');
    if(b)tplDelPost(+b.dataset.delpost);
  });
  $('#tpl-reset').addEventListener('click',resetTemplate);
  /* تغییر نام محل از روی لوحه */
  $('#post-save').addEventListener('click',savePostRename);
  $('#post-name').addEventListener('keydown',e=>{if(e.key==='Enter')savePostRename();});
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();deferredPrompt=e;
    if(curTab==='settings')renderSettings();
  });
}
function initSW(){
  if(!('serviceWorker'in navigator))return;
  if(!location.protocol.startsWith('http'))return;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
function main(){
  loadState();
  document.body.insertAdjacentHTML('beforeend','<div id="toast" class="toast"></div>');
  bindEvents();
  refreshHeader();
  /* خودآزمایی تقویم */
  const chk=toJalaali(2026,3,21);
  const chk2=toJalaali(2026,12,5);
  const mL1=jalMonthLen(1403,12),mL2=jalMonthLen(1405,12),mL3=jalMonthLen(1405,7);
  if(chk.jy!==1405||chk.jm!==1||chk.jd!==1)console.warn('Jalali self-test #1 failed',chk);
  if(chk2.jy!==1405||chk2.jm!==9||chk2.jd!==14)console.warn('Jalali self-test #2 failed',chk2);
  if(mL1!==30||mL2!==29||mL3!==30)console.warn('Jalali month-length failed',mL1,mL2,mL3);
  switchTab('board');
  initSW();
}
document.addEventListener('DOMContentLoaded',main);
