/* Géométrie dérivée de l'objet L (aucune coordonnée en dur). Pur JS, sans three.
   Partagé par infra-struct.js (briques, appelé depuis city.js) et infra.js (scène vivante).

   Schéma de L (voir NOTES.md) :
   { ground, water,
     hw:{A1:{y,w,pts:[[x,z]..],sorties:[[id,coord]],peages:[id]}, A2:{..}},
     metro:{c, y?, st:[[id,nom,x,z,svc?]], path?:[[x,z]..]},
     bats:[{id,n,x,z,w,d,top,c,kind:'bat'|'svc'}],           x,z = coin minimal
     coll:{x,z,w,d,y?, emissary:[[x,z]..], trunks:[[[x,z]..]..], tap?:[x,z], panel?:{ry}, echelle?},
     exporters:[{id,n,x,z,mode:'push'|'pull',lanes?:[..]}] }                         */
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const LANES_BY_ID={elastic:['ev'],webhook:['ev'],kafka:['ev'],splunk:['ev'],datadog:['ev','me'],otlp:['ev','me'],prom:['me']};
export const ALIAS={elasticsearch:'elastic',opentelemetry:'otlp',otel:'otlp',prometheus:'prom','prometheus (pull)':'prom'};
export const flat=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'');
export const exId=s=>{const f=flat(s);return ALIAS[f]??f};

/* polylignes */
export function meas(pts){const d=[0];for(let i=1;i<pts.length;i++)d.push(d[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],(pts[i][2]??0)-(pts[i-1][2]??0)));return{p:pts,d,L:d[d.length-1]}}
export function at(m,s,o=[0,0,0]){const{p,d}=m;if(s<=0){o[0]=p[0][0];o[1]=p[0][2]??0;o[2]=p[0][1];return Math.atan2(p[1][0]-p[0][0],p[1][1]-p[0][1])}
 let i=1;while(i<d.length-1&&d[i]<s)i++;const A=p[i-1],B=p[i],t=Math.min(1,(s-d[i-1])/((d[i]-d[i-1])||1));o[0]=A[0]+(B[0]-A[0])*t;o[2]=A[1]+(B[1]-A[1])*t;o[1]=(A[2]??0)+((B[2]??0)-(A[2]??0))*t;return Math.atan2(B[0]-A[0],B[1]-A[1])}
/* point le plus proche sur une polyligne : [s, x, z, distance] */
export function near(pts,x,z){let best=[0,pts[0][0],pts[0][1],1e9],acc=0;for(let i=1;i<pts.length;i++){const A=pts[i-1],B=pts[i],dx=B[0]-A[0],dz=B[1]-A[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-A[0])*dx+(z-A[1])*dz)/l2)),px=A[0]+dx*t,pz=A[1]+dz*t,q=Math.hypot(px-x,pz-z);if(q<best[3])best=[acc+Math.sqrt(l2)*t,px,pz,q];acc+=Math.sqrt(l2)}return best}
/* décalage latéral de polyligne (à droite du sens de marche, x à droite, z vers le bas), joint d'onglet */
export function offset(pts,o){const out=[],n=pts.length,nm=i=>{const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]};
 for(let i=0;i<n;i++){let a=i>0?nm(i-1):nm(0),b=i<n-1?nm(i):nm(n-2),mx=a[0]+b[0],mz=a[1]+b[1],ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const c=Math.max(.5,mx*a[0]+mz*a[1]);out.push([pts[i][0]+mx*o/c,pts[i][1]+mz*o/c])}return out}

export function geo(L){
 const G={};G.ground=L.ground??2.4;G.water=L.water??1.05;
 const bats=L.bats??[];G.bats=bats.map(b=>({...b,cx:b.x+b.w/2,cz:b.z+b.d/2}));
 const cc=L.cityC??(G.bats.length?[G.bats.reduce((a,b)=>a+b.cx,0)/G.bats.length,G.bats.reduce((a,b)=>a+b.cz,0)/G.bats.length]:[0,0]);G.cityC=cc;

 /* ---------- autoroutes ---------- */
 G.hw={};G.ramps=[];G.tolls=[];
 for(const k of Object.keys(L.hw??{})){const h=L.hw[k],y=h.y??14.4,w=h.w??14,pts=h.pts,segs=[];
  for(let i=1;i<pts.length;i++){const A=pts[i-1],B=pts[i],hz=Math.abs(B[1]-A[1])<1e-6;segs.push({a:A,b:B,hz,len:Math.hypot(B[0]-A[0],B[1]-A[1]),dir:[Math.sign(B[0]-A[0]),Math.sign(B[1]-A[1])]})}
  G.hw[k]={k,y,w,pts,segs};
  for(const[id,co,len]of h.sorties??[]){const sg=segs.find(s=>s.hz?(co>=Math.min(s.a[0],s.b[0])&&co<=Math.max(s.a[0],s.b[0])):(co>=Math.min(s.a[1],s.b[1])&&co<=Math.max(s.a[1],s.b[1])));if(!sg)continue;
   const p=sg.hz?[co,sg.a[1]]:[sg.a[0],co],n=sg.hz?[0,Math.sign(cc[1]-p[1])||-1]:[Math.sign(cc[0]-p[0])||-1,0];
   const r={id,hw:k,y,w:6,p,n,x0:p[0]+n[0]*(w/2),z0:p[1]+n[1]*(w/2),hz:sg.hz,toll:(h.peages??[]).includes(id),len};G.ramps.push(r);if(r.toll)G.tolls.push(r)}}
  /* les tabliers se prolongent d'une demi-largeur aux jonctions entre autoroutes */
 {const all=[];for(const k in G.hw)for(const p of G.hw[k].pts)all.push(p);for(const k in G.hw){const H=G.hw[k];for(const sg of H.segs){const ex=p=>all.filter(q=>dist(q,p)<1).length>1?H.w/2:0;sg.e0=ex(sg.a);sg.e1=ex(sg.b)}}}
 /* chaînes de circulation : A1 puis A2 si elles se touchent */
 const chains=[];for(const k of Object.keys(G.hw)){const h=G.hw[k],a=h.pts.map(p=>[...p]);let ch=chains.find(c=>dist(c.pts[c.pts.length-1],a[0])<1);if(ch){a.shift();ch.pts.push(...a);ch.keys.push(k)}else chains.push({pts:a,keys:[k],y:h.y,w:h.w})}
 G.chains=chains.map(c=>{const lane=[1.8,5].flatMap(o=>[o,-o]);return{...c,m:meas(c.pts),lanes:lane.map(o=>({o,m:meas(offset(c.pts,o))}))}});

 /* ---------- métro ---------- */
 const M=L.metro;G.metro=null;if(M&&M.st?.length){const st=M.st.map(([id,n,x,z,svc])=>({id,n,x,z,svc:svc??n}));let path=M.path;
  if(!path){path=[[st[0].x,st[0].z]];for(let i=1;i<st.length;i++){const a=path[path.length-1],b=[st[i].x,st[i].z];if(Math.abs(a[0]-b[0])>.5&&Math.abs(a[1]-b[1])>.5)path.push([b[0],a[1]]);path.push(b)}}
  const m=meas(path);st.forEach(s=>{const q=near(path,s.x,s.z);s.s=q[0];s.px=q[1];s.pz=q[2]});
  G.metro={c:M.c??'#2d8c8c',y:M.y??G.ground+1.9,st,path,m}}

 /* ---------- collecteur ---------- */
 const C=L.coll;G.coll=null;if(C){const c={...C};c.y0=C.y??22;c.lu=C.w;c.lv=C.d;c.fr=(u,v)=>[C.x+u,C.z+v];c.us=12;c.vs=c.lv/2;c.ech=C.echelle??60;
  const ex=(L.exporters??[]).map(e=>({...e,id:exId(e.id??e.n),pull:e.mode==='pull'||exId(e.id??e.n)==='prom'}));ex.forEach(e=>{e.lanes=e.lanes??LANES_BY_ID[e.id]??['ev']});
  c.ex=ex;const push=ex.filter(e=>!e.pull);const n=push.length;push.forEach((e,i)=>{e.row=i;e.v=n>1?5+i*(c.lv-10)/(n-1):c.lv/2;e.dock=[c.lu+2.4,e.v];e.end=[c.lu-2.2,e.v]});
  c.pull=ex.find(e=>e.pull)??null;
  c.bus={ev:{u:21.5,y:c.y0+4.6,v0:c.vs},me:{u:24.5,y:c.y0+6,v0:c.vs-3.5},tr:{u:27.5,y:c.y0+7.4,v0:c.vs+3.5}};
  c.beltY=c.y0+1.15;c.belt0=19.5;c.yIn=c.y0+17;c.yEm=C.yEm??10;c.yTr=C.yTr??7.2;c.ySm=G.ground+2.4;
  /* robinet de Prometheus : le point le plus proche d'une autoroute, côté plateforme */
  let tap=C.tap;if(!tap){let best=null;const w=[C.x,C.z+c.lv*.75];for(const k in G.hw){const q=near(G.hw[k].pts,w[0],w[1]);if(!best||q[3]<best.q[3])best={q,k}}if(best){const h=G.hw[best.k],sg=h.segs.find(s=>s.hz?Math.abs(s.a[1]-best.q[2])<.01:Math.abs(s.a[0]-best.q[1])<.01)??h.segs[0];const rn=[-sg.dir[1],sg.dir[0]];const side=((C.x-best.q[1])*rn[0]+(C.z+c.lv/2-best.q[2])*rn[1])>0?1:-1;
     /* voie du camion qui roule vers le nord ou l'est selon le côté */
     tap=[best.q[1]+rn[0]*1.8*side,best.q[2]+rn[1]*1.8*side];c.tapHw=best.k;c.tapSide=side}}
  c.tap=tap;c.tapY=(G.hw[c.tapHw]?.y??14.4)+5.4;
  G.coll=c}

 /* ---------- routes des billes : bac -> trunk -> émissaire -> entonnoir ---------- */
 G.routes={};
 if(G.coll){const c=G.coll,em=(C.emissary??[]).map(p=>[...p]);const fin=[C.x-1.2,C.z+c.vs];if(!em.length||dist(em[em.length-1],fin)>1){if(em.length){const l=em[em.length-1];if(Math.abs(l[0]-fin[0])>.5&&Math.abs(l[1]-fin[1])>.5)em.push([l[0],fin[1]])}em.push(fin)}
  c.em=em;c.emM=meas(em);const trunks=(C.trunks??[]).map(t=>t.map(p=>[...p]));
  trunks.forEach(t=>{const q=near(em,t[t.length-1][0],t[t.length-1][1]);if(q[3]>.3)t.push([q[1],q[2]]);t.join_s=q[0]});
  c.trunks=trunks.map(t=>({pts:t,m:meas(t),js:near(em,t[t.length-1][0],t[t.length-1][1])[0]}));
  c.bins=[];const yB=G.ground+5.8;
  for(const b of G.bats){const bp=b.bin??[b.cx+(b.binDx??0),b.z-2.6];let best=null;const lk=b.link,tp=lk?lk[lk.length-1]:bp;
   for(const t of c.trunks){const q=near(t.pts,tp[0],tp[1]);if(!best||q[3]<best.q[3])best={t,q}}
   const eq=near(em,tp[0],tp[1]);if(!best||eq[3]<best.q[3]-(lk?0:4))best={t:null,q:eq};
   const jp=[best.q[1],best.q[2]],yJ=best.t?c.yTr:c.yEm,route=[[bp[0],bp[1],G.ground+3.4],[bp[0],bp[1],yB]];
   if(lk){for(const p of lk)route.push([p[0],p[1],yB])}else if(Math.abs(bp[0]-jp[0])>.4&&Math.abs(bp[1]-jp[1])>.4)route.push([jp[0],bp[1],yB]);route.push([jp[0],jp[1],yB],[jp[0],jp[1],yJ]);
   const branch=route.map(p=>[...p]);
   if(best.t){const t=best.t;for(let i=1;i<t.m.d.length;i++)if(t.m.d[i]>best.q[0]+.01)route.push([t.pts[i][0],t.pts[i][1],c.yTr]);
    for(const p of subline(c.emM,t.js))route.push([p[0],p[1],c.yEm])}
   else for(const p of subline(c.emM,best.q[0]))route.push([p[0],p[1],c.yEm]);
   const f=c.fr(c.us,c.vs),last=route[route.length-1];route.push([last[0],last[1],c.yIn],[f[0],f[1],c.yIn],[f[0],f[1],c.y0+11.5]);
   const rt=meas(route);c.bins.push({id:b.id,b,p:bp,branch,trunk:best.t,jp,route:rt});G.routes[b.id]=rt}
  /* routes de voies : entonnoir -> bus -> rangée -> tapis */
  const f0=c.fr(c.us,c.vs);c.lane={};
  const nozzle=(ln)=>{const o=ln==='ev'?0:ln==='me'?-3.5:3.5;return c.fr(c.us+3.4,c.vs+o)};
  const lanePts=(ln,v)=>{const b=c.bus[ln],nz=nozzle(ln),p=[[f0[0],f0[1],c.y0+11.5],[f0[0],f0[1],c.y0+7],[nz[0],nz[1],b.y]];const bu=c.fr(b.u,0)[0];p.push([bu,nz[1],b.y]);const bz=c.fr(0,v)[1];p.push([bu,bz,b.y]);return p};
  for(const e of c.ex){if(e.pull)continue;e.routes={};for(const ln of e.lanes){const b=c.bus[ln],bu=c.fr(b.u,0)[0],pts=lanePts(ln,e.v);pts.push([bu,c.fr(0,e.v)[1],c.beltY+.9]);const en=c.fr(...e.end);pts.push([en[0],en[1],c.beltY+.9]);e.routes[ln]=meas(pts)}
   /* tapis à part pour les traces vers OTLP : rangée décalée */
   if(e.id==='otlp'){const b=c.bus.tr,bu=c.fr(b.u,0)[0],v2=e.v+1.9,pts=lanePts('tr',v2);pts.push([bu,c.fr(0,v2)[1],c.beltY+.9]);const en=c.fr(c.lu-2.2,v2);pts.push([en[0],en[1],c.beltY+.9]);e.routes.tr=meas(pts);e.vTr=v2}}
  /* robinet : entonnoir -> sortie ouest -> cuve suspendue au-dessus de la voie */
  if(c.pull){const f=f0,tp=c.tap,e1=[C.x-1.2,f[1]],y6=c.y0+5.5,sp=[[f[0],f[1],c.y0+11.5],[f[0],f[1],y6],[e1[0],e1[1],y6]];
   if(Math.abs(e1[1]-tp[1])>.5)sp.push([e1[0]-3,e1[1],y6],[e1[0]-3,tp[1],y6]);sp.push([tp[0],tp[1],c.tapY+3.8]);c.spur=sp;c.lane.tap=meas(sp)}
  c.board={x:C.x+c.lu*.5,z:C.z+c.lv+1.4,y:c.y0+9.5,w:24,h:15};
  const th=G.hw[c.tapHw];if(th){const sg=th.segs.find(s=>s.hz?Math.abs(s.a[1]-c.tap[1])<th.w:Math.abs(s.a[0]-c.tap[0])<th.w)??th.segs[0];c.tapPerp=sg.hz?[0,1]:[1,0];c.tapW=th.w;c.tapHy=th.y}
 }
 return G}

/* sous-polyligne d'une mesure depuis l'abscisse s jusqu'à la fin */
export function subline(m,s){const out=[];let i=1;while(i<m.d.length-1&&m.d[i]<=s)i++;const A=m.p[i-1],B=m.p[i],t=(s-m.d[i-1])/((m.d[i]-m.d[i-1])||1);out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]);for(let k=i;k<m.p.length;k++)out.push([m.p[k][0],m.p[k][1]]);return out}
