/* kids-core: real faces on jointed bodies, drawn on any canvas */
window.KC=(function(){
let cx=null;let KID=null;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function hzShade(h,a){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const t=a<0?0:255,k=Math.abs(a);r=Math.round(r+(t-r)*k);g=Math.round(g+(t-g)*k);b=Math.round(b+(t-b)*k);return'rgb('+r+','+g+','+b+')'}
/* ===== players: real faces on real-proportioned jointed bodies ===== */
// world units; L leg hip→ankle, T hip→shoulder, U upper arm, F forearm, Hn hand, head = face picture height
const BODY={
 teen:{L:86,T:50,U:31,F:26,Hn:17,head:31,sw:31,hw:22,th:12,ca:9,ua:8.2,fa:6.8,ft:17},
 boy:{L:70,T:41,U:25,F:21,Hn:14,head:30,sw:26,hw:19,th:10.5,ca:8,ua:7,fa:6,ft:14.5},
 girl:{L:58,T:34,U:21,F:18,Hn:12,head:36,sw:21,hw:17,th:9,ca:7,ua:5.8,fa:5,ft:12},
 baby:{L:36,T:31,U:15,F:13,Hn:9.5,head:31,sw:21,hw:20,th:9.5,ca:7.6,ua:6.4,fa:5.6,ft:10}};
const DEF=[
 {id:'a',src:'',cx:88,chin:236,ih:240,body:'teen',kind:'thobe',skin:'#d9a790',name:'ناصر'},
 {id:'b',src:'',cx:101,chin:236,ih:240,body:'boy',kind:'thobe',skin:'#d9a790',name:'فيصل'},
 {id:'c',src:'',cx:91,chin:237,ih:240,body:'girl',kind:'dress',skin:'#e2b39d',name:'يارا'},
 {id:'d',src:'',cx:101,chin:236,ih:240,body:'baby',kind:'dress',skin:'#ecc0b2',name:'ترف'}];
/* joints: 0/1 arm out (back/front side, 0 = hanging, π = straight up), 2/3 elbow (− bends in, + bends out/up),
   4/5 hip (+ forward), 6/7 knee (− bends), 8 lean, 9 head, 10/11 wrist */
const N=12,KJ=[78,78,42,42,115,115,130,130,60,38,55,55];
function makeG(){return{q:[.14,.14,-.2,-.2,-.03,.05,-.06,-.06,0,0,.1,.1],w:new Array(N).fill(0),ang:0,squash:0,cent:0,re:{}};}
function kidT(p,g){
  const t=p.t||0,c=p.crouch||0,tu=p.tuck||0,rc=p.reach||0,cu=p.curl||0,air=p.air||0,wk=p.walk||0,O=[0,Math.PI];
  const br=Math.sin(t*2.1),sh=Math.sin(t*.55);
  // standing: relaxed arms, breathing, weight shifting from foot to foot, looking around now and then
  let A=[.13+br*.02,.13+br*.02],E=[-.2-br*.03,-.2-br*.03],Hh=[-.03+sh*.04,.05-sh*.04],Kn=[-.05-Math.max(0,sh)*.12,-.05-Math.max(0,-sh)*.12],
      lean=sh*.03,hd=Math.sin(t*.37)*.1*Math.max(0,Math.sin(t*.21+1)),Wr=[.12,.12];
  if(wk){for(let i=0;i<2;i++){const ph=p.ph+O[i];Hh[i]=.48*wk*Math.sin(ph);Kn[i]=-.08-1.05*wk*Math.max(0,Math.sin(ph+1.5));A[i]=.17+.14*wk*Math.sin(ph+O[1-i]);E[i]=-.35-.15*wk;}lean=.05*wk+Math.sin(p.ph*2)*.02*wk;hd=0;}
  if(p.run){const rn=p.run;for(let i=0;i<2;i++){const ph=p.ph+O[i];Hh[i]=lerp(Hh[i],.15+.85*Math.sin(ph),rn);Kn[i]=lerp(Kn[i],-.25-1.7*Math.max(0,Math.sin(ph+1.35)),rn);A[i]=lerp(A[i],.32+.3*Math.sin(ph+O[1-i]),rn);E[i]=lerp(E[i],-1.35+.25*Math.sin(ph),rn);Wr[i]=lerp(Wr[i],.2,rn);}lean=lerp(lean,.2+Math.sin(p.ph*2)*.03,rn);hd=lerp(hd,-.05,rn);}
  if(c){const tr=c>.8?Math.sin(t*38)*.04*c:0;
    for(let i=0;i<2;i++){Hh[i]=lerp(Hh[i],1.12+(i?.08:-.06),c);Kn[i]=lerp(Kn[i],-2.0,c);A[i]=lerp(A[i],.7+tr+(i?.08:0),c);E[i]=lerp(E[i],-.75,c);Wr[i]=lerp(Wr[i],.35,c);}
    lean=lerp(lean,.3,c);hd=lerp(hd,-.16,c);}
  if(air){const f=5.5,ps=7;
    for(let i=0;i<2;i++){const o=O[i]*.35;
      // floating: slow breast-stroke arms with the forearm trailing behind, legs pedalling
      A[i]=lerp(A[i],1.45+.45*Math.sin(t*f+o),air);E[i]=lerp(E[i],-.2+.5*Math.sin(t*f+o-1.2),air);Wr[i]=lerp(Wr[i],.35*Math.sin(t*f+o-2.2),air);
      Hh[i]=lerp(Hh[i],.42+.45*Math.sin(t*ps+O[i]),air);Kn[i]=lerp(Kn[i],-.7-.55*(.5+.5*Math.cos(t*ps+O[i])),air);}
    lean=lerp(lean,.08,air);hd=lerp(hd,.05,air);
    // falling fast: arms go up and flail, knees come up, looking down at the rope
    for(let i=0;i<2;i++){const o=O[i]*.6;A[i]=lerp(A[i],2.15+.38*Math.sin(t*10.5+o),rc);E[i]=lerp(E[i],.35*Math.sin(t*10.5+o-1),rc);Wr[i]=lerp(Wr[i],.4*Math.sin(t*10.5+o-2),rc);Hh[i]=lerp(Hh[i],.55+.2*Math.sin(t*9+O[i]),rc);Kn[i]=lerp(Kn[i],-1.05,rc);}
    hd=lerp(hd,-.18,rc);
    // rising: both arms reach up, body long, chin up
    for(let i=0;i<2;i++){A[i]=lerp(A[i],2.6+.06*Math.sin(t*7+O[i]),tu);E[i]=lerp(E[i],.12,tu);Wr[i]=lerp(Wr[i],.05,tu);Hh[i]=lerp(Hh[i],[-.12,.05][i],tu);Kn[i]=lerp(Kn[i],[-.12,-.32][i],tu);}
    lean=lerp(lean,-.05,tu);hd=lerp(hd,.25,tu);}
  if(cu){for(let i=0;i<2;i++){Hh[i]=lerp(Hh[i],2.3+(i?.08:0),cu);Kn[i]=lerp(Kn[i],-2.65,cu);A[i]=lerp(A[i],.4,cu);E[i]=lerp(E[i],-2.0,cu);}lean=lerp(lean,.62,cu);hd=lerp(hd,-.32,cu);}
  const R=g.re;
  if(p.shake){for(let i=0;i<2;i++){A[i]+=.95+.35*Math.sin(t*14+O[i]);E[i]+=.3*Math.sin(t*14+O[i]-1);}lean+=.14*Math.sin(t*11);hd+=-.1;}
  else if(p.ropeMv&&!air){for(let i=0;i<2;i++)A[i]+=.22+.08*Math.sin(t*4+O[i]);lean+=.04*Math.sin(t*.9);}
  if(R.land){const L=R.land,tl=L.t;
    if(tl<.2){const k=Math.sin(tl/.2*Math.PI)*L.s;for(let i=0;i<2;i++){A[i]=lerp(A[i],.25,k);E[i]=lerp(E[i],-.7,k);}hd-=.25*k;lean+=.2*k;}
    else{const env=L.s*Math.exp(-(tl-.2)*2.1)*Math.min(1,(tl-.2)/.12);
      for(let i=0;i<2;i++){A[i]+=env*(1.2+.4*Math.sin(tl*9+O[i])+.55*(i?L.o:-L.o));E[i]+=env*(.25*Math.sin(tl*9+O[i]-1));Wr[i]+=env*.4*Math.sin(tl*9+O[i]-2);}
      lean+=env*(.17*Math.sin(tl*7.5)+.12*L.o);hd+=env*.14*Math.sin(tl*6+1);}}
  if(R.flinch){const k=Math.sin(Math.min(1,R.flinch.t/.8)*Math.PI);for(let i=0;i<2;i++){A[i]=lerp(A[i],2.35,k);E[i]=lerp(E[i],-2.35,k);Kn[i]=lerp(Kn[i],-.7,k);Hh[i]=lerp(Hh[i],.45,k);}hd=lerp(hd,-.42,k);lean=lerp(lean,.25,k);}
  if(R.cheer){const k=Math.sin(Math.min(1,R.cheer.t/.7)*Math.PI);A[1]=lerp(A[1],2.7+.22*Math.sin(R.cheer.t*22),k);E[1]=lerp(E[1],.55,k);Wr[1]=lerp(Wr[1],-.3,k);hd=lerp(hd,.15,k);}
  return[A[0],A[1],E[0],E[1],Hh[0],Hh[1],Kn[0],Kn[1],lean,hd,Wr[0],Wr[1]];}
function updateG(g,dt,p){
  for(const k in g.re){g.re[k].t+=dt;if(g.re[k].t>(k==='land'?1.8:k==='flinch'?.8:.7))delete g.re[k];}
  const tg=kidT(p,g),m=1+(p.curl||0)*1.6+(p.crouch||0)*.5;
  for(let i=0;i<N;i++){const k=KJ[i]*m,d=2*Math.sqrt(k)*.55;g.w[i]+=(k*(tg[i]-g.q[i])-d*g.w[i])*dt;g.q[i]+=g.w[i]*dt;}
  g.ang+=((clamp((p.vx||0)*.0006,-.3,.3))-g.ang)*Math.min(1,dt*6);g.squash*=Math.pow(.02,dt);
}
function kickJump(g){g.w[0]+=13;g.w[1]+=13;g.w[2]+=7;g.w[3]+=7;g.w[4]-=9;g.w[5]-=9;g.w[6]+=13;g.w[7]+=13;g.w[9]+=3;g.w[10]-=6;g.w[11]-=6;}
function kickLand(g,s){g.w[4]+=9*s;g.w[5]+=9*s;g.w[6]-=15*s;g.w[7]-=15*s;g.w[0]-=5*s;g.w[1]-=5*s;g.w[2]-=5*s;g.w[3]-=5*s;g.w[8]+=3*s;g.w[9]-=4*s;}
const dir=a=>[Math.sin(a),Math.cos(a)];
const mid=(a,b,t=.5)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
function pose(g,k){const B=BODY[k.body],q=g.q,lean=q[8],up=[Math.sin(lean),-Math.cos(lean)],nn=[Math.cos(lean),Math.sin(lean)],P={lean,hd:q[9],nn,up,B};
  P.hip=[0,0];P.sh=[up[0]*B.T,up[1]*B.T];const nl=B.T*.14;P.nk=[P.sh[0]+up[0]*nl,P.sh[1]+up[1]*nl];
  P.legs=[0,1].map(i=>{const o=(i?1:-1)*B.hw*.27,h=[nn[0]*o,nn[1]*o],a=q[4+i],kn=q[6+i],da=dir(a),db=dir(a+kn),kp=[h[0]+da[0]*B.L*.5,h[1]+da[1]*B.L*.5];
    return{h,k:kp,f:[kp[0]+db[0]*B.L*.5,kp[1]+db[1]*B.L*.5],fa:a+kn};});
  P.arms=[0,1].map(i=>{const sg=i?1:-1,o=sg*(B.sw/2-B.ua*.42),s=[P.sh[0]+nn[0]*o-up[0]*B.ua*.35,P.sh[1]+nn[1]*o-up[1]*B.ua*.35],
    a=sg*q[i]+lean,e=sg*q[2+i],w=sg*q[10+i],da=dir(a),db=dir(a+e),el=[s[0]+da[0]*B.U,s[1]+da[1]*B.U];
    return{s,e:el,w:[el[0]+db[0]*B.F,el[1]+db[1]*B.F],ang:a+e+w,sg};});
  return P;}
function seg(a,b,w,c){cx.strokeStyle=c;cx.lineWidth=w;cx.lineCap='round';cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke();}
function dot(p,r,c){cx.fillStyle=c;cx.beginPath();cx.arc(p[0],p[1],r,0,7);cx.fill();}
function taper(a,b,w1,w2,c){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;cx.fillStyle=c;
  cx.beginPath();cx.moveTo(a[0]+nx*w1/2,a[1]+ny*w1/2);cx.lineTo(b[0]+nx*w2/2,b[1]+ny*w2/2);cx.lineTo(b[0]-nx*w2/2,b[1]-ny*w2/2);cx.lineTo(a[0]-nx*w1/2,a[1]-ny*w1/2);cx.closePath();cx.fill();
  cx.beginPath();cx.arc(a[0],a[1],w1/2,0,7);cx.fill();cx.beginPath();cx.arc(b[0],b[1],w2/2,0,7);cx.fill();}
function hull(pts){pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
  for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}
  for(const p of pts.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}return lo.slice(0,-1).concat(up.slice(0,-1));}
function path(pts){cx.beginPath();pts.forEach((p,i)=>i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]));cx.closePath();}
function poly(pts,c,r=0){cx.fillStyle=c;path(pts);cx.fill();if(r){cx.strokeStyle=c;cx.lineWidth=r;cx.lineJoin='round';cx.stroke();}}
const side=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d];
function hand(A,B,skin){cx.save();cx.translate(A.w[0],A.w[1]);cx.rotate(-A.ang);cx.fillStyle=skin;
  cx.beginPath();cx.ellipse(0,B.Hn*.42,B.fa*.78,B.Hn*.5,0,0,7);cx.fill();
  cx.beginPath();cx.ellipse(-A.sg*B.fa*.62,B.Hn*.3,B.fa*.3,B.Hn*.27,A.sg*.5,0,7);cx.fill();
  cx.strokeStyle='rgba(0,0,0,.07)';cx.lineWidth=.8;cx.beginPath();cx.moveTo(-B.fa*.35,B.Hn*.55);cx.lineTo(-B.fa*.35,B.Hn*.85);cx.moveTo(B.fa*.1,B.Hn*.58);cx.lineTo(B.fa*.1,B.Hn*.9);cx.stroke();cx.restore();}
function foot(L,B,k,type){const ft=B.ft;cx.save();cx.translate(L.f[0],L.f[1]);cx.rotate(-L.fa*.85);
  if(type==='sandal'){cx.fillStyle=k.skin;cx.beginPath();cx.ellipse(ft*.28,ft*.06,ft*.52,ft*.2,0,0,7);cx.fill();
    cx.fillStyle='#b8601c';cx.beginPath();cx.roundRect(-ft*.3,ft*.2,ft*1.15,ft*.16,ft*.08);cx.fill();cx.fillStyle='#f08a2c';cx.beginPath();cx.roundRect(-ft*.3,ft*.14,ft*1.15,ft*.12,ft*.06);cx.fill();
    cx.beginPath();cx.roundRect(ft*.12,-ft*.1,ft*.36,ft*.3,ft*.1);cx.fill();cx.fillStyle='#ffb469';cx.fillRect(ft*.16,-ft*.05,ft*.28,ft*.05);}
  else{const c=type||k.skin;cx.fillStyle=c;cx.beginPath();cx.moveTo(-ft*.22,-ft*.12);cx.quadraticCurveTo(ft*.5,-ft*.2,ft*.78,ft*.12);cx.quadraticCurveTo(ft*.8,ft*.28,ft*.6,ft*.28);cx.lineTo(-ft*.18,ft*.28);cx.quadraticCurveTo(-ft*.32,ft*.1,-ft*.22,-ft*.12);cx.fill();
    if(type&&type!==k.skin){cx.strokeStyle=type==='#c41f2a'?'#8e1219':'#4a4a52';cx.lineWidth=ft*.07;cx.beginPath();cx.moveTo(ft*.05,-ft*.1);cx.lineTo(ft*.3,ft*.05);cx.stroke();}}
  cx.restore();}
function legDraw(L,B,col){const m=mid(L.k,L.f,.35);taper(L.h,L.k,B.th,B.ca*1.08,col);taper(L.k,m,B.ca,B.ca*1.12,col);taper(m,L.f,B.ca*1.12,B.ca*.62,col);}
function armDraw(A,B,up,fore,skin,cuff){taper(A.s,A.e,B.ua,B.ua*.82,up);taper(A.e,A.w,B.fa*1.08,B.fa*.74,fore);if(cuff)taper(mid(A.e,A.w,.86),A.w,B.fa*.9,B.fa*.8,cuff);hand(A,B,skin);}
function drawKid(g,x,y,flip,spin=0,k=KID,sc=SC){const P=pose(g,k),B=P.B,S=k.skin,S2=hzShade(k.skin,-.07);
  const lowY=Math.max(P.legs[0].f[1],P.legs[1].f[1])+B.ft*.28,cy0=P.sh[1]/2,ay0=lerp(lowY,cy0,g.cent||0);
  cx.save();cx.translate(x,y);cx.scale((flip?-1:1)*sc,sc*(1-g.squash*.06));cx.rotate(g.ang*(flip?-1:1));cx.translate(0,-ay0);
  if(spin){cx.translate(P.sh[0]/2,cy0);cx.rotate(spin);cx.translate(-P.sh[0]/2,-cy0);}
  const [LB,LF]=P.legs,[AB,AF]=P.arms,nn=P.nn,up=P.up;let arms;
  const shL=side(P.sh,nn,-B.sw/2),shR=side(P.sh,nn,B.sw/2);
  if(k.kind==='thobe'){const Wt='#f6f6f3',Ws='#e4e5e1';
    legDraw(LB,B,'#e9eae6');legDraw(LF,B,Wt);foot(LB,B,k,'sandal');foot(LF,B,k,'sandal');
    const robe=hull([side(shL,up,-1),side(shR,up,-1),side(P.hip,nn,-B.hw*.62),side(P.hip,nn,B.hw*.62),
      ...[LB,LF].flatMap(L=>{const a=mid(L.k,L.f,.84);return[[L.k[0]-B.ca*.8,L.k[1]],[L.k[0]+B.ca*.8,L.k[1]],[a[0]-B.ca*.95,a[1]],[a[0]+B.ca*.95,a[1]]]})]);
    poly(robe,Wt,2);cx.save();path(robe);cx.clip();
    for(const L of[LB,LF]){seg(side(P.hip,nn,0),mid(L.k,L.f,.9),1.1,'#ecede9');}
    seg(side(P.sh,up,-2),mid(P.hip,P.sh,.45),1.2,Ws);[.12,.24,.36].forEach(v=>dot(mid(P.sh,P.hip,v),.9,'#c9cbc6'));
    cx.strokeStyle=Ws;cx.lineWidth=1.3;path(robe);cx.stroke();cx.restore();
    taper(side(P.nk,up,-1.5),side(P.sh,up,1),B.sw*.34,B.sw*.36,S);
    taper(side(P.sh,nn,-B.sw*.17),side(P.sh,nn,B.sw*.17),3.2,3.2,Wt);seg(side(P.sh,nn,-B.sw*.2),side(P.sh,nn,B.sw*.2),.8,Ws);
    arms=()=>{armDraw(AB,B,'#ecede9','#ecede9',S2,Ws);armDraw(AF,B,Wt,Wt,S,Ws);};}
  else{const R='#c8202b',Rd='#94141d',Rl='#e2474f',baby=k.body==='baby'||k.body==='teen'&&0,shoe='#c41f2a';
    legDraw(LB,B,S2);legDraw(LF,B,S);foot(LB,B,k,shoe);foot(LF,B,k,shoe);
    const wst=side(P.hip,up,B.T*.2),fl=B.L*.17,len=k.body==='baby'?.55:.72;
    const pts=[side(wst,nn,-B.hw*.48),side(wst,nn,B.hw*.48)];for(const L of[LB,LF]){const e=mid(L.k,L.f,(len-.5)*2);pts.push([e[0]-fl,e[1]+2],[e[0]+fl,e[1]+2]);}
    const sk=hull(pts);poly(sk,R,2);cx.save();path(sk);cx.clip();const hy=Math.max(...sk.map(p=>p[1]));
    for(let f=-3;f<=3;f++)seg(wst,[wst[0]+f*fl*.75,hy+4],1.3,f%2?Rd:Rl);cx.restore();
    cx.strokeStyle=Rd;cx.lineWidth=1.4;path(sk);cx.stroke();
    const bod=[side(shL,up,-.5),side(shR,up,-.5),side(wst,nn,B.hw*.45),side(wst,nn,-B.hw*.45)];poly(bod,R,2);
    taper(side(wst,nn,-B.hw*.47),side(wst,nn,B.hw*.47),3,3,Rd);
    taper(side(P.nk,up,-1),side(P.sh,up,.5),B.sw*.3,B.sw*.32,S);
    if(k.body==='baby'){taper(side(P.sh,nn,-B.sw*.22),side(P.sh,nn,B.sw*.22),3.4,3.4,'#f7f3ee');}
    else{const bw=side(wst,nn,-B.hw*.42);dot(bw,2.4,Rd);seg(bw,[bw[0]-2.5,bw[1]+7],1.8,Rd);seg(bw,[bw[0]+2,bw[1]+7],1.8,Rd);
      taper(side(P.sh,nn,-B.sw*.16),side(P.sh,nn,B.sw*.16),2,2,Rd);}
    const sl=A=>{taper(A.s,mid(A.s,A.e,.42),B.ua*1.5,B.ua*1.25,R);};
    arms=()=>{armDraw(AB,B,S2,S2,S2,0);sl(AB);armDraw(AF,B,S,S,S,0);sl(AF);};}
  // head: the photo face, never mirrored
  cx.save();cx.translate(P.nk[0],P.nk[1]+B.head*.03);cx.rotate(P.lean*.45-P.hd);if(flip)cx.scale(-1,1);
  if(k.im.complete&&k.im.naturalWidth){const s=B.head/k.ih;cx.drawImage(k.im,-k.cx*s,-k.chin*s,k.im.naturalWidth*s,k.im.naturalHeight*s);}
  cx.restore();
  arms();
  cx.restore();}


function draw(ctx,g,x,y,flip,spin,k,sc){const o=cx;cx=ctx;try{drawKid(g,x,y,flip,spin,k,sc)}finally{cx=o}}
function heightOf(k){const B=BODY[k.body];return B.L+B.T*1.14+B.head*.95+B.ft*.3}
return{BODY,DEF,N,makeG,updateG,kickJump,kickLand,draw,heightOf};
})();
