/* Structures en briques (pièces P/Cy de city.js) : viaducs, rampes, péages, kiosques de métro,
   plateforme du collecteur, bacs. Appelé une seule fois depuis city() par un crochet :
     infraStruct({P,Cy,use},L)
   Tout vient de L. Aucune coordonnée en dur. */
import {geo,meas,at,flat} from './infra-geo.js';
const COL={elastic:'teal',webhook:'coral',kafka:'ink',splunk:'green',datadog:'violet',otlp:'cobalt',prom:'orange'};
export const GROUPS={};
export const tollPos=(r)=>[r.x0+r.n[0]*4,r.z0+r.n[1]*4];
export function infraStruct(h,L){const{P,Cy,use}=h,G=geo(L),gd=G.ground;
 /* groupes propres : l'intro peut les faire pousser séparément (voir NOTES.md) */
 const mkg=(n,top)=>{GROUPS[n]=h.grp?h.grp({infra:n,top}):1;return GROUPS[n]};for(const k in G.hw)mkg(k,16);if(G.coll)mkg('coll',G.coll.y0+6);
 use(null);
 /* ---------- autoroutes sur viaduc : tablier, garde-corps, piles ---------- */
  for(const k in G.hw){const H=G.hw[k],y=H.y,w=H.w;use(GROUPS[k]);
  for(const sg of H.segs){const e0=sg.e0,e1=sg.e1,len=sg.len+e0+e1,mid=sg.len/2+(e1-e0)/2,cx=sg.a[0]+(sg.b[0]-sg.a[0])/sg.len*mid,cz=sg.a[1]+(sg.b[1]-sg.a[1])/sg.len*mid;
   const hz=sg.hz,B=(a,b,c,d,e,f,col,gl)=>hz?P(cx+a,b,cz+c,d,e,f,col,gl):P(cx+c,b,cz+a,f,e,d,col,gl);
   const n=Math.ceil(len/12);for(let i=0;i<n;i++){const l=len/n,a=-len/2+l*(i+.5);
    B(a,y-.7,0,l-.06,1.4,w,i%2?'lgrey':'sand');
    for(const s of[-1,1]){B(a,y+.45,s*(w/2-.3),l-.06,.9,.6,'white');B(a,y+.95,s*(w/2-.3),l-.06,.12,.7,'ink')}}
   B(0,y+.35,0,len,.7,.5,'ink');B(0,y+.72,0,len,.1,.4,'saf');
   /* piles : deux colonnes et un chevêtre tous les 24 */
   const np=Math.max(1,Math.round(sg.len/24));for(let i=0;i<np;i++){const t=(i+.5)/np*sg.len,x=sg.a[0]+(sg.b[0]-sg.a[0])/sg.len*t,z=sg.a[1]+(sg.b[1]-sg.a[1])/sg.len*t,pb=(a,b,c,d,e,f,col)=>hz?P(x+a,b,z+c,d,e,f,col):P(x+c,b,z+a,f,e,d,col);
    pb(0,y-2.2,0,3.2,1.6,w-1.2,'steel');for(const s of[-1,1]){const cy=hz?Cy(x,(y-3+.4)/2,z+s*w*.27,1.15,y-3-.4,'lgrey'):Cy(x+s*w*.27,(y-3+.4)/2,z,1.15,y-3-.4,'lgrey');pb(0,.7,s*w*.27,3.6,.8,3.6,'steel');pb(0,y-3.15,s*w*.27,2.6,.4,2.6,'saf')}}
   /* lampadaires au terre-plein */
   const nl=Math.floor(sg.len/32);for(let i=1;i<=nl;i++){const t=i*sg.len/(nl+1),x=sg.a[0]+(sg.b[0]-sg.a[0])/sg.len*t,z=sg.a[1]+(sg.b[1]-sg.a[1])/sg.len*t;Cy(x,y+2.9,z,.16,4.4,'ink');P(x,y+5.3,z,.9,.5,.9,'saf',2.2);P(x,y+5.65,z,1.3,.18,1.3,'ink')}}}
 /* ---------- bretelles : tablier en escalier, piles tous les 4 pas ---------- */
 for(const r of G.ramps){use(GROUPS[r.hw]);const H=G.hw[r.hw],y=H.y,drop=y-gd,land=5,steps=Math.round(drop/.6),sl=r.len?Math.max(.6,(r.len-land)/steps):1.5; 
  const put=(t,off,yy,sx,sy,sz,col,gl)=>{const x=r.x0+r.n[0]*t+(r.hz?off:0),z=r.z0+r.n[1]*t+(r.hz?0:off);r.hz?P(x,yy,z,sz,sy,sx,col,gl):P(x,yy,z,sx,sy,sz,col,gl)};
  /* put(t,off,...) : t le long de la bretelle (sens n), off en travers ; sx le long, sz en travers */
  put(land/2,0,y-.6,land,1.2,r.w,'sand');for(const s of[-1,1])put(land/2,s*(r.w/2-.2),y+.35,land,.7,.4,'white');
  for(let k=0;k<steps;k++){const t=land+(k+.5)*sl,yy=y-.6-(k+1)*drop/steps;put(t,0,yy,sl+.02,1.2,r.w,k%2?'sand':'lgrey');for(const s of[-1,1])put(t,s*(r.w/2-.2),yy+.95,sl+.02,.7,.4,'white');
  }
  for(let k=3;k<steps;k+=4){const t=land+(k+.5)*sl,yy=y-.6-(k+1)*drop/steps;if(yy-.6<1)continue;for(const s of[-1,1]){const x=r.x0+r.n[0]*t+(r.hz?s*(r.w/2-1):0),z=r.z0+r.n[1]*t+(r.hz?0:s*(r.w/2-1));Cy(x,(yy-.6+.4)/2,z,.7,yy-1,'lgrey')}}}
 /* ---------- péages : portique et deux guérites ---------- */
 for(const r of G.tolls){use(GROUPS[r.hw]);const H=G.hw[r.hw],[x,z]=tollPos(r),y=H.y,across=(a,b,c,d,e,f,col,gl)=>r.hz?P(x+c,b,z+a,f,e,d,col,gl):P(x+a,b,z+c,d,e,f,col,gl);
  for(const s of[-1,1]){across(0,y+1.6,s*(r.w/2+1.1),1.8,3.2,1.8,'saf');across(0,y+3.3,s*(r.w/2+1.1),2.2,.3,2.2,'ink');across(.95,y+2,s*(r.w/2+1.1),.1,1.1,1.3,'cyan',1)}
  across(0,y+6,0,1,.6,r.w+4.4,'ink');for(const s of[-1,1])across(0,y+3.6,s*(r.w/2+1.1),.5,5.6,.5,'ink')}
 /* ---------- métro : kiosques aux dômes ---------- */
 if(G.metro){const pal=L.metro.pal??'teal';for(const s of G.metro.st){use(s.svc);const x=s.px,z=s.pz;P(x,gd+.25,z,6.4,.5,6.4,'lgrey');P(x,gd+.65,z,5.6,.3,5.6,'white');
  for(const a of[-1,1])for(const b of[-1,1])P(x+a*2.7,gd+2.3,z+b*2.7,.5,3.6,.5,'ink');
  P(x,gd+4.35,z,6.8,.5,6.8,pal);P(x,gd+4.0,z,7,.2,7,'saf');P(x,gd+1.8,z-2.75,5,2.4,.3,'ink');P(x,gd+2.6,z+2.75,2.6,1.4,.12,'dteal',.6);
  P(x+3.3,gd+3.3,z,.12,.9,2.4,'saf',1.2);P(x-3.3,gd+3.3,z,.12,.9,2.4,'saf',1.2);Cy(x,gd+5.6,z,.12,2,'ink');P(x,gd+6.7,z,1.4,.9,.2,'saf',1.4)}
  use(null)}
 /* ---------- collecteur ---------- */
 const c=G.coll;if(!c)return G;use(GROUPS.coll);const F=(u,v,y,a,b,d,col,gl)=>{const[x,z]=c.fr(u,v);P(x,y,z,a,b,d,col,gl)},FC=(u,v,y,r,hh,col)=>{const[x,z]=c.fr(u,v);Cy(x,y,z,r,hh,col)},y0=c.y0,lu=c.lu,lv=c.lv;
 F(lu/2,lv/2,y0-.6,lu,1.2,lv,'lgrey');F(lu/2,lv/2,y0+.02,lu-1.2,.1,lv-1.2,'steel');
 for(const[a,b,w2,d2]of[[lu/2,.3,lu,.6],[lu/2,lv-.3,lu,.6],[.3,lv/2,.6,lv],[lu-.3,lv/2,.6,lv]])F(a,b,y0+.4,w2,.8,d2,'saf');
 for(const u of[3,lu/2,lu-3])for(const v of[3,lv/2,lv-3]){FC(u,v,(.4+y0-1.2)/2,1.2,y0-1.6,'lgrey');FC(u,v,y0-1.5,1.6,.5,'saf')}
 for(const u of[lu*.3,lu*.7])for(const v of[lv+1.4]){FC(u,v,(.4+y0-1.2)/2,1.1,y0-1.6,'lgrey')}
 for(const v of[3,lv-3])F(lu/2,v,9,lu-6,.7,.7,'steel');for(const u of[3,lu-3])F(u,lv/2,9,.7,.7,lv-6,'steel');
 /* trieur : une boîte sous l'entonnoir, trois buses */
 F(c.us,c.vs,y0+2.3,6.4,4.6,7.6,'ink');F(c.us,c.vs,y0+4.7,6.8,.4,8,'saf');for(const a of[-1,1])for(const b of[-1,1])F(c.us+a*2.6,c.vs+b*3,y0+2.3,.7,4.4,.7,'steel');
 F(c.us,c.vs,y0+9.1,2.4,.8,2.4,'ink');
 /* trois voies : supports et étiquettes en tuiles colorées */
 const lc={ev:'orange',me:'cyan',tr:'violet'};
 for(const ln in c.bus){const b=c.bus[ln];for(let v=3;v<=lv-3;v+=8){FC(b.u,v,(y0+b.y)/2,.25,b.y-y0,'ink');F(b.u,v,b.y-.5,.9,.14,.9,lc[ln])}F(c.us+4.8,c.vs+(ln==='ev'?0:ln==='me'?-3.5:3.5),y0+4.6,.6,.8,.9,lc[ln],1)}
 /* tapis : un par exporter, caisse de lot au bout, portique de quai */
 for(const e of c.ex){if(e.pull)continue;const col=COL[e.id]??'saf',L0=lu-1.5-c.belt0,uC=(c.belt0+lu-1.5)/2;
  F(uC,e.v,y0+.55,L0,.3,2,'ink');for(const s of[-1,1])F(uC,e.v+s*1.1,y0+.95,L0,.5,.2,'steel');
  for(let u=c.belt0+1;u<lu-1.5;u+=3.4)F(u,e.v,y0+.3,.5,.6,2.4,'steel');
  F(lu+3,e.v,y0-.35,6.2,.7,4.4,'lgrey');F(lu+3,e.v,y0-.05,6.2,.1,4.4,col);
  for(const s of[-1,1])F(lu+1.2,e.v+s*2,y0+2.2,.5,4.4,.5,'ink');F(lu+1.2,e.v,y0+4.5,.7,.6,4.6,col);F(lu+4.8,e.v,y0+.4,1.2,.9,.4,'ink');
  for(const s of[-1,1])FC(lu+5.6,e.v+s*1.6,(.4+y0-.4)/2,.45,y0-.8,'lgrey');
  /* chutes : tuyau vertical sous chaque voie utilisée (dessinées en translucide par infra.js) */}
 /* tapis à part des traces */
 const ot=c.ex.find(e=>e.vTr);if(ot){F((c.belt0+lu-1.5)/2,ot.vTr,y0+.55,lu-1.5-c.belt0,.3,1.2,'violet')}
 /* robinet de Prometheus : portique au-dessus de la voie et jambes de la cuve */
 if(c.pull&&c.tapPerp){const[tx,tz]=c.tap,pp=c.tapPerp,hy=c.tapHy,hw2=c.tapW/2+.9,pos=(o)=>[tx+pp[0]*o,tz+pp[1]*o];
  for(const s of[-1,1]){const[px,pz]=pos(s*hw2);Cy(px,(.4+c.tapY+5)/2,pz,.7,c.tapY+4.6,'lgrey');P(px,c.tapY+5.3,pz,1.6,.6,1.6,'orange')}
  const[ax,az]=pos(0),span=hw2*2+1.6;pp[0]?P(ax,c.tapY+5.3,az,span,.6,1.2,'orange'):P(ax,c.tapY+5.3,az,1.2,.6,span,'orange');
  P(tx,c.tapY-.5,tz,1.4,.9,1.4,'saf');Cy(tx,c.tapY-1.2,tz,.35,.8,'ink');P(tx+.9,c.tapY+1.8,tz,.14,.14,1.2,'red');Cy(tx+.9,c.tapY+1.8,tz,.5,.12,'red',1.5708)}
 /* cadre du tableau Couverture (le plan est dessiné par infra.js) */
 {const b=c.board;P(b.x,b.y,b.z,b.w+1.4,b.h+1.4,1.2,'ink');P(b.x,b.y+b.h/2+.5,b.z,b.w+1.8,.5,1.5,'saf');for(const s of[-1,1])P(b.x+s*(b.w/2-3),(b.y-b.h/2+.4)/2+.2,b.z+.1,1,b.y-b.h/2-.4,.9,'steel')}
 /* ---------- bacs derrière chaque bâtiment : appartiennent au groupe du bâtiment ---------- */
 use(GROUPS.coll);for(const b of c.bins){use(b.id);const[x,z]=b.p,k=b.b.c??'saf';P(x,gd+1.15,z,3.4,2.3,2.8,k);P(x,gd+2.4,z,3.7,.35,3.1,'ink');P(x,gd+2.75,z,3,.25,2.4,'white');P(x,gd+1.15,z+1.43,2.6,1.2,.1,'ink');Cy(x,gd+3.1,z,.62,.7,'lgrey');Cy(x,gd+3.5,z,.72,.14,'saf');for(const s of[-1,1])P(x+s*1.5,gd+.2,z,.5,.4,2.4,'steel')}
 use(GROUPS.coll);
 /* pylônes des tuyaux : trunks et émissaire */
 const pyl=(pts,ytop,every)=>{const m=meas(pts.map(p=>[p[0],p[1],0])),o=[0,0,0];for(let s=0;s<=m.L;s+=every){at(m,s,o);Cy(o[0],(.4+ytop-.9)/2,o[2],.34,ytop-1.3,'ink');P(o[0],ytop-.85,o[2],1,.3,1,'saf')}};
 for(const t of c.trunks)pyl(t.pts,c.yTr,18);pyl(c.em,c.yEm,22);
 return G}
