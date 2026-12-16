/* infra.js : autoroutes, métro des Event Brokers, collecteur géant.
   API : infra.init(scene,L,hooks) ; infra.update(dt,state) ; infra.setExporter(id,on) ; infra.setBuilding(id,on)
   Extras : infra.emit(src,kind) ; infra.reveal() ; infra.stats() ; infra.struct (briques, appelé par city.js)
   Toute position vient de L (voir infra-geo.js et NOTES.md). Pas de sidebar ici : seulement la scène 3D. */
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {geo,at,flat,exId} from './infra-geo.js';
import {infraStruct,tollPos,GROUPS} from './infra-struct.js';

const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},rnd=(a,b)=>a+Math.random()*(b-a);
const KINDS=['ok','ref','sus','me','tr'],COLS=['#ff7a1a','#ff8a70','#e5332a','#35cfe8','#7b61ff'],LANE=['ev','ev','ev','me','tr'];
const LCOL={ev:'#ff7a1a',me:'#35cfe8',tr:'#7b61ff'},LNAME={ev:'Événements',me:'Métriques',tr:'Traces'};
const XCOL={elastic:'#2d8c8c',webhook:'#ff8a70',kafka:'#2e3031',splunk:'#5c8a3e',datadog:'#7b61ff',otlp:'#2457d6',prom:'#e8743b'};
const NAMES={elastic:'Elasticsearch',webhook:'Webhook',kafka:'Kafka',splunk:'Splunk',datadog:'Datadog',otlp:'OpenTelemetry',prom:'Prometheus'};
const CAP=5000,LOT=100,LOT_T=30,SCRAPE=14,BCAP=900;
const V=(p)=>new T.Vector3(p[0],p[2],p[1]);
let S=null;

/* ---------- outils géométrie ---------- */
const bx=(w,h,d,x=0,y=0,z=0)=>new T.BoxGeometry(w,h,d).translate(x,y,z),cyl=(r,R,h,x=0,y=0,z=0,ax)=>{const g=new T.CylinderGeometry(r,R,h,14);if(ax==='z')g.rotateX(Math.PI/2);if(ax==='x')g.rotateZ(Math.PI/2);return g.translate(x,y,z)},sph=(r,x=0,y=0,z=0,s=[1,1,1])=>new T.SphereGeometry(r,14,10).scale(...s).translate(x,y,z);
const GEO=gs=>{const p=[],n=[],c=[];gs.forEach(([g,k])=>{g=g.index?g.toNonIndexed():g;const q=new T.Color(k);p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)c.push(q.r,q.g,q.b)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g};
const O=new T.Object3D(),W=new T.Color('#fff');
const at3=(m,i,x,y,z,a,s=1,rx=0,rz=0)=>{O.position.set(x,y,z);O.rotation.set(rx,a,rz,'YXZ');O.scale.setScalar(s||.0001);O.updateMatrix();m.setMatrixAt(i,O.matrix)};
const hide3=(m,i)=>at3(m,i,0,-90,0,0,0);
function tubeGeo(polys,r,seg=10){const gs=[],up=new T.Vector3(0,1,0);for(const pl of polys){const P=pl.map(V);for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=a.distanceTo(b);if(L<.01)continue;const g=new T.CylinderGeometry(r,r,L,seg,1,true);const m=new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()),new T.Vector3(1,1,1));g.applyMatrix4(m);gs.push(g)}
  for(let i=1;i<P.length-1;i++)gs.push(new T.SphereGeometry(r*1.04,seg,6).translate(P[i].x,P[i].y,P[i].z))}
 return gs.length?mergeGeometries(gs.map(g=>g.index?g.toNonIndexed():g)):new T.BufferGeometry()}
const glass=(color,op=.34)=>new T.MeshStandardMaterial({color,transparent:true,opacity:op,roughness:.06,metalness:0,side:T.DoubleSide,depthWrite:false,emissive:color,emissiveIntensity:.08});

/* étiquette dans le monde (sprite à taille monde) */
function lab(text,{h=3.2,bg='#2e3031',fg='#fffaf0',font='Dela'}={}){const c=document.createElement('canvas'),x=c.getContext('2d');x.font='64px '+font;const w=Math.ceil(x.measureText(text).width+64);c.width=w;c.height=104;x.font='64px '+font;x.fillStyle=bg;x.beginPath();x.roundRect(2,2,w-4,100,26);x.fill();x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,56);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));s.scale.set(h*w/104,h,1);s.userData.h=h;s.userData.ar=w/104;return s}

/* ---------- init ---------- */
export function init(scene,L,hooks={}){
 const G=geo(L),c=G.coll,plain=hooks.plain??((o={})=>new T.MeshStandardMaterial({roughness:.4,...o})),grp=new T.Group();grp.name='infra';scene.add(grp);
 S={scene,L,G,c,hooks,grp,t:0,q:[],later:[],hasEmit:false,labels:[],ship:[],balls:[],free:[],lost:0,recv:0,recvL:{ev:0,me:0,tr:0},shipped:0,
    E:[],Ei:{},X:[],Xi:{},open:1,openT:1,surge:0,reveal:null,coverT:0,boardT:0,cam:null,tank:0,tankShow:0,truckSt:'home',truckT:6,synT:0};
 const gh=new T.Group(),gm=new T.Group(),gc=new T.Group();grp.add(gh,gm,gc);let tg=gh;S.gh=gh;S.gm=gm;S.gc=gc;
 const mv=(g,n,mat,col=true)=>{const m=new T.InstancedMesh(g,mat,n);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;for(let i=0;i<n;i++){hide3(m,i);if(col)m.setColorAt(i,W)}tg.add(m);return m};
 const vc=()=>plain({vertexColors:true,roughness:.5});

 /* ===== autoroutes : bitume, camions et carpes ===== */
 {const cv=document.createElement('canvas');cv.width=128;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#3a3d40';x.fillRect(0,0,128,128);for(let i=0;i<260;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*.05})`;x.fillRect(Math.random()*128,Math.random()*128,2,2)}
  x.fillStyle='#f7f3ea';x.fillRect(4,0,3,128);x.fillRect(121,0,3,128);x.fillStyle='#f8af02';x.fillRect(61,0,2.5,128);x.fillRect(65,0,2.5,128);x.fillStyle='#f7f3ea';for(const u of[32,96])x.fillRect(u-1.2,10,2.6,50);
  const tx=new T.CanvasTexture(cv);tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const mat=new T.MeshStandardMaterial({map:tx,roughness:.85});
  for(const k in G.hw){const H=G.hw[k];for(const sg of H.segs){const d=[sg.dir[0],sg.dir[1]],p=[-d[1],d[0]],len=sg.len+sg.e0+sg.e1,m0=sg.len/2+(sg.e1-sg.e0)/2,cx=sg.a[0]+d[0]*m0,cz=sg.a[1]+d[1]*m0,hw=H.w/2-.6,y=H.y+.03;
    const pos=[],uv=[],ix=[0,1,2,0,2,3];[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]].forEach(([a,b,u,v])=>{pos.push(cx+p[0]*hw*a+d[0]*len/2*b,y,cz+p[1]*hw*a+d[1]*len/2*b);uv.push(u,v*len/16)});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,mat);if(m.geometry.attributes.normal.getY(0)<0)g.setIndex([0,2,1,0,3,2]),g.computeVertexNormals();m.receiveShadow=true;m.userData.hw=k;gh.add(m)}}}
 const cab=GEO([[bx(2.5,2.6,2.6,0,2.1,.2),'#fff'],[bx(2.3,1,.1,0,2.7,1.52),'#1b2a33'],[bx(2.6,.5,.4,0,.9,1.6),'#2e3031'],[bx(2.2,.5,3.2,0,.65,0),'#2e3031'],...[[-1.25,-.7],[1.25,-.7],[-1.25,.8],[1.25,.8]].map(([a,b])=>[cyl(.62,.62,.5,a,.62,b,'x'),'#111'])]);
 const trl=GEO([[bx(2.7,3.1,6.6,0,2.75,0),'#fff'],[bx(2.4,.45,6.4,0,.85,0),'#2e3031'],...[[-1.25,-2.3],[1.25,-2.3],[-1.25,-1.2],[1.25,-1.2]].map(([a,b])=>[cyl(.62,.62,.5,a,.62,b,'x'),'#111']),[bx(2.72,.3,6.62,0,3.1,0),'#e8e4d8']]);
 const flat1=GEO([[bx(2.5,.35,6.6,0,1.15,0),'#c9c5bb'],[bx(2.2,.45,6.4,0,.8,0),'#2e3031'],...[[-1.25,-2.3],[1.25,-2.3],[-1.25,-1.2],[1.25,-1.2]].map(([a,b])=>[cyl(.62,.62,.5,a,.62,b,'x'),'#111']),...[-2.8,0,2.8].map(z=>[bx(2.7,.14,.3,0,1.4,z),'#f8af02'])]);
 const carp=GEO([[sph(1.15,0,3.1,0,[.95,1.1,2.7]),'#fff'],[sph(.72,0,3.05,1.6,[.9,1,1]),'#fff'],[new T.ConeGeometry(.9,2,10).rotateX(-Math.PI/2).translate(0,3.1,-3.6),'#e8e4d8'],[bx(.2,1.2,1.6,0,4.35,.2),'#e8e4d8'],[bx(.2,.7,1.2,0,3.0,-3.9).rotateX(.4),'#ffe9a8'],[sph(.22,.62,3.5,2.15),'#111'],[sph(.22,-.62,3.5,2.15),'#111'],[sph(.3,0,2.8,2.3,[1,.5,.5]),'#2e3031'],[bx(1.8,.12,1,1.5,2.7,.8).rotateZ(.3),'#e8e4d8'],[bx(1.8,.12,1,-1.5,2.7,.8).rotateZ(-.3),'#e8e4d8']]);
 const tank=GEO([[cyl(1.3,1.3,5.8,0,2.9,0,'z'),'#fff'],[bx(2.4,.45,6.4,0,.85,0),'#2e3031'],...[[-1.25,-2.3],[1.25,-2.3],[-1.25,-1.2],[1.25,-1.2]].map(([a,b])=>[cyl(.62,.62,.5,a,.62,b,'x'),'#111']),[cyl(1.35,1.35,.3,0,2.9,2.8,'z'),'#2e3031'],[cyl(.35,.35,.8,0,4.3,0),'#2e3031']]);
 S.cabM=mv(cab,24,vc());S.trlM=mv(trl,14,vc());S.flatM=mv(flat1,6,vc());S.carpM=mv(carp,6,vc());S.tankM=mv(tank,2,vc());
 S.veh=[];
 {const ch=G.chains.sort((a,b)=>b.m.L-a.m.L)[0];S.ch=ch;if(ch){const NV=Math.min(14,Math.max(6,Math.round(ch.m.L/38))),CAPN=5;const cargo=['#f7f3ea','#f8af02','#35cfe8','#ff8a70','#7b61ff','#7fd6b5','#dcc79c'],cabc=['#f7f3ea','#f8af02','#2d8c8c','#d8321a','#33608f'];
   for(let i=0;i<NV;i++){const par=i%2,carpV=i%3===2&&i<CAPN*3;S.veh.push({i,lane:par,carp:carpV,s:(i+.4)/NV*2*ch.m.L,v:par?21:25,tint:new T.Color(cargo[i%cargo.length]),cabT:new T.Color(cabc[(i*3)%cabc.length]),pc:carpV?['#7fd6b5','#d9774f','#e8743b','#4a7fe0','#ffcf4a'][i%5]:null})}}}
 /* camion citerne de Prometheus : va chercher le robinet */
 S.truck={s:0,v:0,st:'home',t:6,lane:0,show:0};
 /* péages : barrières et panneau */
 {S.tolls=G.tolls.map(r=>({r,open:1,a:0}));S.armM=mv(GEO([[bx(3.2,.18,.18,1.6,0,0),'#d8321a'],[bx(.5,.2,.2,.3,0,0),'#f7f3ea'],[bx(.5,.2,.2,1.5,0,0),'#f7f3ea'],[bx(.5,.2,.2,2.7,0,0),'#f7f3ea']]),Math.max(1,S.tolls.length),vc());
  const mk=(txt,bg)=>{const cv=document.createElement('canvas');cv.width=384;cv.height=96;const x=cv.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,384,96);x.fillStyle='#fff';x.font='50px Dela';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,192,52);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t};
  S.tollTx=[mk('Péage','#1d5f66'),mk('Quota atteint','#b3261e')];S.tolls.forEach(t=>{const m=new T.Mesh(new T.PlaneGeometry(6.4,1.6),new T.MeshBasicMaterial({map:S.tollTx[0],toneMapped:false,side:T.DoubleSide}));const[x,z]=tollPos(t.r);m.position.set(x,t.r.y+6,z);t.r.hz?m.rotation.y=Math.PI/2:0;m.userData.hw=t.r.hw;t.sign=m;gh.add(m)})}

 /* ===== métro des Event Brokers ===== */
 const M=G.metro;S.metro=M;
 if(M){tg=gm;const col=new T.Color(M.c);S.metroMat=glass('#a9f1fa',.3);const tgm=tubeGeo([M.path.map(p=>[p[0],p[1],M.y])],2.4,16);S.tube=new T.Mesh(tgm,S.metroMat);S.tube.renderOrder=2;gm.add(S.tube);
  S.carM=mv(GEO([[bx(1.9,1.7,4.3,0,0,0),'#f7f3ea'],[bx(1.92,.8,3.6,0,.3,0),'#1b2a33'],[bx(1.94,.34,4.3,0,-.52,0),'#'+col.getHexString()],[bx(1.7,.16,3.9,0,.93,0),'#'+col.getHexString()]]),12,vc());
  S.msgM=mv(GEO([[bx(.62,.46,.54,0,0,0),'#fff'],[bx(.66,.1,.58,0,.1,0),'#f8af02']]),64,vc());
  S.trains=[0,1].map(i=>({i,s:i?M.st[M.st.length-1].s:M.st[0].s,dir:i?-1:1,st:i?M.st.length-1:0,state:'dwell',t:2+i*3,v:0,load:0,slots:12,n:0,unl:0,show:0,lat:i?1.15:-1.15}));
  S.stMk=M.st.map((s,i)=>{const a=lab(s.n,{h:4.2,bg:'#1d5f66'}),b=lab('Fermé : extension retirée',{h:3.6,bg:'#b3261e'});a.position.set(s.px,G.ground+9.2,s.pz);b.position.copy(a.position);gm.add(a,b);S.labels.push(a,b);return{a,b,show:0}});
  S.barM=mv(GEO([[bx(5.4,.35,.35,0,0,0),'#d8321a'],[bx(.5,.36,.36,-2,0,0),'#f7f3ea'],[bx(.5,.36,.36,0,0,0),'#f7f3ea'],[bx(.5,.36,.36,2,0,0),'#f7f3ea']]),M.st.length,vc());
  const ln=lab('Event Brokers : ligne 1',{h:4.6,bg:'#2d8c8c'});ln.position.set(M.path[0][0],G.ground+6.6,M.path[0][1]);gm.add(ln);S.labels.push(ln)}

 /* ===== collecteur géant ===== */
 if(c){
  tg=gc;
  const mats={pipe:glass('#bfeff5',.3),em:glass('#bfeff5',.34),tr:glass('#e2d6ff',.34),ev:glass('#ffe0bd',.34),me:glass('#c3f4fb',.34)};
  /* tuyaux : branches, trunks, émissaire */
  gc.add(new T.Mesh(tubeGeo(c.bins.map(b=>b.branch),.5),mats.pipe));
  gc.add(new T.Mesh(tubeGeo(c.trunks.map(t=>t.pts.map(p=>[p[0],p[1],c.yTr])),.9,12),mats.pipe));
  {const jn=c.trunks.map(t=>{const q=t.pts[t.pts.length-1];return[[q[0],q[1],c.yTr],[q[0],q[1],c.yEm]]});gc.add(new T.Mesh(tubeGeo(jn,.9,12),mats.pipe))}
  {const em=c.em.map(p=>[p[0],p[1],c.yEm]),l=em[em.length-1],f=c.fr(c.us,c.vs);gc.add(new T.Mesh(tubeGeo([em,[[l[0],l[1],c.yEm],[l[0],l[1],c.yIn],[f[0],f[1],c.yIn]]],1.4,14),mats.em))}
  /* entonnoir */
  const f0=c.fr(c.us,c.vs),fun=new T.Mesh(new T.CylinderGeometry(5.4,1.2,6,28,1,true),glass('#bfeff5',.3));fun.position.set(f0[0],c.y0+14.5,f0[1]);gc.add(fun);
  {const r=new T.Mesh(new T.TorusGeometry(5.4,.28,8,30),new T.MeshStandardMaterial({color:'#f8af02',roughness:.4}));r.rotation.x=Math.PI/2;r.position.set(f0[0],c.y0+17.5,f0[1]);gc.add(r);const nk=new T.Mesh(new T.CylinderGeometry(1.2,1.2,3,14,1,true),mats.pipe);nk.position.set(f0[0],c.y0+10,f0[1]);gc.add(nk)}
  /* voies, bus, chutes */
  const nz=ln=>c.fr(c.us+3.4,c.vs+(ln==='ev'?0:ln==='me'?-3.5:3.5));
  for(const ln of['ev','me','tr']){const b=c.bus[ln],n=nz(ln),bu=c.fr(b.u,0)[0],vs=c.ex.filter(e=>!e.pull&&e.lanes.includes(ln)).map(e=>c.fr(0,e.v)[1]);if(ln==='tr'){const o=c.ex.find(e=>e.vTr);if(o)vs.push(c.fr(0,o.vTr)[1])}
   const zs=[n[1],...vs],z0=Math.min(...zs),z1=Math.max(...zs);gc.add(new T.Mesh(tubeGeo([[[f0[0],f0[1],c.y0+7.6],[f0[0],f0[1],b.y],[n[0],n[1],b.y],[bu,n[1],b.y]],[[bu,z0,b.y],[bu,z1,b.y]]],.62,10),mats[ln]));
   const l=lab(LNAME[ln],{h:3.8,bg:LCOL[ln],fg:ln==='me'?'#12323a':'#fffaf0'});l.position.set(bu,b.y+2.6,c.fr(0,2.2)[1]-0);l.position.z=Math.min(z0,c.fr(0,2)[1])-1;gc.add(l);S.labels.push(l)}
  {const ch=[];for(const e of c.ex){if(e.pull)continue;for(const ln of e.lanes){const b=c.bus[ln],bu=c.fr(b.u,0)[0],z=c.fr(0,ln==='tr'&&e.vTr?e.vTr:e.v)[1];if(ln==='tr'&&!e.vTr)continue;ch.push([[bu,z,b.y],[bu,z,c.beltY+.9]])}if(e.vTr){const b=c.bus.tr,bu=c.fr(b.u,0)[0],z=c.fr(0,e.vTr)[1];ch.push([[bu,z,b.y],[bu,z,c.beltY+.9]])}}
   gc.add(new T.Mesh(tubeGeo(ch,.45,8),glass('#ffffff',.35)))}
  /* robinet de Prometheus : tuyau, cuve, niveau */
  if(c.pull&&c.spur){gc.add(new T.Mesh(tubeGeo([c.spur],.8,12),mats.me));const[tx,tz]=c.tap;const cu=new T.Mesh(new T.CylinderGeometry(1.7,1.7,4.4,18,1,true),glass('#c3f4fb',.38));cu.position.set(tx,c.tapY+2.4,tz);gc.add(cu);
   S.tankLvl=new T.Mesh(new T.CylinderGeometry(1.55,1.55,1,18),new T.MeshBasicMaterial({color:'#35cfe8',toneMapped:false}));S.tankLvl.position.set(tx,c.tapY,tz);gc.add(S.tankLvl);
   const l=lab('Prometheus : un camion vient chercher',{h:3.8,bg:'#e8743b'});l.position.set(tx,c.tapY+8.6,tz);gc.add(l);S.labels.push(l);
   S.flowM=new T.Mesh(new T.CylinderGeometry(.22,.22,1,8),new T.MeshBasicMaterial({color:'#35cfe8',toneMapped:false}));S.flowM.visible=false;gc.add(S.flowM)}
  /* billes */
  S.ballM=mv(new T.IcosahedronGeometry(.56,1),BCAP,new T.MeshBasicMaterial({toneMapped:false}));
  for(let i=0;i<BCAP;i++)S.balls.push({on:0,i});
  /* exporters : tapis, jauges, caisse de lot, horloge, lampes */
  S.X=c.ex.map((e,k)=>{const X={e,id:e.id,k,name:NAMES[e.id]??e.n??e.id,plug:1,q:0,last:0,stack:0,lim:0,shipped:0,lost:0,ovf:-99,col:XCOL[e.id]??'#f8af02',pulse:0};S.Xi[e.id]=X;
   if(!e.pull){const dk=c.fr(c.lu+2.4,e.v);X.dockW=[dk[0],dk[1]];const L2=e.routes.ev?.L??e.routes[e.lanes[0]].L;X.rl=L2;X.lim=L2}
   X.isl=[e.x,e.z];return X});
  const push=S.X.filter(x=>!x.e.pull);S.pushX=push;
  S.gaugeM=mv(bx(.9,1,.9),push.length,plain({roughness:.5}));S.ovlM=mv(bx(1,.2,1),push.length,new T.MeshBasicMaterial({transparent:true,opacity:.5,toneMapped:false,depthWrite:false}));
  S.lotM=mv(bx(.6,.6,.6),push.length*10,plain({roughness:.5}));S.tickM=mv(new T.SphereGeometry(.2,6,5),push.length*12,new T.MeshBasicMaterial({toneMapped:false}));
  S.crateM=mv(GEO([[bx(1.9,1.4,1.9),'#fff'],[bx(2,.3,2,0,.5,0),'#2e3031'],[bx(.4,1.45,2,0,0,0),'#2e3031']]),90,vc());
  S.lampM=mv(new T.SphereGeometry(.5,8,6),push.length+(c.pull?1:0)+c.bins.length,new T.MeshBasicMaterial({toneMapped:false}));
  for(const X of push){const e=X.e,l=lab(X.name,{h:3.6,bg:X.col});l.position.set(X.dockW[0]+1,c.y0+7.6,X.dockW[1]);gc.add(l);S.labels.push(l);X.lab=l;X.k2=push.indexOf(X)}
  /* poubelles : déchets qui s'accumulent quand un bâtiment est débranché */
  S.trashM=mv(bx(.8,.8,.8),c.bins.length*22,plain({roughness:.7}));
  /* tableau Couverture */
  {const cv=document.createElement('canvas');cv.width=1280;cv.height=800;S.bctx=cv.getContext('2d');S.btex=new T.CanvasTexture(cv);S.btex.colorSpace=T.SRGBColorSpace;S.btex.anisotropy=8;const b=c.board,pl=new T.Mesh(new T.PlaneGeometry(b.w,b.h),new T.MeshBasicMaterial({map:S.btex,toneMapped:false}));pl.position.set(b.x,b.y,b.z+.65);gc.add(pl);S.board=pl}
  /* onde de révélation */
  {const r=new T.Mesh(new T.RingGeometry(.97,1,96),new T.MeshBasicMaterial({color:'#f8af02',transparent:true,opacity:0,toneMapped:false,side:T.DoubleSide,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.set(f0[0],G.ground+.9,f0[1]);r.visible=false;gc.add(r);S.wave=r}
  S.E=c.bins.map((b,i)=>{const E={b,id:flat(b.id),name:b.b.n??b.id,idx:i,plug:1,built:0,seen:-99,nm:rnd(0,5),pile:0,route:b.route,lamp:i};S.Ei[E.id]=E;return E});
  S.svcE=S.E.filter(E=>E.b.b.kind==='svc');S.batE=S.E.filter(E=>E.b.b.kind!=='svc');
  /* haut-parleur de couverture sur chaque bac : lampe */
 }
 /* étiquettes d'autoroute */
 tg=gh;for(const k in G.hw){const H=G.hw[k],p=H.pts[0],l=lab(k+' : flux longs',{h:5,bg:'#2e3031'});l.position.set(p[0]+(H.segs[0].dir[0]||0)*14,H.y+7,p[1]+(H.segs[0].dir[1]||0)*14);l.userData.hw=k;l.userData.f0=420;l.userData.f1=900;gh.add(l);S.labels.push(l)}
 S.tmp=[0,0,0];S.col=new T.Color();return S}

/* ---------- API ---------- */
export function setExporter(id,on){const X=S?.Xi[exId(id)];if(!X)return false;on=!!on;if(on===!!X.plug)return true;X.plug=on?1:0;if(on){X.stack=0;X.lim=X.rl??0;for(const b of S.balls)if(b.on&&b.X===X&&b.held)b.held=0}else X.pulse=S.t;return true}
export function setBuilding(id,on){const E=S?.Ei[flat(id)];if(!E)return false;E.plug=on?1:0;return true}
export function emit(src,kind='ok'){if(!S)return;S.hasEmit=true;S.q.push({src,kind})}
export function reveal(){if(!S?.c)return;S.reveal={t:0};S.wave.visible=true;const f=S.c.fr(S.c.us,S.c.vs);for(const E of S.E){const d=Math.hypot(E.b.p[0]-f[0],E.b.p[1]-f[1]);S.later.push({t:S.t+d/100+.1,fn:()=>{E.flash=S.t;spawn(E,3)}})}}
export function stats(){if(!S?.c)return null;return{recv:S.recv,recvL:{...S.recvL},tampon:S.X.reduce((a,x)=>a+x.q,0),shipped:S.shipped,lost:S.lost,cover:S.E.filter(E=>S.t-E.seen<10).length,emitters:S.E.length,ms:S.ms,truck:S.truck.st,tank:Math.round(S.tank),trains:S.trains?.map(t=>{const o=[0,0,0];at(S.metro.m,t.s,o);return[t.state,t.st,Math.round(t.s),t.n,Math.round(o[0]),Math.round(o[2])]}),balls:S.balls.filter(b=>b.on).length,exporters:Object.fromEntries(S.X.map(x=>[x.id,{plug:x.plug,q:Math.round(x.q),lost:x.lost,stack:x.stack}])),open:S.open,veh:S.veh.length}}

/* objets suivables (sidebar) : un camion de l'autoroute ou une rame du métro ; .pos est lu à chaque image */
export function followable(kind){if(!S?.c&&!S?.metro&&!S?.ch)return null;const V=new T.Vector3();
 if(kind==='veh'){const l=S.veh.filter(q=>q.px!==undefined&&q.sh>.5);if(!l.length)return null;const q=l[Math.random()*l.length|0],y=(S.ch?.y??14.4)+2;
  return{t:'veh',get pos(){return V.set(q.px,y,q.pz)},fiche:()=>q.carp?'Une carpe de flux long sur l’autoroute (WebSocket, SSE, gRPC).':'Un camion sur l’autoroute : flux persistant vers le port est.'}}
 if(kind==='rame'){const M=S.metro;if(!M||!S.trains)return null;const l=S.trains.filter(t=>t.show>.5&&t.px!==undefined);if(!l.length)return null;const q=l[Math.random()*l.length|0],y=M.y+1.5;
  return{t:'rame',get pos(){return V.set(q.px,y,q.pz)},fiche:()=>'Une rame du métro des Event Brokers, '+q.n+' messages à bord.'}}
 return null}
export function positions(kind){if(!S)return[];const l=kind==='veh'?S.veh.filter(q=>q.px!==undefined&&q.sh>.5):(S.trains??[]).filter(t=>t.show>.5&&t.px!==undefined);return l.map(q=>[q.px,q.pz])}
/* données de la sidebar : exporters, compteurs, couverture, vue du collecteur */
export function panel(){const st=stats();if(!st)return null;const X=S.X.map(x=>({k:x.id,name:x.name,on:!!x.plug}));
 return{coverage:st.emitters?st.cover/st.emitters:0,counters:{recus:Math.round(st.recv),tries:Math.round(st.shipped+st.tampon+st.lost),tampon:Math.round(st.tampon),expedies:Math.round(st.shipped),perdus:Math.round(st.lost)},exporters:X,view:S.c?S.c.fr(S.c.lu*.55,S.c.lv*.5):null}}

/* ---------- billes ---------- */
function spawn(E,kind,delay=0){const b=S.balls.find(b=>!b.on);if(!b)return null;Object.assign(b,{on:1,stage:0,r:E.route,s:-delay*22,v:22,kind,w:kind<3?S.c.ech:1,E,X:null,held:0,cnt:0,y:0});return b}
function child(X,ln,kind,w,stage=1){const r=X.e.routes[ln];if(!r)return null;const b=S.balls.find(b=>!b.on);if(!b)return null;Object.assign(b,{on:1,stage,r,s:0,v:ln==='tr'?9:12,kind,w,E:null,X,held:0,cnt:0});return b}
function arriveX(X,w){X.q+=w;if(X.q>CAP){const o=X.q-CAP;X.q=CAP;X.lost+=o;S.lost+=o;X.ovf=S.t;fall(X)}}
function fall(X){const b=S.balls.find(b=>!b.on);if(!b)return;const e=S.c.fr(...X.e.end);Object.assign(b,{on:1,stage:3,kind:2,x:e[0],y:S.c.beltY+1,z:e[1],vx:rnd(3,6),vy:rnd(2,6),vz:rnd(-2,2),w:0,X:null,E:null,held:0})}
function crate(from,to,col,big=1){const k=S.ship.length;S.ship.push({from,to,t:0,T:Math.hypot(from[0]-to[0],from[1]-to[1])/20+.7,col:new T.Color(col),big})}
function atFunnel(b){const kind=b.kind,ln=LANE[kind],w=b.w,E=b.E;if(E)E.seen=S.t;S.recv+=w;S.recvL[ln]+=w;
 for(const X of S.pushX){if(!X.e.lanes.includes(ln))continue;
  if(ln==='tr'){if(X.e.routes.tr){const c2=child(X,'tr',kind,w,4);if(!c2){if(X.plug){X.shipped+=w;S.shipped+=w}else{X.lost+=w;S.lost+=w}}}continue}
  const c2=child(X,ln,kind,w);if(!c2){if(X.plug)arriveX(X,w);else arriveX(X,w)}}
 if(ln==='me'&&S.c.pull){const t=S.c.lane.tap;const b2=S.balls.find(q=>!q.on);if(b2)Object.assign(b2,{on:1,stage:2,r:t,s:0,v:14,kind:3,w,E:null,X:S.Xi.prom,held:0,cnt:0});else S.tank+=w}}
function endBall(b){b.on=0}

/* ---------- boucle ---------- */
export function update(dt,state={}){if(!S)return;const t00=performance.now();try{upd(dt,state)}finally{S.ms=(S.ms??0)*.95+(performance.now()-t00)*.05}}
function upd(dt,state){const t=S.t+=dt,G=S.G,c=S.c,built=state.built??(()=>1),ext=state.ext??{};S.cam=state.cam??S.cam;
 S.grp.visible=!state.hidden;if(state.hidden)return;
 const lay=state.layers??{},hb=Math.min(...Object.keys(G.hw).map(k=>built('hw:'+k)??1)),cb=built('coll')??1;const open=ext.events===0||ext.events===false||built('events')<.9?0:1;S.open=open;S.openT+=(open-S.openT)*Math.min(1,dt*3);
 /* ----- autoroutes ----- */
 const llm=(ext.llm===undefined?1:ext.llm?1:0)*(built('llm')>.9?1:0),hwOn=lay.hw===false?0:ss(.9,1,hb);for(const m of S.gh.children)if(m.userData.hw)m.visible=(built('hw:'+m.userData.hw)??1)>.95&&lay.hw!==false;
 if(S.ch){const ch=S.ch,Lc=ch.m.L,o=S.tmp,yy=ch.y+.12;let nc=0,nt=0,nf=0,nk=0;
  for(const q of S.veh){q.s=(q.s+q.v*dt)%(2*Lc);const fw=q.s<Lc,sl=fw?q.s:2*Lc-q.s,ln=ch.lanes.find(l=>l.o===(fw?1:-1)*(q.lane?5:1.8)),m=ln.m,Lm=m.L,head=at(m,Math.min(sl,Lm),o)+(fw?0:Math.PI),sc=hwOn*ss(0,10,sl)*(1-ss(Lm-10,Lm,sl))*(q.carp&&!llm?0:1);
   q.px=o[0];q.pz=o[2];q.sh=sc;at3(S.cabM,nc,o[0],yy,o[2],head,sc);S.cabM.setColorAt(nc++,q.cabT);
   const o2=[0,0,0],hb=at(m,fw?Math.max(0,sl-5.4):Math.min(Lm,sl+5.4),o2)+(fw?0:Math.PI);
   if(q.carp){at3(S.flatM,nf,o2[0],yy,o2[2],hb,sc);at3(S.carpM,nk,o2[0],yy+.2+Math.sin(t*2+q.i)*.04,o2[2],hb,sc,0,Math.sin(t*1.7+q.i)*.03);S.carpM.setColorAt(nk++,S.col.set(q.pc));nf++}
   else{at3(S.trlM,nt,o2[0],yy,o2[2],hb,sc);S.trlM.setColorAt(nt++,q.tint)}}
  for(let i=nt;i<14;i++)hide3(S.trlM,i);for(let i=nf;i<6;i++)hide3(S.flatM,i);for(let i=nk;i<6;i++)hide3(S.carpM,i);
  /* citerne de Prometheus : vient chercher le robinet (pull), puis repart */
  const T0=S.truck,X=S.Xi.prom;if(c?.pull&&X){const sg=c.tapSide??1,lgo=ch.lanes.find(l=>l.o===sg*1.8),lbk=ch.lanes.find(l=>l.o===-sg*1.8);
   if(T0.sT===undefined){T0.sT=nearS(lgo.m,c.tap);const isl=X.isl,raw=nearS(ch.m,isl);T0.sH=sg>0?Math.max(0,Math.min(raw,T0.sT-70)):Math.min(ch.m.L,Math.max(raw,T0.sT+70));T0.D=Math.abs(T0.sT-T0.sH)}
   if(T0.st==='home'){T0.show=0;if(X.plug){T0.t-=dt;if(T0.t<=0){T0.st='go';T0.d=0;T0.v=0}}}
   else if(T0.st==='go'||T0.st==='back'){T0.v=Math.min(24,T0.v+dt*14);const rem=T0.D-T0.d;if(T0.st==='go'&&rem<T0.v*T0.v/28)T0.v=Math.max(2.5,Math.sqrt(Math.max(0,rem)*28));T0.d+=T0.v*dt;T0.show=ss(0,6,T0.d)*(T0.st==='back'?1-ss(T0.D-8,T0.D,T0.d):1);
    if(T0.d>=T0.D){if(T0.st==='go'){T0.st='fill';T0.t=0;T0.take=S.tank;T0.v=0;T0.d=T0.D}else{T0.st='home';T0.t=SCRAPE;T0.show=0}}}
   else if(T0.st==='fill'){T0.t+=dt;if(T0.t>3.6){T0.st='back';S.tank=0;X.shipped+=T0.take;S.shipped+=T0.take;T0.d=0;T0.v=0}}
   const going=T0.st!=='back',s0=going?T0.sH+sg*T0.d:T0.sT-sg*T0.d,ln=going?lgo:lbk,dirSign=going?sg:-sg,sh=(T0.st==='fill'?1:T0.show)*hwOn;
   if(T0.st!=='home'&&sh>.01){const head=at(ln.m,cl(s0,0,ln.m.L),o)+(dirSign>0?0:Math.PI);at3(S.cabM,nc,o[0],yy,o[2],head,sh);S.cabM.setColorAt(nc++,S.col.set('#e8743b'));const o2=[0,0,0];at(ln.m,cl(s0-dirSign*5.4,0,ln.m.L),o2);at3(S.tankM,0,o2[0],yy,o2[2],head,sh)}else hide3(S.tankM,0);
   S.flowOn=T0.st==='fill'&&T0.t>.3&&T0.t<3.3}
  for(const m of[S.cabM,S.trlM,S.flatM,S.carpM,S.tankM]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
 /* péages */
 {const sg=!!state.surge;S.tolls.forEach((q,i)=>{q.open+=((sg?0:1)-q.open)*Math.min(1,dt*4);const[x,z]=tollPos(q.r),h=q.r.w/2+.3;const ang=q.open*1.25;
   if(q.r.hz)at3(S.armM,i,x-h,q.r.y+2.2,z,0,hwOn,0,ang);else at3(S.armM,i,x,q.r.y+2.2,z-h,-Math.PI/2,hwOn,0,ang);const want=S.tollTx[sg?1:0];if(q.sign.material.map!==want)q.sign.material.map=want,q.sign.material.needsUpdate=true;q.sign.visible=!!hwOn;});S.armM.instanceMatrix.needsUpdate=true}
 /* ----- métro ----- */
 if(S.metro){const M=S.metro,o=S.tmp;const mb=Math.min(...M.st.map(q=>built(q.svc)??1));S.gm.visible=mb>.95;S.metroMat.opacity=.1+.3*S.openT;S.metroMat.color.set(S.openT>.5?'#a9f1fa':'#9aa5a8');S.tube.visible=lay.metro!==false;const mo=S.openT;let nm=0;
  M.st.forEach((s,i)=>{const k=S.stMk[i],b=built(s.svc)>.9;const off=ext.events===0||ext.events===false;k.a.visible=b&&open>0;k.b.visible=b&&off;const sc=b&&off?1:0;at3(S.barM,i,s.px,G.ground+1.2,s.pz+3.25,0,sc||.0001)});
  S.barM.instanceMatrix.needsUpdate=true;
  for(const tr of S.trains){tr.show+=((open&&lay.metro!==false?1:0)-tr.show)*Math.min(1,dt*2.5);if(!open&&tr.show<.02)tr.n=0;
   const tgt=M.st[tr.st].s;if(open){if(tr.state==='dwell'){tr.t-=dt;
     if(tr.unl>0){tr.unl-=dt;tr.n=Math.max(0,tr.n-dt*12);if(tr.unl<=0){tr.n=0;tr.load=0}}
     else{tr.load+=dt;const n=Math.min(tr.slots,Math.floor(tr.load/.3));tr.n=n;if((n>=tr.slots&&tr.t<-.4)||tr.t<-5){tr.state='move';const nx=tr.st+tr.dir;if(nx<0||nx>=M.st.length)tr.dir*=-1;tr.st+=tr.dir;tr.v=0}}
    }else{const d=M.st[tr.st].s-tr.s;const dir=Math.sign(d)||tr.dir,rem=Math.abs(d);const vt=Math.min(28,Math.sqrt(2*16*rem)+1.5);tr.v+=cl(vt-tr.v,-30*dt,16*dt);tr.s+=dir*Math.min(rem,tr.v*dt);if(rem<.15){tr.s=M.st[tr.st].s;tr.state='dwell';tr.v=0;tr.t=1.2;tr.unl=1.1;tr.load=0}}}
   for(let k=0;k<3;k++){const ss0=tr.s-k*4.7*(tr.state==='move'||tr.state==='dwell'?(M.st[tr.st].s>=tr.s?1:1):1)*(tr.dir>0?1:-1)*0+(-4.7*k*(tr.dir>0?1:-1)),sc=tr.show;
    const sa=cl(tr.s+(tr.dir>0?-4.7*k:4.7*k),0,M.m.L),h=at(M.m,sa,o);o[0]+=Math.cos(h)*tr.lat;o[2]-=Math.sin(h)*tr.lat;at3(S.carM,tr.i*3+k,o[0],M.y-.1,o[2],h,sc);if(!k){tr.px=o[0];tr.pz=o[2]}
    for(let q=0;q<4;q++){const idx=k*4+q,vis=idx<tr.n&&sc>.05,gx=q%2?.55:-.55,gz=q<2?-1.1:1.1,cs=Math.cos(h),sn=Math.sin(h);if(vis){const fall=tr.unl>0?1-Math.max(0,tr.unl)/1.1:0;at3(S.msgM,tr.i*12+idx,o[0]+gx*cs+gz*sn,M.y+1.15+fall*2.2,o[2]-gx*sn+gz*cs,h,sc*(1-fall));S.msgM.setColorAt(tr.i*12+idx,S.col.set(['#ff7a1a','#35cfe8','#f8af02','#ffffff'][(idx+tr.i)%4]))}else hide3(S.msgM,tr.i*12+idx)}}}
  S.carM.instanceMatrix.needsUpdate=S.msgM.instanceMatrix.needsUpdate=true;S.msgM.instanceColor.needsUpdate=true}
 /* ----- collecteur ----- */
 S.gc.visible=cb>.95&&lay.pipes!==false;if(c&&cb>.95)collect(dt,state,built);
 /* étiquettes : fondu selon la distance */
 {const cm=S.cam;for(const l of S.labels){if(!cm){continue}const d=Math.hypot(cm.x-l.position.x,cm.y-l.position.y,cm.z-l.position.z);const k=cl(d/320,.3,1.5);l.scale.set(l.userData.h*k*l.userData.ar,l.userData.h*k,1);const q=1-ss(l.userData.f0??300,l.userData.f1??620,d);l.material.opacity+=(q*(lay.labels===false?0:1)-l.material.opacity)*Math.min(1,dt*6);if(l.userData.stk)l.visible=l.userData.stk()}}
}
function nearS(m,tap){let b=0,bd=1e9;for(let s=0;s<=m.L;s+=1){const o=[0,0,0];at(m,s,o);const d=Math.hypot(o[0]-tap[0],o[2]-tap[1]);if(d<bd){bd=d;b=s}}return b}

function collect(dt,state,built){const c=S.c,G=S.G,t=S.t,tmp=S.tmp;
 /* ----- émetteurs ----- */
 for(const E of S.E)E.built=(built(E.b.id)??1)>.95?1:0;
 let ev=state.events;if(ev===undefined&&!S.hasEmit){S.synT-=dt;ev=[];if(S.synT<0){S.synT=.18;const bs=S.batE.filter(E=>E.built);if(bs.length){ev.push({src:bs[Math.random()*bs.length|0].id,kind:Math.random()<.12?'ref':'ok'})}}}
 const all=[...S.q,...(ev??[])];S.q.length=0;
 for(const e of all){const E=S.Ei[flat(e.src)];if(!E)continue;const kind=e.kind==='ref'?1:e.kind==='sus'?2:0;if(!E.built||!E.plug)continue;spawn(E,kind);
  if(kind===0&&Math.random()<.22)spawn(E,4,.15);
  if(kind===0&&S.svcE.length&&Math.random()<.5){const s=S.svcE[Math.random()*S.svcE.length|0];if(s.built&&s.plug)spawn(s,0,.3)}}
 for(const E of S.E){E.nm-=dt;if(E.nm<=0){E.nm=5;if(E.built&&E.plug)spawn(E,3)}
  if(E.built&&!E.plug){E.pile=Math.min(22,E.pile+dt*.9)}else E.pile=Math.max(0,E.pile-dt*(E.built?7:30))}
 for(let i=S.later.length-1;i>=0;i--)if(t>=S.later[i].t){S.later[i].fn();S.later.splice(i,1)}
 /* ----- billes ----- */
 const M=S.ballM;let nb=0;
 for(const b of S.balls){if(!b.on){continue}
  if(b.stage===3){b.vy-=36*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<=G.water+.2){b.on=0;S.hooks.splash?.(b.x,b.z);continue}at3(M,nb,b.x,b.y,b.z,0,1);M.setColorAt(nb++,S.col.set(COLS[2]));continue}
  if(!b.held){let v=b.v;if(b.stage===0)v*=b.s<4?.5+b.s/8:1;const X=b.X,nx=b.s+v*dt;
   if(b.stage===1&&X&&!X.plug&&nx>=X.lim&&X.stack<14){b.s=X.lim;b.held=1;X.stack++;X.lim=X.rl-.95*X.stack;if(!b.cnt){b.cnt=1;arriveX(X,b.w)}}
   else if(nx>=b.r.L){b.s=b.r.L;if(b.stage===0){atFunnel(b);b.on=0}else if(b.stage===1){if(!b.cnt){b.cnt=1;arriveX(X,b.w)}b.on=0}else if(b.stage===2){S.tank+=b.w;b.on=0}else if(b.stage===4){if(X.plug){X.shipped+=b.w;S.shipped+=b.w;crate(X.dockW,X.isl,'#7b61ff',0)}else{X.lost+=b.w;S.lost+=b.w;fall(X)}b.on=0}}
   else b.s=nx}
  if(!b.on||b.s<0)continue;
  at(b.r,b.s,tmp);const wob=b.stage===0?Math.sin(t*6+b.i)*.04:0;at3(M,nb,tmp[0],tmp[1]+wob,tmp[2],0,b.stage===0?1:.82);M.setColorAt(nb++,S.col.set(COLS[b.kind]))}
 M.count=nb;
 M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true;
 /* ----- tapis : files, lots, caisses ----- */
 const gm=S.gaugeM,ov=S.ovlM,lot=S.lotM,tk=S.tickM,lamp=S.lampM;let ln=0;
 S.pushX.forEach((X,i)=>{const e=X.e,w=X.plug;
  if(X.plug){if(X.q>=LOT||(X.q>0&&t-X.last>=LOT_T)){const n=Math.min(LOT,X.q);X.q-=n;X.shipped+=n;S.shipped+=n;X.last=t;crate(X.dockW,X.isl,X.col,1)}if(X.q===0)X.last=t}else X.last=t;
  const fill=cl(X.q/CAP),dk=X.dockW,py=c.y0;
  /* jauge de file (5000) */
  const h=.4+fill*8,gx=c.fr(c.lu-6,e.v+1.45);O.scale.set(1,h,1);O.position.set(gx[0],py+h/2+.2,gx[1]);O.rotation.set(0,0,0);O.updateMatrix();gm.setMatrixAt(i,O.matrix);gm.setColorAt(i,S.col.setHSL(.38*(1-fill),.85,.52));
  /* tapis engorgé : voile rouge qui pulse */
  const jam=!X.plug||fill>.6,bl=c.fr((c.belt0+c.lu-1.5)/2,e.v);O.scale.set(c.lu-1.5-c.belt0,1,2.3);O.position.set(bl[0],py+.95,bl[1]);O.rotation.set(0,0,0);O.updateMatrix();if(jam)ov.setMatrixAt(i,O.matrix);else hide3(ov,i);ov.setColorAt(i,S.col.set(fill>.98?'#ff2d1e':'#ff8a1f'));
  /* caisse de lot : cubes proportionnels à q % 100 */
  const lf=X.plug?Math.min(10,Math.floor((X.q%LOT||(X.q>=LOT?LOT:0))/LOT*10)):10,ck=c.fr(c.lu+2.6,e.v);
  for(let k=0;k<10;k++){if(k<lf){at3(lot,i*10+k,ck[0]-.9+(k%3)*.9-.0,py+.5+Math.floor(k/3)*.62,ck[1]-.9+((k/3|0)%2)*.9+(k%2)*.1,0,1);lot.setColorAt(i*10+k,S.col.set(X.plug?X.col:'#ff2d1e'))}else hide3(lot,i*10+k)}
  /* horloge 30 s : douze billes qui s'allument */
  const on=X.plug&&X.q>0?Math.floor((t-X.last)/LOT_T*12):0,tx=c.fr(c.lu+2.6,e.v);for(let k=0;k<12;k++){const a=k/12*Math.PI*2;O.position.set(tx[0],py+3.3+Math.cos(a)*1.3,tx[1]+Math.sin(a)*1.3);O.rotation.set(0,0,0);O.scale.setScalar(1);O.updateMatrix();tk.setMatrixAt(i*12+k,O.matrix);tk.setColorAt(i*12+k,S.col.set(k<on?'#f8af02':'#4a4f55'))}
  /* lampe de branchement */
  O.position.set(dk[0]-.6,py+4.6,dk[1]+2.3);O.scale.setScalar(1);O.rotation.set(0,0,0);O.updateMatrix();lamp.setMatrixAt(ln,O.matrix);lamp.setColorAt(ln++,S.col.set(X.plug?'#3fdc8a':'#ff3b2f'))});
 /* robinet : lampe + cuve */
 const prom=S.Xi.prom;if(prom){const[tx,tz]=c.tap;O.position.set(tx+1.9,c.tapY+3.2,tz);O.scale.setScalar(1);O.rotation.set(0,0,0);O.updateMatrix();lamp.setMatrixAt(ln,O.matrix);lamp.setColorAt(ln++,S.col.set(prom.plug?'#3fdc8a':'#ff3b2f'));
  S.tankShow+=(S.tank-S.tankShow)*Math.min(1,dt*6);const lv=cl(S.tankShow/60);S.tankLvl.scale.set(1,Math.max(.01,lv*4.2),1);S.tankLvl.position.y=c.tapY+Math.max(.01,lv*4.2)/2;
  if(S.flowOn){S.flowM.visible=true;S.flowM.position.set(tx,c.tapY-1.8,tz);S.flowM.scale.set(1,3.4,1)}else S.flowM.visible=false}
 /* lampes des bacs : vert = une bille reçue depuis 10 s, orange = débranché */
 S.E.forEach(E=>{const b=E.b,seen=t-E.seen<10;let col=E.built?(E.plug?(seen?'#3fdc8a':'#ff3b2f'):'#ff8a1f'):'#555a60',sc=E.built?1:0,fl=E.flash?Math.max(0,1-(t-E.flash)*1.5):0;O.position.set(b.p[0],S.G.ground+4.4+fl*1.4,b.p[1]);O.scale.setScalar(sc*(1+fl*1.6)||.0001);O.rotation.set(0,0,0);O.updateMatrix();lamp.setMatrixAt(ln,O.matrix);lamp.setColorAt(ln++,S.col.set(col))});
 for(const m of[gm,ov,lot,tk,lamp]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 /* ----- caisses en vol ----- */
 {let n=0;for(let i=S.ship.length-1;i>=0;i--){const q=S.ship[i];q.t+=dt;if(q.t>=q.T){S.hooks.splash?.(q.to[0],q.to[1]);S.ship.splice(i,1)}}
  for(const q of S.ship){if(n>=90)break;const u=q.t/q.T,x=q.from[0]+(q.to[0]-q.from[0])*u,z=q.from[1]+(q.to[1]-q.from[1])*u,y=c.y0+2+(14-c.y0-2)*u+Math.sin(u*Math.PI)*16;at3(S.crateM,n,x,y,z,Math.atan2(q.to[0]-q.from[0],q.to[1]-q.from[1])+u*3,q.big?1:.55);S.crateM.setColorAt(n++,q.col)}
  for(let i=n;i<90;i++)hide3(S.crateM,i);S.crateM.instanceMatrix.needsUpdate=true;if(S.crateM.instanceColor)S.crateM.instanceColor.needsUpdate=true}
 /* ----- déchets des bacs débranchés ----- */
 {let n=0;S.E.forEach((E,bi)=>{const k=Math.floor(E.pile),b=E.b.p;for(let j=0;j<22;j++){const id=n;if(j<k&&E.built){n++;const a=j*2.4,r=2.3+((j*37)%7)*.28,h=(j%3)*.5;at3(S.trashM,id,b[0]+Math.cos(a)*r,S.G.ground+.4+h,b[1]-Math.abs(Math.sin(a))*r-.4,a,.7+((j*13)%5)*.12,.2*Math.sin(j),.15*Math.cos(j));S.trashM.setColorAt(id,S.col.set(['#f6e7c6','#c9c5bb',E.b.b.cHex??'#ff8a1f','#8a5430'][j%4]))}}});S.trashM.count=n;S.trashM.instanceMatrix.needsUpdate=true;if(S.trashM.instanceColor)S.trashM.instanceColor.needsUpdate=true}
 /* ----- onde de révélation ----- */
 if(S.reveal){S.reveal.t+=dt;const r=S.reveal.t*100+4;S.wave.scale.set(r,r,1);S.wave.material.opacity=Math.max(0,.9-S.reveal.t/4);if(S.reveal.t>4){S.reveal=null;S.wave.visible=false}}
 /* ----- tableau ----- */
 S.boardT-=dt;if(S.boardT<0){S.boardT=.25;drawBoard()}
}

function drawBoard(){const x=S.bctx,W=1280,H=800,c=S.c,t=S.t;x.fillStyle='#141c26';x.fillRect(0,0,W,H);x.textBaseline='alphabetic';
 x.fillStyle='#f8af02';x.fillRect(0,0,W,16);x.textAlign='left';x.fillStyle='#f8af02';x.font='58px Dela';x.fillText('Collecteur',44,100);x.fillStyle='#8fa3b5';x.font='700 28px Zen';x.fillText('tout ce que la ville produit part ici',44,140);
 /* couverture */
 x.fillStyle='#f7f3ea';x.font='38px Dela';x.fillText('Couverture',44,206);const n=S.E.length,cov=S.E.filter(E=>E.built&&t-E.seen<10).length,act=S.E.filter(E=>E.built).length;x.textAlign='right';x.fillStyle=cov===act&&act?'#3fdc8a':'#ff8a1f';x.fillText(cov+' / '+act,740,206);x.textAlign='left';
 const cols=7,cw=100,ch=94;S.E.forEach((E,i)=>{const cx=44+(i%cols)*cw+cw/2-8,cy=250+(i/cols|0)*ch+22,seen=t-E.seen<10,col=!E.built?'#3c4650':!E.plug?'#ff8a1f':seen?'#3fdc8a':'#ff3b2f';x.fillStyle=col;x.beginPath();x.arc(cx,cy,19,0,7);x.fill();if(E.built&&seen&&E.plug){x.strokeStyle='#141c26';x.lineWidth=5;x.lineCap='round';x.beginPath();x.moveTo(cx-8,cy);x.lineTo(cx-2,cy+7);x.lineTo(cx+9,cy-7);x.stroke()}
  x.fillStyle=E.built?'#c8d3de':'#5f7386';x.textAlign='center';x.font='700 19px Zen';const nm=(E.b.b.n??E.b.id);x.fillText(nm.length>10?nm.slice(0,9)+'.':nm,cx,cy+40);x.textAlign='left'});
 /* compteurs */
 const px=790;x.fillStyle='#1b2633';x.fillRect(px-20,170,490,600);const tam=S.pushX.reduce((a,q)=>a+q.q,0),fm=v=>Math.round(v).toLocaleString('fr-FR').replace(/ /g,' ');
 const big=(lbl,v,y,col)=>{x.fillStyle='#8fa3b5';x.font='700 26px Zen';x.fillText(lbl,px,y);x.fillStyle=col;x.font='54px Dela';x.fillText(fm(v),px,y+54)};
 big('Reçus',S.recv,214,'#f7f3ea');big('En tampon',tam,324,tam>CAP*.5?'#ff8a1f':'#f8af02');big('Expédiés',S.shipped,434,'#3fdc8a');x.fillStyle='#8fa3b5';x.font='700 19px Zen';x.fillText('une copie par exporter concerné',px+250,488);if(S.lost>0){x.fillStyle='#ff6b5a';x.font='700 26px Zen';x.fillText('Perdus (débordement) : '+fm(S.lost),px,548)}
 /* files par exporter */
 x.font='700 20px Zen';S.pushX.forEach((X,i)=>{const y=606+i*28,f=cl(X.q/CAP);x.fillStyle='#8fa3b5';x.textAlign='left';x.fillText(X.name.slice(0,13),px,y);x.fillStyle='#2a394a';x.fillRect(px+170,y-17,260,18);x.fillStyle=X.plug?(f>.6?'#ff8a1f':'#35cfe8'):'#ff3b2f';x.fillRect(px+170,y-17,260*f,18);if(!X.plug){x.fillStyle='#ff6b5a';x.fillText('débranché',px+270,y-2)}});
 x.fillStyle='#8fa3b5';x.font='700 20px Zen';x.textAlign='left';x.fillText('File 5000 · lot 100 ou '+LOT_T+' s · 1 bille orange ou corail = '+c.ech+' événements',44,H-30);
 const t0=S.Xi.prom;S.btex.needsUpdate=true}

export const struct=infraStruct;
export const groups=GROUPS;
export default {init,update,setExporter,setBuilding,emit,reveal,stats,followable,panel,positions,struct:infraStruct,groups:GROUPS};
