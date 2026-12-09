/* family gate: 4-digit code. The link key (#k=) finds the family; the code opens its data; only the admin link (#a=) can set or change the code. */
window.GATE=(function(){
const FB_URL='https://hazaf-a8ce3-default-rtdb.europe-west1.firebasedatabase.app';
const P=new URLSearchParams(location.hash.slice(1)),KEY=P.get('k')||'',ADM=P.get('a')||'';
const ADMIN_H='372ef0ee637a7f1c0926ecd4c27ab74eb270406af6a7ae0411ad0935cbb1d61d';
const fnv=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const BASE='race/'+'rooms/'+fnv(KEY).toString(36)+fnv(KEY+'|hzfam').toString(36)+'-';
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const b64u=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
const LSK='hzPin_'+fnv(KEY).toString(36);
let db=null;
const LJ=u=>new Promise((r,j)=>{const e=document.createElement('script');e.src=u;e.onload=r;e.onerror=j;document.head.appendChild(e)});
async function DB(){if(db)return db;if(!window.firebase)await LJ('https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js');
  if(typeof firebase.database!=='function')await LJ('https://www.gstatic.com/firebasejs/10.12.5/firebase-database-compat.js');
  const app=firebase.apps.find(a=>a.name==='fam')||firebase.initializeApp({databaseURL:FB_URL,projectId:'hazaf-a8ce3'},'fam');db=app.database();return db}
const dataPath=async pin=>BASE+(await sha(KEY+'|'+pin+'|data')).slice(0,16)+'-';
const isAdmin=async()=>!!ADM&&(await sha(KEY+':admin:'+ADM))===ADMIN_H;
async function gateVal(){const d=await DB();return (await d.ref(BASE+'gate').once('value')).val()}
async function tryPin(pin){const g=await gateVal();if(!g||!g.v)return{ok:false,unset:true};
  if(g.v!==await sha(KEY+':pin:'+pin))return{ok:false};try{localStorage.setItem(LSK,pin)}catch(e){}return{ok:true,rp:await dataPath(pin)}}
async function seedFaces(rp){if(!(await isAdmin())||!window.KF)return;const d=await DB();
  const cur=(await d.ref(rp+'faces').once('value')).val()||{};if(['a','b','c','d'].every(id=>cur[id]&&cur[id].src))return;
  const ck=await crypto.subtle.importKey('raw',b64u(ADM),'AES-GCM',false,['decrypt']);
  const f=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u(window.KF.iv)},ck,b64u(window.KF.ct))));
  for(const m of (window.KC?KC.DEF:window.DEF_META||[])){if(cur[m.id]&&cur[m.id].src)continue;const v={src:f[m.id],cx:m.cx,chin:m.chin,ih:m.ih,body:m.body,kind:m.kind,skin:m.skin};if(m.name)v.name=m.name;await d.ref(rp+'faces/'+m.id).set(v)}}
async function setPin(newPin,oldPin){if(!(await isAdmin()))throw new Error('admin');const d=await DB();const nrp=await dataPath(newPin);
  if(oldPin&&oldPin!==newPin){const orp=await dataPath(oldPin);for(const k of['faces','items','scores']){const v=(await d.ref(orp+k).once('value')).val();if(v)await d.ref(nrp+k).set(v);await d.ref(orp+k).remove()}}
  await d.ref(BASE+'gate').set({v:await sha(KEY+':pin:'+newPin)});try{localStorage.setItem(LSK,newPin)}catch(e){}await seedFaces(nrp);return nrp}
/* keypad: check(code) resolves to a result to finish, or null to shake and try again */
function pad(title,check){return new Promise(res=>{let v='',busy=false;const o=document.createElement('div');o.className='gpad';
  o.innerHTML='<style>.gpad{position:fixed;inset:0;z-index:999;background:#f7f7f6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;font-family:Lalezar,system-ui,sans-serif;color:#2e3033;touch-action:manipulation}.gpad .t{font-size:56px;line-height:1}.gpad .d{display:flex;gap:16px;direction:ltr}.gpad .d i{width:22px;height:22px;border-radius:50%;border:3px solid #2e3033}.gpad .d i.on{background:#2e3033}.gpad .k{display:grid;grid-template-columns:repeat(3,74px);gap:14px;direction:ltr}.gpad button{height:74px;border-radius:50%;border:0;background:#fff;box-shadow:0 4px 0 #e1e3e6;font:30px system-ui;color:#2e3033;cursor:pointer}.gpad button:active{transform:translateY(3px);box-shadow:0 1px 0 #e1e3e6}.gpad .m{min-height:24px;font-size:22px;color:#cf3438}.gpad.sh .d{animation:gsh .4s}@keyframes gsh{25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}</style>'
   +'<div class="t"></div><div class="d"><i></i><i></i><i></i><i></i></div><div class="k"></div><div class="m"></div>';
  o.querySelector('.t').textContent=title;const K=o.querySelector('.k'),dots=()=>o.querySelectorAll('.d i').forEach((e,i)=>e.classList.toggle('on',i<v.length));
  ['1','2','3','4','5','6','7','8','9','','0','⌫'].forEach(c=>{const b=document.createElement('button');b.textContent=c;if(!c)b.style.visibility='hidden';b.setAttribute('aria-label',c==='⌫'?'مسح':c);
    b.onclick=async()=>{if(busy)return;if(c==='⌫')v=v.slice(0,-1);else if(v.length<4)v+=c;dots();
      if(v.length===4){busy=true;let r=null;try{r=await check(v)}catch(e){r=null}if(r!==null&&r!==undefined&&r!==false){o.remove();res(r);return}
        v='';dots();o.querySelector('.m').textContent='✕';o.classList.remove('sh');void o.offsetWidth;o.classList.add('sh');busy=false}};K.appendChild(b)});
  document.body.appendChild(o)})}
async function open(){/* resolves with the family's data path once the right code is in */
  let saved='';try{saved=localStorage.getItem(LSK)||''}catch(e){}
  const admin=await isAdmin().catch(()=>false);
  try{if(saved){const r=await tryPin(saved);if(r.ok){if(admin)await seedFaces(r.rp);return r.rp}}}catch(e){}
  let g=null;try{g=await gateVal()}catch(e){}
  if((!g||!g.v)&&admin)return pad('🔑',async v=>await setPin(v,null));
  return pad('🔒',async v=>{const r=await tryPin(v);if(!r.ok)return null;if(admin)await seedFaces(r.rp);return r.rp});}
async function change(){if(!(await isAdmin()))return false;let old='';try{old=localStorage.getItem(LSK)||''}catch(e){}
  let done=false;const box=pad('🔑',async v=>{await setPin(v,old);return v});
  const x=document.createElement('button');x.textContent='✕';x.setAttribute('aria-label','إلغاء');x.style.cssText='position:fixed;top:16px;left:16px;z-index:1000;width:52px;height:52px;border-radius:50%;border:0;background:#fff;box-shadow:0 3px 0 #e1e3e6;font-size:22px';
  document.body.appendChild(x);const cancel=new Promise(r=>{x.onclick=()=>{const g=document.querySelector('.gpad');if(g)g.remove();r(false)}});
  const v=await Promise.race([box,cancel]);x.remove();return v}
return{KEY,BASE,open,change,isAdmin,DB};})();
