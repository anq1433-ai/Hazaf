/* open-mic family voice: every device in the family talks to every other (WebRTC), Firebase carries the handshake */
window.VOICE=(function(){
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun2.l.google.com:19302']}]};
const me='v'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let rp=null,db=null,stream=null,muted=false,started=false,btn=null,state='off';const pcs={};
function ui(pos){if(btn)return;btn=document.createElement('button');btn.type='button';btn.setAttribute('aria-label','المايك');
  btn.style.cssText='position:fixed;z-index:60;width:58px;height:58px;border-radius:50%;border:0;background:#fff;box-shadow:0 4px 0 #e1e3e6;font-size:26px;display:flex;align-items:center;justify-content:center;cursor:pointer;'+(pos||'right:14px;bottom:max(16px,env(safe-area-inset-bottom))');
  btn.innerHTML='<span>🎤</span><b style="position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;border-radius:11px;background:#2f9e3f;color:#fff;font:bold 13px/22px system-ui;padding:0 5px;display:none"></b>';
  btn.addEventListener('pointerdown',e=>e.stopPropagation());
  btn.addEventListener('click',e=>{e.stopPropagation();if(!started)return;if(!stream){retry();return}muted=!muted;stream.getAudioTracks().forEach(t=>t.enabled=!muted);upd()});
  document.body.appendChild(btn);upd()}
function upd(){if(!btn)return;const n=Object.values(pcs).filter(p=>p.connectionState==='connected').length;
  btn.querySelector('span').textContent=!started?'🎤':!stream?'🚫':muted?'🔇':'🎤';btn.style.background=started&&stream&&!muted?'#e9f7ec':'#fff';
  const b=btn.querySelector('b');b.textContent=n;b.style.display=n?'block':'none'}
async function getMic(){try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});stream.getAudioTracks().forEach(t=>t.enabled=!muted);}catch(e){stream=null}}
async function retry(){await getMic();if(stream){for(const id of Object.keys(pcs)){drop(id);if(me<id)call(id)}}upd()}
const send=(id,m)=>db.ref(rp+'sig/'+id).push(Object.assign({from:me},m)).catch(()=>{});
function drop(id){const pc=pcs[id];if(!pc)return;delete pcs[id];try{pc.close()}catch(e){}if(pc._a){pc._a.srcObject=null;pc._a.remove()}upd()}
function mk(id){if(pcs[id])return pcs[id];const pc=new RTCPeerConnection(ICE);pc._q=[];
  if(stream)stream.getTracks().forEach(t=>pc.addTrack(t,stream));else pc.addTransceiver('audio',{direction:'recvonly'});
  pc.onicecandidate=e=>{if(e.candidate)send(id,{type:'ice',c:JSON.stringify(e.candidate.toJSON())})};
  pc.ontrack=e=>{let a=pc._a;if(!a){a=pc._a=document.createElement('audio');a.autoplay=true;a.setAttribute('playsinline','');document.body.appendChild(a)}a.srcObject=e.streams&&e.streams[0]?e.streams[0]:new MediaStream([e.track]);a.play().catch(()=>{})};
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
  const meRef=db.ref(rp+'peers/'+me);await meRef.set({t:Date.now()});try{meRef.onDisconnect().remove();db.ref(rp+'sig/'+me).onDisconnect().remove()}catch(e){}
  db.ref(rp+'sig/'+me).on('child_added',s=>{const m=s.val();s.ref.remove().catch(()=>{});handle(m)});
  db.ref(rp+'peers').on('child_added',s=>{const id=s.key;if(id!==me&&me<id)call(id)});
  db.ref(rp+'peers').on('child_removed',s=>drop(s.key));
  addEventListener('pagehide',()=>{try{meRef.remove()}catch(e){}Object.keys(pcs).forEach(drop)});
  upd()}
/* the mic opens on the first touch (browsers need one), and stays open */
function arm(getPath,pos){ui(pos);const go=()=>{const p=getPath();if(p){removeEventListener('pointerdown',go,true);start(p)}};addEventListener('pointerdown',go,true)}
return{arm,start};})();
