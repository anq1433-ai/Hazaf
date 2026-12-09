/* open-mic family voice: every device in the family talks to every other (WebRTC), Firebase carries the handshake */
window.VOICE=(function(){
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun2.l.google.com:19302']}]};
const me='v'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let rp=null,db=null,stream=null,muted=false,started=false,btn=null,state='off';const pcs={};
let myKid=null,look=()=>null;const pk={},silenced=new Set();let box=null;
function who(k,fn){myKid=k;if(fn)look=fn;if(db&&rp)db.ref(rp+'peers/'+me).update({k:myKid}).catch(()=>{});upd()}
function ui(pos){if(btn)return;box=document.createElement('div');box.style.cssText='position:fixed;z-index:60;display:flex;flex-direction:column;align-items:center;gap:10px;'+(pos||'right:14px;bottom:max(16px,env(safe-area-inset-bottom))');
  btn=document.createElement('button');btn.type='button';btn.setAttribute('aria-label','المايك');
  btn.style.cssText='position:relative;width:60px;height:56px;border-radius:10px;border:0;background:#237841;color:#fff;font-size:28px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:inset 0 -6px 0 rgba(0,0,0,.22),0 4px 0 rgba(0,0,0,.18)';
  btn.innerHTML='<span>🎤</span>';
  const chips=document.createElement('div');chips.className='vchips';chips.style.cssText='display:flex;flex-direction:column;gap:8px';
  box.addEventListener('pointerdown',e=>e.stopPropagation());
  btn.addEventListener('click',e=>{e.stopPropagation();if(!started)return;if(!stream){retry();return}muted=!muted;stream.getAudioTracks().forEach(t=>t.enabled=!muted);upd()});
  box.append(btn,chips);document.body.appendChild(box);upd()}
function upd(){if(!btn)return;btn.querySelector('span').textContent=!started?'🎤':!stream?'🚫':muted?'🔇':'🎤';btn.style.background=!started||!stream||muted?'#8a8f96':'#237841';
  const chips=box.querySelector('.vchips');chips.innerHTML='';
  for(const id in pcs){const pc=pcs[id];if(pc.connectionState!=='connected')continue;const k=look(pk[id]);const c=document.createElement('button');c.type='button';c.setAttribute('aria-label','كتم');
    const off=silenced.has(id);c.style.cssText='position:relative;width:52px;height:52px;border-radius:10px;border:3px solid '+(off?'#D01012':'#fff')+';background:#fff center/contain no-repeat;box-shadow:0 3px 0 rgba(0,0,0,.18);cursor:pointer;padding:0';
    if(k&&k.src)c.style.backgroundImage='url("'+k.src+'")';
    const s=document.createElement('span');s.textContent=off?'🔇':'🔊';s.style.cssText='position:absolute;bottom:-6px;left:-6px;font-size:16px;background:#fff;border-radius:50%;width:24px;height:24px;line-height:24px;box-shadow:0 2px 0 rgba(0,0,0,.15)';c.appendChild(s);
    c.onclick=e=>{e.stopPropagation();if(silenced.has(id))silenced.delete(id);else silenced.add(id);if(pc._a)pc._a.muted=silenced.has(id);upd()};chips.appendChild(c)}}
async function getMic(){try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});stream.getAudioTracks().forEach(t=>t.enabled=!muted);}catch(e){stream=null}}
async function retry(){await getMic();if(stream){for(const id of Object.keys(pcs)){drop(id);if(me<id)call(id)}}upd()}
const send=(id,m)=>db.ref(rp+'sig/'+id).push(Object.assign({from:me},m)).catch(()=>{});
function drop(id){const pc=pcs[id];if(!pc)return;delete pcs[id];try{pc.close()}catch(e){}if(pc._a){pc._a.srcObject=null;pc._a.remove()}upd()}
function mk(id){if(pcs[id])return pcs[id];const pc=new RTCPeerConnection(ICE);pc._q=[];
  if(stream)stream.getTracks().forEach(t=>pc.addTrack(t,stream));else pc.addTransceiver('audio',{direction:'recvonly'});
  pc.onicecandidate=e=>{if(e.candidate)send(id,{type:'ice',c:JSON.stringify(e.candidate.toJSON())})};
  pc.ontrack=e=>{let a=pc._a;if(!a){a=pc._a=document.createElement('audio');a.autoplay=true;a.setAttribute('playsinline','');document.body.appendChild(a)}a.muted=silenced.has(id);a.srcObject=e.streams&&e.streams[0]?e.streams[0]:new MediaStream([e.track]);a.play().catch(()=>{})};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'){drop(id);if(me<id)setTimeout(()=>call(id),1500)}upd()};
  pcs[id]=pc;return pc}
async function flush(pc){while(pc._q.length){try{await pc.addIceCandidate(pc._q.shift())}catch(e){}}}
async function call(id){if(pcs[id])return;const pc=mk(id);try{const o=await pc.createOffer();await pc.setLocalDescription(o);send(id,{type:'offer',sdp:o.sdp})}catch(e){drop(id)}}
async function handle(m){const id=m&&m.from;if(!id||id===me)return;try{
  if(m.type==='offer'){drop(id);const pc=mk(id);await pc.setRemoteDescription({type:'offer',sdp:m.sdp});await flush(pc);const a=await pc.createAnswer();await pc.setLocalDescription(a);send(id,{type:'answer',sdp:a.sdp})}
  else if(m.type==='answer'){const pc=pcs[id];if(pc&&pc.signalingState==='have-local-offer'){await pc.setRemoteDescription({type:'answer',sdp:m.sdp});await flush(pc)}}
  else if(m.type==='ice'){const pc=pcs[id];if(!pc)return;const c=JSON.parse(m.c);if(pc.remoteDescription)await pc.addIceCandidate(c);else pc._q.push(c)}}catch(e){}}
async function start(path){if(started||!path)return;started=true;rp=path+'voice/';upd();
  try{db=await GATE.DB()}catch(e){started=false;upd();return}
  await getMic();
  const meRef=db.ref(rp+'peers/'+me);await meRef.set({t:Date.now(),k:myKid||''});try{meRef.onDisconnect().remove();db.ref(rp+'sig/'+me).onDisconnect().remove()}catch(e){}
  db.ref(rp+'sig/'+me).on('child_added',s=>{const m=s.val();s.ref.remove().catch(()=>{});handle(m)});
  db.ref(rp+'peers').on('child_added',s=>{const id=s.key;const v=s.val()||{};pk[id]=v.k;if(id!==me&&me<id)call(id);upd()});
  db.ref(rp+'peers').on('value',s=>{const all=s.val()||{};for(const id in all)pk[id]=all[id]&&all[id].k;upd()});
  db.ref(rp+'peers').on('child_removed',s=>drop(s.key));
  addEventListener('pagehide',()=>{try{meRef.remove()}catch(e){}Object.keys(pcs).forEach(drop)});
  upd()}
/* the mic opens on the first touch (browsers need one), and stays open */
function arm(getPath,pos){ui(pos);const go=()=>{const p=getPath();if(p){removeEventListener('pointerdown',go,true);start(p)}};addEventListener('pointerdown',go,true)}
return{arm,start,who};})();
