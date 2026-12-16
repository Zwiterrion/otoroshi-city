/* Disparitions drôles : interpréteur de recettes de données.
   Une recette (content/exits/*.json) est une liste d'étapes en verbes fermés : scale rise spin move prop burst flash shake hide lob stamp clone attach.
   Repère local d'une recette : x à droite, y en haut, z vers l'avant du suspect (le sens de sa marche), origine à ses pieds.
   Un seul InstancedMesh de 600 quads sert aux confettis, au miel, aux clés, aux miettes, aux étincelles et aux pièces.
   Ce module ne connaît aucune coordonnée du monde : tout arrive par begin({pos,heading,...}). */
import {PALETTE,validateExit} from './exits-schema.js';

const NPART=600,TAU=Math.PI*2;
const EASE={lin:t=>t,in:t=>t*t,out:t=>1-(1-t)*(1-t),inout:t=>t<.5?2*t*t:1-2*(1-t)*(1-t),back:t=>{const c=1.70158,d=c+1;return 1+d*(t-1)**3+c*(t-1)**2}};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const hash=(i,k)=>{const s=Math.sin(i*127.1+k*311.7)*43758.5453;return s-Math.floor(s)};
const colOf=c=>PALETTE[c]??c;
/* paramètres par défaut de chaque famille de particules (cell = case de l'atlas) */
const PK={
 confetti:{cell:0,size:.42,life:1.3,grav:13,drag:.5,tumble:1,sy:.6},
 honey:{cell:6,size:.75,life:2.1,grav:10,drag:.2,bill:1,sticky:1},
 keys:{cell:4,size:1.4,life:1.7,grav:7,drag:.1,tumble:.35},
 crumb:{cell:5,size:.6,life:1.5,grav:16,drag:.3,tumble:1,bounce:.35},
 spark:{cell:3,size:.7,life:.7,grav:0,drag:2.5,bill:1,shrink:1},
 coin:{cell:1,size:.7,life:1.3,grav:14,drag:.1,flip:1,bounce:.45},
 pixel:{cell:0,size:.5,life:1.1,grav:7,drag:.4,bill:1}};

/* atlas 4x2 : carré, disque, anneau, étoile, clé, miette, goutte, réserve */
function atlas(T){
 const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.strokeStyle='#fff';
 const cell=(i,f)=>{x.save();x.translate((i%4)*64,(i>>2)*64);f();x.restore()};
 cell(0,()=>x.fillRect(8,8,48,48));
 cell(1,()=>{const g=x.createRadialGradient(32,32,10,32,32,29);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.85,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.beginPath();x.arc(32,32,29,0,TAU);x.fill()});
 cell(2,()=>{x.lineWidth=7;x.beginPath();x.arc(32,32,25,0,TAU);x.stroke()});
 cell(3,()=>{x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?7:29;x.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r)}x.closePath();x.fill()});
 cell(4,()=>{x.lineWidth=7;x.beginPath();x.arc(18,32,11,0,TAU);x.stroke();x.fillRect(28,29,28,6);x.fillRect(42,34,6,11);x.fillRect(51,34,5,8)});
 cell(5,()=>{x.beginPath();[[10,40],[18,14],[40,8],[56,28],[46,54],[22,56]].forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill()});
 cell(6,()=>{x.beginPath();x.arc(32,36,22,0,TAU);x.fill();x.beginPath();x.moveTo(26,20);x.lineTo(32,3);x.lineTo(38,20);x.fill()});
 const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.minFilter=T.LinearFilter;t.generateMipmaps=false;return t}

export function createExits(T,scene,opt={}){
 const calm=!!opt.calm,EX=opt.exits??{},ground0=opt.ground??2.4,doc=opt.document??(typeof document!=='undefined'?document:null);
 const camQ=new T.Quaternion(),camP=new T.Vector3(),QZ=new T.Quaternion(),ZA=new T.Vector3(0,0,1),M=new T.Matrix4(),Pv=new T.Vector3(),Sv=new T.Vector3(),Qv=new T.Quaternion(),E=new T.Euler();
 const bad={};for(const k in EX){const er=validateExit(EX[k]);if(er.length)bad[k]=er}
 /* ---------- pool de 600 quads ---------- */
 const geo=new T.PlaneGeometry(1,1),aCell=new T.InstancedBufferAttribute(new Float32Array(NPART),1),aA=new T.InstancedBufferAttribute(new Float32Array(NPART),1);
 aA.setUsage(T.DynamicDrawUsage);geo.setAttribute('aCell',aCell);geo.setAttribute('aA',aA);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,uniforms:{map:{value:atlas(T)}},
  vertexShader:'attribute float aCell;attribute float aA;varying vec2 vUv;varying vec3 vC;varying float vA;void main(){float col=mod(aCell,4.);float row=floor(aCell/4.);vUv=vec2((uv.x+col)/4.,(uv.y+1.-row)/2.);vC=instanceColor;vA=aA;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D map;varying vec2 vUv;varying vec3 vC;varying float vA;void main(){vec4 t=texture2D(map,vUv);gl_FragColor=vec4(vC,t.a*vA);if(gl_FragColor.a<.01)discard;\n#include <colorspace_fragment>\n}'});
 const mesh=new T.InstancedMesh(geo,mat,NPART);mesh.frustumCulled=false;mesh.renderOrder=20;mesh.name='exits-particles';
 const ZERO=new T.Matrix4().makeScale(0,0,0),C0=new T.Color('#fff');for(let i=0;i<NPART;i++){mesh.setMatrixAt(i,ZERO);mesh.setColorAt(i,C0)}mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const P=Array.from({length:NPART},()=>({on:0,p:new T.Vector3(),v:new T.Vector3(),r:new T.Vector3(),w:new T.Vector3(),age:0,life:1,s0:1,s1:1,sy:1,grav:0,drag:0,cell:0,bill:0,flip:0,bounce:0,sticky:0,rest:0,gy:ground0,shrink:0,land:0}));
 let cursor=0,live=0,touched=0;
 const emit=(o)=>{let i=cursor;for(let k=0;k<NPART;k++){const j=(cursor+k)%NPART;if(!P[j].on){i=j;break}}cursor=(i+1)%NPART;touched=1;const q=P[i];Object.assign(q,{on:1,age:0,rest:0,land:0,sticky:0,bounce:0,bill:0,flip:0,shrink:0,sy:1},o);aCell.setX(i,q.cell);aCell.needsUpdate=true;const c=new T.Color(colOf(o.color));mesh.setColorAt(i,c);return q};
 function stepParticles(dt){live=0;if(!touched)return;let any=0;for(let i=0;i<NPART;i++){const q=P[i];if(!q.on)continue;any=1;q.age+=dt;if(q.age>=q.life){q.on=0;mesh.setMatrixAt(i,ZERO);aA.setX(i,0);continue}live++;
   if(!q.rest){q.v.y-=q.grav*dt;q.v.multiplyScalar(Math.exp(-q.drag*dt));q.p.addScaledVector(q.v,dt);q.r.addScaledVector(q.w,dt);
    if(q.p.y<q.gy+.04&&q.grav>0){if(q.sticky){q.p.y=q.gy+.06;q.v.set(0,0,0);q.w.set(0,0,0);q.rest=1;q.land=1}else if(q.bounce&&Math.abs(q.v.y)>1.2){q.p.y=q.gy+.04;q.v.y=-q.v.y*q.bounce;q.v.x*=.7;q.v.z*=.7;q.w.multiplyScalar(.6)}else{q.p.y=q.gy+.05;q.v.set(0,0,0);q.w.set(0,0,0);q.rest=1;q.land=1}}}
   const u=q.age/q.life,sz=(q.s0+(q.s1-q.s0)*u)*(q.shrink?1-u*.8:1)*(q.land&&q.sticky?1.5:1),al=u<.08?u/.08:u>.7?(1-u)/.3:1;
   if(q.land&&!q.bill===false){}
   if(q.land){Qv.setFromEuler(E.set(-Math.PI/2,0,q.r.z))}else if(q.bill){Qv.copy(camQ).multiply(QZ.setFromAxisAngle(ZA,q.r.z))}else Qv.setFromEuler(E.set(q.r.x,q.r.y,q.r.z));
   Sv.set(sz*(q.flip?Math.abs(Math.cos(q.r.y)):1),sz*q.sy,sz);M.compose(q.p,Qv,Sv);mesh.setMatrixAt(i,M);aA.setX(i,al)}
  if(!any)touched=0;mesh.instanceMatrix.needsUpdate=true;aA.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
 /* ---------- accessoires : formes simples en cache ---------- */
 const GC={},MC={};
 const geom=(s,sz)=>{const k=s+sz.join();if(GC[k])return GC[k];const g=s==='box'?new T.BoxGeometry(...sz):s==='cyl'?new T.CylinderGeometry(sz[0],sz[0],sz[1],18):s==='sph'?new T.SphereGeometry(1,20,14):new T.TorusGeometry(sz[0],sz[1],10,32);
  if(s==='sph')g.scale(sz[0],sz[1]??sz[0],sz[2]??sz[0]);return GC[k]=g};
 const pmat=(c,alpha,glow)=>{const k=c+'|'+alpha+'|'+glow;return MC[k]??=glow||alpha<1?new T.MeshBasicMaterial({color:colOf(c),transparent:alpha<1,opacity:alpha,toneMapped:false,depthWrite:alpha>=1,side:alpha<1?T.DoubleSide:T.FrontSide}):new T.MeshStandardMaterial({color:colOf(c),roughness:.45})};
 const buildParts=parts=>{const g=new T.Group();for(const p of parts){const m=new T.Mesh(geom(p.shape,p.size),pmat(p.color,p.alpha??1,p.glow));m.position.set(...p.at);if(p.rot)m.rotation.set(...p.rot);m.castShadow=false;g.add(m)}return g};
 const figure=(c)=>[{shape:'cyl',size:[.55,2.1],at:[0,1.05,0],color:c.top??'ink'},{shape:'sph',size:[.62],at:[0,2.7,0],color:c.skin??'skin'},{shape:'cyl',size:[.58,.3],at:[0,1.7,0],color:'saf'}];
 /* ---------- étampes : le vrai code de réponse en grand ---------- */
 const STAMPS={};
 const stampTex=(txt,color)=>{const k=txt+'|'+color;if(STAMPS[k])return STAMPS[k];const c=doc.createElement('canvas'),x=c.getContext('2d'),F='88px Dela,"Arial Black",sans-serif';x.font=F;const w=Math.ceil(x.measureText(txt).width)+80,h=150;c.width=w;c.height=h;x.font=F;
  x.fillStyle='rgba(255,250,240,.94)';x.beginPath();x.roundRect(6,6,w-12,h-12,26);x.fill();x.lineWidth=10;x.strokeStyle=colOf(color);x.stroke();x.fillStyle=colOf(color);x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+4);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return STAMPS[k]={t,a:w/h}};
 const plane=new T.PlaneGeometry(1,1);
 /* ---------- anneau du contrôle ---------- */
 const ringG=new T.RingGeometry(.9,1,56).rotateX(-Math.PI/2);
 /* ---------- infobulle ---------- */
 let tip=null,tipT=0;
 const tipEl=()=>{if(tip||!doc)return tip;const s=doc.createElement('style');s.textContent='#extip{position:fixed;left:0;top:0;z-index:30;max-width:290px;padding:10px 14px 10px 16px;background:#fffaf0;color:#2e3031;border-left:8px solid var(--tc,#f8af02);box-shadow:0 6px 22px rgba(0,0,0,.28);font:500 14px/1.35 Zen,system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .15s;}#extip.on{opacity:1}#extip b{display:block;font:400 28px/1.1 Dela,"Arial Black",sans-serif}#extip code{display:block;font:600 12px/1.3 ui-monospace,Menlo,monospace;color:#5a5d60;margin:2px 0 6px;overflow-wrap:anywhere}#extip i{display:block;margin-top:6px;font:500 11px/1.3 Zen,system-ui,sans-serif;color:#5a5d60}';doc.head.append(s);
  tip=doc.createElement('div');tip.id='extip';tip.setAttribute('role','status');tip.setAttribute('aria-live','polite');tip.append(doc.createElement('b'),doc.createElement('code'),doc.createElement('span'),doc.createElement('i'));doc.body.append(tip);return tip};
 const tipShow=(ck)=>{const el=tipEl();if(!el)return;const t=ck.info;el.style.setProperty('--tc',colOf(t.color??'saf'));const[b,c,s,i]=el.children;b.textContent=t.code??'';c.textContent=t.label??'';s.textContent=t.text??'';i.textContent=(t.src?'Source : '+t.src:'')+(t.verified===false?(t.src?'. ':'')+'Code exact à confirmer dans la documentation.':'');tipT=ck;el.classList.add('on')};
 const tipMove=(cam)=>{if(!tip||!tipT)return;const ck=tipT,w=innerWidth,h=innerHeight;Pv.copy(ck.pos);Pv.y+=ck.tipY;Pv.project(cam);if(Pv.z>1){tip.classList.remove('on');return}
  const r=tip.getBoundingClientRect(),x0=(Pv.x*.5+.5)*w,y0=(-Pv.y*.5+.5)*h,right=x0+36+r.width<w-8;let x=right?x0+36:x0-36-r.width,y=cl(y0-r.height*.55,8,h-r.height-8);x=cl(x,8,w-r.width-8);tip.style.left=x+'px';tip.style.top=y+'px'};
 const tipHide=()=>{tip?.classList.remove('on');tipT=0};
 /* ---------- compilation d'une recette ---------- */
 const ANCH=ck=>({'@actor':[0,0,0],'@ciel':[0,26,0],'@controle':ck.ctrl,'@devant':[0,0,8],'@derriere':[0,0,-10],'@cote':[7,0,0],'@sol':[0,-.5,0]});
 const vec=(v,A)=>typeof v==='string'?A[v].slice():v.slice();
 const num3=v=>typeof v==='number'?[v,v,v]:v.slice();
 function compile(rec,ck){
  const calmRun=ck.calm,L=calmRun?rec.calm:rec,steps=L.steps,dur=L.duration,A=ANCH(ck);
  const tg=new Map(),add=(id,o)=>{const t={id,kind:'prop',n:1,parts:[],at:[0,0,0],attach:false,scale0:[1,1,1],tCreate:0,tHide:Infinity,grow:false,ops:[],lay:null,rigid:false,...o};tg.set(id,t);return t};
  add('actor',{kind:'actor',tCreate:0});
  const ev=[];
  const get=s=>tg.get(s.target??'actor');
  /* passe 1 : création des cibles et événements, dans l'ordre du fichier */
  for(const s of steps){
   switch(s.do){
    case'prop':add(s.id,{parts:s.parts,at:s.at?vec(s.at,A):[0,0,0],attach:!!s.attach,scale0:num3(s.scale??1),tCreate:s.t0,grow:!!s.grow});break;
    case'clone':{const n=s.n,gap=s.gap??1.6,lay=[];for(let i=0;i<n;i++){if(s.layout==='pins'){let r=0,k=i;while(k>r){k-=r+1;r++}lay.push([(k-r/2)*gap,0,r*gap*.87])}else if(s.layout==='row')lay.push([(i-(n-1)/2)*gap,0,0]);else{const a=i/n*TAU;lay.push([Math.cos(a)*gap,0,Math.sin(a)*gap])}}
     add(s.id,{kind:'clone',n,parts:s.parts??figure(ck.colors),at:s.at?vec(s.at,A):[0,0,0],lay,tCreate:s.t0});break}
    case'attach':{const t=tg.get(s.target);if(t){t.attach=true;t.at=s.at.slice();t.rigid=!!s.rigid}break}
    case'burst':case'flash':case'stamp':ev.push({...s,at:vec(s.at??'@actor',A),fired:0,sent:0,k:0});break;
    default:break}}
  /* passe 2 : opérations animées, triées par t0, from déduit de la fin de l'étape précédente */
  for(const s of steps)if(['scale','rise','spin','move','lob','shake','hide'].includes(s.do)){const t=get(s);if(t)t.ops.push(s)}
  for(const t of tg.values()){t.ops.sort((a,b)=>a.t0-b.t0);
   const cur={pos:t.attach?[0,0,0]:t.at.slice(),scale:t.scale0.slice(),rot:[[0],[0],[0]]};
   const rotv=[0,0,0];t.pos=[];t.scl=[];t.rotS=[[],[],[]];t.arcs=[];t.shk=[];
   for(const s of t.ops){const t1=s.t1??s.t0,e=EASE[s.ease??'inout']??EASE.inout;
    if(s.do==='move'||s.do==='lob'){const to=s.by?cur.pos.map((v,i)=>v+s.by[i]):vec(s.to,A);t.pos.push({t0:s.t0,t1,from:cur.pos.slice(),to,e,sc:s.scatter??0,sv:null});cur.pos=to.slice();if(s.do==='lob')t.arcs.push({t0:s.t0,t1,h:s.h,e})}
    else if(s.do==='rise'){const to=[cur.pos[0],cur.pos[1]+s.h,cur.pos[2]];t.pos.push({t0:s.t0,t1,from:cur.pos.slice(),to,e,sc:0});cur.pos=to}
    else if(s.do==='scale'){const to=num3(s.to);t.scl.push({t0:s.t0,t1,from:cur.scale.slice(),to,e});cur.scale=to}
    else if(s.do==='spin'){const ax='xyz'.indexOf(s.axis??'y');t.rotS[ax].push({t0:s.t0,t1,from:rotv[ax],to:rotv[ax]+s.turns*TAU,e});rotv[ax]+=s.turns*TAU}
    else if(s.do==='shake')t.shk.push({t0:s.t0,t1,amp:s.amp,hz:s.hz??20,ph:hash(t.shk.length,3)*6.28});
    else if(s.do==='hide')t.tHide=Math.min(t.tHide,s.t0)}
   t.init={pos:t.attach?[0,0,0]:t.at.slice(),scale:t.scale0.slice()}}
  ev.sort((a,b)=>a.t0-b.t0);
  return{dur,tg,ev,calm:calmRun}}
 const chain=(segs,init,t,lerpv)=>{let v=init;for(const s of segs){if(t>=s.t1)v=s.to;else if(t>=s.t0){const u=s.e((t-s.t0)/Math.max(1e-6,s.t1-s.t0));v=lerpv(s.from,s.to,u);break}else break}return v};
 const lv=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u),ls=(a,b,u)=>a+(b-a)*u;
 /* pose d'une cible à l'instant t, instance i (les clones ont chacun la leur) */
 function pose(tgt,t,i,out){
  let p=chain(tgt.pos,tgt.init.pos,t,lv).slice();
  for(const s of tgt.pos)if(s.sc){const u=t>=s.t1?1:t>=s.t0?s.e((t-s.t0)/Math.max(1e-6,s.t1-s.t0)):0;if(u>0)p=[p[0]+(hash(i,1)*2-1)*s.sc*u,p[1],p[2]+(hash(i,2)*2-1)*s.sc*.6*u]}
  for(const a of tgt.arcs)if(t>a.t0&&t<a.t1)p[1]+=a.h*Math.sin(Math.PI*a.e((t-a.t0)/(a.t1-a.t0)));
  for(const s of tgt.shk)if(t>=s.t0&&t<=s.t1){const u=(t-s.t0)/Math.max(1e-6,s.t1-s.t0),a=s.amp*(1-.35*u),w=t*s.hz*TAU+s.ph;p[0]+=Math.sin(w)*a;p[1]+=Math.abs(Math.sin(w*.7))*a*.5;p[2]+=Math.cos(w*1.3)*a*.6}
  if(tgt.lay){const o=tgt.lay[i];p[0]+=o[0];p[2]+=o[2]}
  out.pos=p;out.scale=chain(tgt.scl,tgt.init.scale,t,lv);out.rot=[0,1,2].map(k=>rotAt(tgt.rotS[k],t));return out}
 const rotAt=(segs,t)=>{let v=0;for(const s of segs){if(t>=s.t1)v=s.to;else if(t>=s.t0){v=s.from+(s.to-s.from)*s.e((t-s.t0)/Math.max(1e-6,s.t1-s.t0));break}else break}return v};
 /* ---------- contrôle en cours : anneau, puis recette ---------- */
 const cks=new Set();
 function begin(info){
  const hd=info.heading??0,fw=new T.Vector3(Math.sin(hd),0,Math.cos(hd)),rt=new T.Vector3(Math.cos(hd),0,-Math.sin(hd));
  const ck={info:info.tip?{...info.tip,color:info.ring}:{color:info.ring},pos:info.pos.clone(),h:hd,fw,rt,ring:info.ring??'saf',colors:info.colors??{},calm,state:'check',t:0,rt0:0,id:null,plan:null,tipY:4,done:false,
   ctrl:[0,0,0],actor:{pos:info.pos.clone(),rot:new T.Vector3(0,hd,0),scale:new T.Vector3(1,1,1),visible:true,active:false},fx:[],props:[],returns:false,kind:info.kind??0,code:info.code??''};
  const ctrlW=info.ctrl??info.pos;ck.ctrl=[(ctrlW.x-info.pos.x)*rt.x+(ctrlW.z-info.pos.z)*rt.z,ctrlW.y-info.pos.y,(ctrlW.x-info.pos.x)*fw.x+(ctrlW.z-info.pos.z)*fw.z];
  const g=new T.Group(),m1=new T.MeshBasicMaterial({color:colOf(ck.ring),transparent:true,opacity:0,toneMapped:false,depthWrite:false}),m2=m1.clone();const r1=new T.Mesh(ringG,m1),r2=new T.Mesh(ringG,m2);r1.renderOrder=r2.renderOrder=6;g.add(r1,r2);g.position.set(ck.pos.x,ck.pos.y+.14,ck.pos.z);g.scale.setScalar(.01);scene.add(g);ck.rg=g;ck.r1=r1;ck.r2=r2;
  ck.play=id=>{const rec=EX[id];if(!rec||bad[id]){console.warn('exit refusée',id,bad[id]);return false}ck.id=id;ck.clip=rec.clip??'idle';ck.plan=compile(rec,ck);ck.returns=!!rec.returns;ck.state='exit';ck.rt0=ck.t;ck.k=0;
   for(const t of ck.plan.tg.values())if(t.kind!=='actor'){t.inst=[];for(let i=0;i<t.n;i++){const g=buildParts(t.parts);g.visible=false;scene.add(g);t.inst.push(g)}}
   ck.actor.active=true;ck.tipDelay=ck.plan.ev.find(e=>e.do==='stamp')?.t0??.2;ck.tipShown=false;return true};
  ck.dispose=()=>{scene.remove(ck.rg);m1.dispose();m2.dispose();for(const t of ck.plan?.tg.values()??[])for(const g of t.inst??[])scene.remove(g);for(const s of ck.fx){scene.remove(s.m);s.m.material.dispose()}ck.fx.length=0;ck.done=true;ck.actor.active=false};
  cks.add(ck);return ck}
 const toWorld=(ck,l,out)=>out.set(ck.pos.x+ck.rt.x*l[0]+ck.fw.x*l[2],ck.pos.y+l[1],ck.pos.z+ck.rt.z*l[0]+ck.fw.z*l[2]);
 const WP=new T.Vector3(),zk=ck=>cl(camP.distanceTo(ck.pos)/140,1,2.6);
 function run(ck,dt,cam){
  ck.t+=dt;const out={},ph=ck.plan?ck.t-ck.rt0:0;
  /* anneau : apparaît, pulse pendant le contrôle, s'efface quand la recette se termine */
  const age=ck.t,endT=ck.plan?ck.plan.dur+.35:1e9,fade=ck.state==='exit'?1-cl((ph-(ck.plan.dur-.1))/.5):1,pop=EASE.back(cl(age/.28));
  const pulse=calm?1:1+.07*Math.sin(age*9),rip=calm?0:(age*1.1)%1;ck.rg.scale.setScalar(Math.max(.01,3.3*pop*pulse));ck.r1.material.opacity=.9*fade*cl(age/.12);ck.r2.scale.setScalar(1+rip*.55);ck.r2.material.opacity=calm?0:.6*(1-rip)*fade*cl(age/.12);
  if(ck.state==='exit'){const pl=ck.plan,t=ph;
   /* événements */
   for(const e of pl.ev){if(e.fired&&e.do!=='burst')continue;if(t<e.t0)continue;
    if(e.do==='burst'){if(calm){e.fired=1;continue}const tot=e.n,f=e.t1&&e.t1>e.t0?cl((t-e.t0)/(e.t1-e.t0)):1,want=Math.round(tot*f);if(want<=e.sent)continue;const n=want-e.sent;e.sent=want;if(e.sent>=tot)e.fired=1;const pk=PK[e.kind],cols=e.colors??['wt'],z=zk(ck);
     for(let j=0;j<n;j++){const sp=(e.speed??6)*(.5+Math.random()*.7),a=Math.random()*TAU,hs=e.spread??1,up=e.up??1,ar=e.area??0,rr=Math.sqrt(Math.random())*ar;
      toWorld(ck,[e.at[0]+Math.cos(a)*rr,e.at[1],e.at[2]+Math.sin(a)*rr],WP);const lv3=[Math.cos(a)*sp*hs*Math.random(),up*sp*(.45+Math.random()*.7),Math.sin(a)*sp*hs*Math.random()];
      const q=emit({p:WP.clone(),v:new T.Vector3(ck.rt.x*lv3[0]+ck.fw.x*lv3[2],lv3[1],ck.rt.z*lv3[0]+ck.fw.z*lv3[2]),r:new T.Vector3(Math.random()*6,Math.random()*6,Math.random()*6),w:new T.Vector3((Math.random()-.5)*(pk.tumble?16:2),(Math.random()-.5)*(pk.tumble||pk.flip?14:0),(Math.random()-.5)*(pk.tumble?16:5)),life:(e.life??pk.life)*(.8+Math.random()*.4),s0:(e.size??pk.size)*z*(.7+Math.random()*.6),s1:(e.size??pk.size)*z*(.7+Math.random()*.6),sy:pk.sy??1,grav:pk.grav,drag:pk.drag,cell:pk.cell,bill:pk.bill??0,flip:pk.flip??0,bounce:pk.bounce??0,sticky:pk.sticky??0,shrink:pk.shrink??0,gy:ck.pos.y,color:cols[(Math.random()*cols.length)|0]});q.land=0}}
    else if(e.do==='flash'){e.fired=1;toWorld(ck,e.at,WP);const d=Math.max(.3,(e.t1??e.t0+.4)-e.t0),z=zk(ck),sz=(e.size??5)*z;
     if(!calm)emit({p:WP.clone(),v:new T.Vector3(),r:new T.Vector3(),w:new T.Vector3(),life:d,s0:sz*.2,s1:sz,grav:0,drag:0,cell:2,bill:1,color:e.color});emit({p:WP.clone(),v:new T.Vector3(),r:new T.Vector3(),w:new T.Vector3(),life:d*(calm?2:.7),s0:sz*.5,s1:sz*.7,grav:0,drag:0,cell:1,bill:1,color:e.color})}
    else if(e.do==='stamp'){e.fired=1;const txt=e.text.replace('{code}',ck.info.code??'').replace('{label}',ck.info.label??''),tx=stampTex(txt,e.color??'red'),m=new T.Mesh(plane,new T.MeshBasicMaterial({map:tx.t,transparent:true,toneMapped:false,depthTest:false,depthWrite:false}));m.renderOrder=40;scene.add(m);ck.fx.push({m,e,a:tx.a,z:zk(ck),p:toWorld(ck,e.at,new T.Vector3()),end:e.t1??pl.dur})}}
   /* pose de chaque cible */
   for(const tgt of pl.tg.values()){const n=tgt.kind==='actor'?1:tgt.n;for(let i=0;i<n;i++){pose(tgt,t,i,out);let l=out.pos;
     const att=tgt.attach?pl.tg.get('actor'):null;if(att){const q={};pose(att,t,0,q);l=[q.pos[0]+tgt.at[0]+l[0],q.pos[1]+tgt.at[1]+l[1],q.pos[2]+tgt.at[2]+l[2]]}
     const vis=t>=tgt.tCreate&&t<tgt.tHide&&!(tgt.kind!=='actor'&&t>=pl.dur);
     if(tgt.kind==='actor'){const A=ck.actor;toWorld(ck,l,A.pos);A.rot.set(out.rot[0],ck.h+out.rot[1],out.rot[2]);A.scale.set(out.scale[0],out.scale[1],out.scale[2]);A.visible=vis}
     else{const g=tgt.inst[i];g.visible=vis;if(vis){toWorld(ck,l,g.position);g.rotation.set(out.rot[0],ck.h+out.rot[1],out.rot[2],'YXZ');const gr=tgt.grow?EASE.back(cl((t-tgt.tCreate)/.18)):1;g.scale.set(Math.max(1e-4,out.scale[0]*gr),Math.max(1e-4,out.scale[1]*gr),Math.max(1e-4,out.scale[2]*gr))}}}}
   if(!ck.tipShown&&t>=ck.tipDelay){ck.tipShown=true;tipShow(ck)}
   if(t>=pl.dur&&!ck.done){ck.state='over';ck.over=ck.t;ck.actor.visible=ck.returns;for(const tgt of pl.tg.values())for(const g of tgt.inst??[])g.visible=false}}
  /* étampes (billboard, arrivée en claque) */
  for(let k=ck.fx.length-1;k>=0;k--){const s=ck.fx[k],t=ck.state==='exit'?ph:1e9,u=cl((t-s.e.t0)/.16),al=1-cl((t-(s.end-.25))/.25);
   if(t>=s.end){scene.remove(s.m);s.m.material.dispose();ck.fx.splice(k,1);continue}
   const sc=(s.e.size??1)*2.4*s.z,slam=1+(1-EASE.out(u))*1.1,rise=(s.e.rise??0)*cl(t-s.e.t0,0,3);s.m.position.set(s.p.x,s.p.y+rise*s.z*.4,s.p.z);s.m.quaternion.copy(camQ).multiply(QZ.setFromAxisAngle(ZA,-.07));s.m.scale.set(sc*s.a*slam,sc*slam,1);s.m.material.opacity=al*cl(u*3)}
  if(ck.state==='over'&&ck.t-ck.over>.9){tipHide();ck.dispose()}}
 function update(dt,cam){cam.getWorldQuaternion(camQ);cam.getWorldPosition(camP);for(const ck of[...cks]){run(ck,dt,cam);if(ck.done)cks.delete(ck)}stepParticles(dt);tipMove(cam)}
 /* le jeu relit la pose de l'acteur pour dessiner le suspect lui-même */
 const stats=()=>({live,checks:cks.size,particles:NPART,invalid:Object.keys(bad)});
 return{begin,update,stats,validate:validateExit,invalid:bad,mesh,ids:()=>Object.keys(EX).filter(k=>!bad[k]),
  clear(){for(const ck of[...cks])ck.dispose();cks.clear();for(let i=0;i<NPART;i++){P[i].on=0;mesh.setMatrixAt(i,ZERO)}tipHide()}}}
