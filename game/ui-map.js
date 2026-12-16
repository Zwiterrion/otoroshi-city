/* Mini-carte : dessin statique depuis l'objet layout, puis points vivants et trapèze de caméra.
   Forme attendue du layout (voir urbanisme.md, tout est optionnel sauf world) :
   world{OX,OZ,GX,GZ}, quartiers{id:{nom,c,cam:[x,z,d]}}, blocs{id:[x0,x1,z0,z1]}, quai[x0,x1,z0,z1],
   ports{id:[...]}, causeway[...], bat[{id,q,x,z,w,d}], svc[{x,z,w,d}], iles{llm|db|be|exp:[[nom,x,z]]},
   nd{id:[x,z]}+ed[[a,b,k]]  ou  rues[[x1,z1,x2,z2,k]], hw{A1:{pts,w}}, metro{L1:{c,st,path}},
   stations[[id,nom,x,z]], collecteur{x,z,w,d,entonnoir[x,z,r],emissaire[[x,z]..]}, tuyaux[[[x,z]..]] */
const W=320,H=184,PAD=5,KIND={llm:'#7b61ff',db:'#2d8c8c',be:'#ff8a70',exp:'#e8743b'};
export const SIZE=[W,H];
export const fit=L=>{const w=L.world,s=Math.min((W-2*PAD)/w.GX,(H-2*PAD)/w.GZ);return{s,ox:(W-w.GX*s)/2-w.OX*s,oz:(H-w.GZ*s)/2-w.OZ*s}};
export const toMap=(f,x,z)=>[x*f.s+f.ox,z*f.s+f.oz];
export const toWorld=(f,px,py)=>[(px-f.ox)/f.s,(py-f.oz)/f.s];
const rectOf=r=>Array.isArray(r)?r:null;
function roads(L){
 if(L.rues)return L.rues;const o=[];if(L.nd&&L.ed)for(const[a,b,k]of L.ed){const p=L.nd[a],q=L.nd[b];if(p&&q)o.push([p[0],p[1],q[0],q[1],k||'r'])}return o}
export function drawStatic(c,L,layers,f){
 c.clearRect(0,0,W,H);c.fillStyle='#2a9db0';c.fillRect(0,0,W,H);
 const R=(r,col)=>{r=rectOf(r);if(!r)return;const[x0,z0]=toMap(f,r[0],r[2]),[x1,z1]=toMap(f,r[1],r[3]);c.fillStyle=col;c.fillRect(x0,z0,x1-x0,z1-z0)};
 for(const k in L.blocs??{})R(L.blocs[k],'#f6e7c6');R(L.quai,'#dcc79c');for(const k in L.ports??{})R(L.ports[k],'#dcc79c');R(L.causeway,'#dcc79c');
 if(L.collecteur&&layers.tuyaux!==false){const q=L.collecteur;c.fillStyle='#e5ddc8';const[a,b]=toMap(f,q.x,q.z);c.fillRect(a,b,q.w*f.s,q.d*f.s)}
 if(layers.rues!==false){c.lineCap='round';for(const[x1,z1,x2,z2,k]of roads(L)){const[a,b]=toMap(f,x1,z1),[d,e]=toMap(f,x2,z2);c.strokeStyle=k==='p'?'#fffaf0':k==='a'?'#d3c29f':'#c9bda0';c.lineWidth=k==='a'?2.4:k==='p'?1.6:1.1;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}}
 const pl=(P,col,w,dash)=>{if(!P?.length)return;c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash??[]);c.lineJoin='round';c.beginPath();P.forEach(([x,z],i)=>{const[a,b]=toMap(f,x,z);i?c.lineTo(a,b):c.moveTo(a,b)});c.stroke();c.setLineDash([])};
 if(layers.tuyaux!==false){const q=L.collecteur;if(q?.emissaire)pl(q.emissaire,'#35cfe8',2);if(q?.entonnoir){const[a,b]=toMap(f,q.entonnoir[0],q.entonnoir[1]);c.fillStyle='#35cfe8';c.beginPath();c.arc(a,b,Math.max(2,(q.entonnoir[2]??4)*f.s*.5),0,7);c.fill()}for(const P of L.tuyaux??[])pl(P,'#35cfe8',1.6)}
 /* bâtiments, colorés par quartier */
 for(const b of L.bat??[]){const[a,e]=toMap(f,b.x,b.z);c.fillStyle=L.quartiers?.[b.q]?.c??'#9b9a94';c.fillRect(a,e,Math.max(2,b.w*f.s),Math.max(2,b.d*f.s));c.strokeStyle='#2e3031';c.lineWidth=.8;c.strokeRect(a+.4,e+.4,Math.max(2,b.w*f.s)-.8,Math.max(2,b.d*f.s)-.8)}
 for(const b of L.svc??[]){const[a,e]=toMap(f,b.x,b.z);c.fillStyle='#ff8a70';c.fillRect(a,e,Math.max(2,b.w*f.s),Math.max(2,b.d*f.s))}
 for(const k in L.iles??{})for(const[,x,z]of L.iles[k]){const[a,b]=toMap(f,x,z);c.fillStyle=KIND[k]??'#9b9a94';c.strokeStyle='#2e3031';c.lineWidth=1;c.beginPath();c.arc(a,b,3.2,0,7);c.fill();c.stroke()}
 if(layers.autoroutes!==false)for(const k in L.hw??{}){const h=L.hw[k];pl(h.pts,'#2e3031',Math.max(2.6,(h.w??14)*f.s*.5));pl(h.pts,'#f8af02',1.2,[4,3])}
 if(layers.metro!==false){for(const k in L.metro??{}){const m=L.metro[k];pl(m.path,m.c??'#2d8c8c',2.2)}for(const[,,x,z]of L.stations??[]){const[a,b]=toMap(f,x,z);c.fillStyle='#fffaf0';c.strokeStyle='#2e3031';c.lineWidth=1.2;c.beginPath();c.arc(a,b,2.2,0,7);c.fill();c.stroke()}}
 /* numéros de quartier, pour les touches 1 à 6 */
 c.font='700 10px Zen,sans-serif';c.textAlign='center';c.textBaseline='middle';let i=0;for(const q in L.quartiers??{}){i++;const[x,z]=L.quartiers[q].cam,[a,b]=toMap(f,x,z);c.fillStyle='#2e3031';c.beginPath();c.arc(a,b,6,0,7);c.fill();c.fillStyle='#fffaf0';c.fillText(String(i),a,b+.5)}
}
/* empreinte au sol de la caméra : 4 points monde [BG,BD,HD,HG]. v={x,z,az,el,d,tan}, a = largeur visible / hauteur de l'écran, b = hauteur visible / hauteur de l'écran */
export function footprint(v,a,b){
 const ce=Math.cos(v.el),cx=v.x+Math.sin(v.az)*ce*v.d,cy=Math.sin(v.el)*v.d,cz=v.z+Math.cos(v.az)*ce*v.d;
 let fx=v.x-cx,fy=-cy,fz=v.z-cz;const n=Math.hypot(fx,fy,fz);fx/=n;fy/=n;fz/=n;
 let rx=-fz,rz=fx;const rn=Math.hypot(rx,rz);rx/=rn;rz/=rn;
 const ux=-fy*rz,uy=rz*fx-rx*fz,uz=fy*rx;
 return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy])=>{const hx=sx*v.tan*a,hy=sy*v.tan*b;let dx=fx+rx*hx+ux*hy,dy=fy+uy*hy,dz=fz+rz*hx+uz*hy,t=dy<-1e-4?Math.min(1800,(2.4-cy)/dy):1800;return[cx+dx*t,cz+dz*t]})}
export function drawLive(c,base,L,f,live,v,a,b){
 c.drawImage(base,0,0,W,H);
 const dot=(P,col,r,sq)=>{c.fillStyle=col;for(const[x,z]of P??[]){const[a,b]=toMap(f,x,z);if(sq)c.fillRect(a-r,b-r,r*2,r*2);else{c.beginPath();c.arc(a,b,r,0,7);c.fill()}}};
 c.lineWidth=.8;c.strokeStyle='#fffaf0';dot(live.cit,'#2e3031',1.5);dot(live.veh,'#f8af02',2.2,1);
 if(live.rame?.length){c.fillStyle='#35cfe8';for(const[x,z]of live.rame){const[a,b]=toMap(f,x,z);c.fillRect(a-3.5,b-1.4,7,2.8)}}
 c.strokeStyle='#2e3031';c.fillStyle='#e2371c';for(const[x,z]of live.bad??[]){const[a,b]=toMap(f,x,z);c.beginPath();c.arc(a,b,2.6,0,7);c.fill();c.stroke()}
 if(v){const P=footprint(v,a,b).map(([x,z])=>toMap(f,x,z));c.beginPath();P.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle='rgba(248,175,2,.22)';c.fill();c.lineWidth=2;c.strokeStyle='#2e3031';c.setLineDash([]);c.stroke();c.lineWidth=1;c.strokeStyle='#f8af02';c.stroke()}
}
