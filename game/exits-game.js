/* Colle entre les recettes (exits.js) et le moteur (app.js) :
   table des 12 menaces, état d'un suspect au point de contrôle, disparition, nœuds du cluster, retouches de textes.
   Aucune coordonnée en dur : les portes, les ponts et les emplacements arrivent par l'objet L. */
import THREATS from './xdata/threats.json';
import {EXITS as RUN} from './xdata/index.js';
import {createExits} from './exits.js';
import {PALETTE} from './exits-schema.js';

/* le tycoon (content/threats, content/exits) nomme certaines recettes autrement : alias vers les recettes jouables */
const ALIAS={vacuum:'vacuum-pipe',toboggan:'toboggan-retry'},EXITS={...RUN};for(const k in ALIAS)EXITS[k]=RUN[ALIAS[k]];
export const TH=THREATS;
export const BAD=TH.map(t=>[t.name.fr,t.look.item]);
export const hex=c=>PALETTE[c]??c;
/* adaptateur du plan (layout.js) : portes, gardes fixes aux portes et aux ponts, baies de nœuds, ponts contrôlables.
   Aucune coordonnée en dur : tout vient de LY.START, LY.EDGES (ponts = arêtes marquées), LY.HUBS et LY.ND. */
export function adaptLayout(LY){
 const ND=LY.ND,gates=[...LY.START],out=new Set(LY.OUT),posts=[];
 for(const g of gates)posts.push([g,-3.4],[g,3.4]);
 const br=LY.EDGES.filter(e=>e[2]&&!out.has(e[0])&&!out.has(e[1])).map(([a,b])=>({a,b,m:[(ND[a][0]+ND[b][0])/2,(ND[a][1]+ND[b][1])/2]}));
 br.sort((p,q)=>Math.hypot(p.m[0],p.m[1]-60)-Math.hypot(q.m[0],q.m[1]-60));
 const bridges=[],seen=new Set();
 for(const e of br){if(bridges.length>=3)break;if(seen.has(e.a)||seen.has(e.b))continue;seen.add(e.a);seen.add(e.b);bridges.push(e);posts.push([e.a,-2.8],[e.b,2.8])}
 const bridgeNodes=bridges.flatMap(e=>[e.a,e.b]);
 const used=new Set([...gates,...bridgeNodes,...LY.OUT]),slotNodes=[...LY.HUBS.filter(k=>!used.has(k)),...Object.keys(ND).filter(k=>!used.has(k)&&!LY.HUBS.includes(k))].slice(0,16);
 return{gates,bridgeNodes,posts,nodeSlots:slotNodes}}
const SHORT=['Fausse clé','Faux passeport','Injection SQL','Prompt piégé','Bot','Scanner','Bourrage','Fuite de carte','Jeton falsifié','Clé volée','Pic légitime','Boucle d’agent IA'];
export const SHORTNAME=i=>SHORT[i]??TH[i].name.fr;

/* textes qui parlaient encore de prison ou de poursuite, retouchés sans toucher à data.js */
export function retext(INFO,EXT){
 const R=(s,a,b)=>typeof s==='string'?s.split(a).join(b):s;
 for(const k in INFO){INFO[k]=INFO[k].map(v=>typeof v==='string'?R(R(v,'une fausse clé finit en prison avec son porteur','une fausse clé est refusée avec un 401, en confettis'),'Les agents la vérifient','Les gardes la vérifient'):v)}
 if(INFO.prison){INFO.prison[0]='Le Bannissement';INFO.prison[1]='Option : les récidivistes restent dehors';INFO.prison[2]='Un contrôle qui refuse peut aussi bannir la source pour un temps.';INFO.prison[3]='Le bannissement est une option, jamais le chemin par défaut : la plupart des menaces disparaissent au point de contrôle. Le compteur ci-dessous suit les sources bannies pendant votre visite.'}
 if(EXT.waf)EXT.waf[1]='Le contenu est inspecté. Injections, bots et scanners disparaissent au point de contrôle.';
 EXT.ban=['Bannissement','Les récidivistes ne reviennent pas pendant trois vagues.','Les récidivistes reviennent après leur disparition.']}

export function createExitGame(G){
 const{T,scene,cam,calm,ND,built,say,stat,caught,len,L}=G;
 const EX=createExits(T,scene,{calm,exits:EXITS,ground:2.4});
 const need=k=>TH[k].need;
 const can=k=>{const n=need(k);return n==='core'||n==='waf'||built(n)};              /* le suspect peut-il apparaître ? */
 const sees=k=>G.sees?.(TH[k].control.id)??(()=>{const n=need(k);return n==='core'||built(n)})();                          /* le contrôle existe-t-il ? */
 const pt=k=>new T.Vector3(ND[k][0],2.4,ND[k][1]);
 /* appelé à chaque nouvelle route : repère la porte ou le pont où le suspect sera contrôlé */
 const route=w=>{const br=TH[w.kind].at==='bridge';let i=br?w.ns.findIndex(k=>L.bridgeNodes.includes(k)):-1;if(i<0)i=w.ns.findIndex(k=>L.gates.includes(k));w.cp=i<0?null:w.ns[i];w.cpS=i<0?0:len(w.ns.slice(0,i+1))};
 const begin=(w,PO,a)=>{const t=TH[w.kind];w.st='check';w.ct=0;w.s=Math.max(w.s,w.cpS);
  w.xs=EX.begin({pos:PO.clone(),heading:a,ring:t.control.color,kind:w.kind,ctrl:w.cp?pt(w.cp):PO,colors:{top:t.look.top??'ink',skin:'skin'},
   code:t.wire.code,tip:{code:t.wire.code,label:t.wire.label,text:t.tip.fr,src:t.source.map(s=>s.ref).join(' ; '),verified:t.wire.verified}});
  G.onCheck?.(w,t)};
 const play=w=>{const t=TH[w.kind];if(w.xs.play(t.exit)){w.st='exit'}else{w.xs.dispose();w.xs=null;finish(w,true)}};
 /* marche : atteint le point de contrôle, ou passe sans être vu */
 const roam=(w,PO,a)=>{if(w.s<0)return;
  if(sees(w.kind)&&w.cp&&w.s>=w.cpS)begin(w,PO,a);
  else if(w.s>w.r.L){if(sees(w.kind)){begin(w,PO,a)}else{w.st='x';w.hide=1;stat('miss');say('Attaque passée',TH[w.kind].name.fr+' : '+(need(w.kind)==='waf'?'Threat Protection':need(w.kind)==='llm'?'l’extension LLM':'Biscuit Studio')+' n’est pas installée, personne ne l’a contrôlée.','r');G.onMiss?.(w)}}};
 const check=(w,dt)=>{w.ct+=dt;if(w.ct>=(calm?.35:.55))play(w)};
 const finish=(w,silent)=>{const t=TH[w.kind];stat('ref');caught[w.kind]++;
  if(!silent)say(t.name.fr,t.control.name.fr+' : '+t.wire.code+', '+t.wire.label+'.','s');
  const ban=G.ban?.()&&t.jailable;w.xs=null;w.st='x';w.hide=1;w.idle=!w.auto;if(ban){w.idle=1;w.unban=G.now()+180}G.onDone?.(w,ban)};
 const apply=(w,O,sc)=>{const A=w.xs.actor,E=apply.E??=new T.Euler();O.position.copy(A.pos);O.quaternion.setFromEuler(E.set(A.rot.x,A.rot.y,A.rot.z,'YXZ'));const k=A.visible?1:.0001;O.scale.set(Math.max(sc*A.scale.x*k,.0001),Math.max(sc*A.scale.y*k,.0001),Math.max(sc*A.scale.z*k,.0001))};
 /* ---------- nœuds du cluster : les agents ajoutés sont des postes de plus, pas des policiers ---------- */
 const racks=(()=>{const bx=(w,h,d,x,y,z,c)=>{const g=new T.BoxGeometry(w,h,d).translate(x,y,z),col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([col.r,col.g,col.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g.toNonIndexed()};
  const gs=[bx(2.1,3.6,1.5,0,1.8,0,'#2e3031'),bx(1.8,.22,.1,0,3,.78,'#35cfe8'),bx(1.8,.22,.1,0,2.4,.78,'#f8af02'),bx(1.8,.22,.1,0,1.8,.78,'#7fd6b5'),bx(1.8,.22,.1,0,1.2,.78,'#f8af02'),bx(2.3,.2,1.7,0,3.7,0,'#f8af02')];
  const p=[],n=[],c=[];gs.forEach(g=>{p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);c.push(...g.attributes.color.array)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}),L.nodeSlots.length*2);m.count=0;m.frustumCulled=false;m.castShadow=true;scene.add(m);return m})();
 const slots=[];L.nodeSlots.forEach(k=>{slots.push([k,-2.8],[k,2.8])});let nNodes=0;const O3=new T.Object3D();
 const removeNode=()=>{if(nNodes<=0)return false;nNodes--;racks.count=nNodes;racks.instanceMatrix.needsUpdate=true;return true};
 const addNode=()=>{if(nNodes>=slots.length)return null;const[node,hx]=slots[nNodes],i=nNodes++;O3.position.set(ND[node][0]+hx*1.35,2.4,ND[node][1]+.6);O3.rotation.set(0,hx<0?.5:-.5,0);O3.scale.setScalar(1);O3.updateMatrix();racks.setMatrixAt(i,O3.matrix);racks.count=nNodes;racks.instanceMatrix.needsUpdate=true;return{node,hx}};
 const resetNodes=()=>{nNodes=0;racks.count=0};
 return{EX,TH,sees,can,route,roam,check,finish,apply,addNode,removeNode,resetNodes,nodes:()=>nNodes,maxNodes:slots.length,update:dt=>EX.update(dt,cam),begin,play}}
