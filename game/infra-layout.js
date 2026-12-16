/* Adaptateur : construit l'objet L de infra.js à partir de layout.js (monde).
   Rien n'est écrit en dur côté infra : portes, dômes, ports, quais, îles d'exporters et rues viennent de layout.js.
   Les branches entre un bac et le tronc le plus proche sont calculées sur une grille (Dijkstra) qui évite
   les bâtiments, le rempart et l'eau, et préfère les rues du graphe. */
import * as LY from './layout.js';

const COL={porte:'saf',noeuds:'sky',cles:'cobalt',pki:'vert',waf:'cyan',prison:'steel',llm:'violet',mcp:'cyan',biscuit:'bisc',events:'teal',apim:'coral',flow:'saf',wasm:'violet',git:'orange',obs:'navy',ctl:'saf',
 Commandes:'coral',Paiement:'cobalt',Stock:'orange',Catalogue:'menthe',Comptes:'violet'};
const NAME={porte:'Otoroshi',noeuds:'Noeuds',cles:'Clés',pki:'PKI',waf:'WAF',prison:'Prison',llm:'LLM',mcp:'MCP',biscuit:'Biscuit',events:'Event Brokers',apim:'API Management',flow:'Workflows',wasm:'Plugins',git:'Git',obs:'Observabilité',ctl:'otoroshictl'};
const HW_Y=14.4,HW_W=14,GROUND=2.4,WATER=1.05;
const CELL=1,X0=-140,X1=140,Z0=-112,Z1=132,NX=(X1-X0)/CELL,NZ=(Z1-Z0)/CELL;

/* grille d'occupation : 0 libre, 1 interdit ; coût selon rue / terre / eau */
function grille(boxes,margin){
  const ok=new Uint8Array(NX*NZ),cost=new Uint8Array(NX*NZ);
  const id=(x,z)=>(x-X0)*0+Math.floor((x-X0)/CELL)+NX*Math.floor((z-Z0)/CELL);
  const inR=(r,x,z,m=0)=>x>=r[0]-m&&x<=r[1]+m&&z>=r[2]-m&&z<=r[3]+m;
  const land=[...LY.LAND];
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=X0+i*CELL,z=Z0+j*CELL;let c=0;
    if(land.some(r=>inR(r,x,z)))c=4;
    ok[i+NX*j]=1;cost[i+NX*j]=c}
  /* rues et ponts : coût faible, passables même hors terre */
  const segs=[...LY.STREETS.map(s=>[s[0],s[1],s[2],s[3],s[4]]),...LY.BRIDGES.map(b=>[b.a[0],b.a[1],b.b[0],b.b[1],b.w])];
  for(const[ax,az,bx,bz,w]of segs){const h=Math.max(1.5,(w||6)/2-.5),x0=Math.min(ax,bx)-h,x1=Math.max(ax,bx)+h,z0=Math.min(az,bz)-h,z1=Math.max(az,bz)+h;
    for(let z=Math.floor(z0);z<=z1;z++)for(let x=Math.floor(x0);x<=x1;x++){const i=x-X0,j=z-Z0;if(i<0||j<0||i>=NX||j>=NZ)continue;cost[i+NX*j]=1}}
  /* cases hors terre sans rue : interdites */
  for(let k=0;k<ok.length;k++)if(cost[k]===0)ok[k]=0;
  /* rempart : plein sauf aux ouvertures */
  {const m=LY.MUR;for(let j=0;j<NZ;j++){const z=Z0+j;if(z<m.z-2.2||z>m.z+2.2)continue;for(let i=0;i<NX;i++){const x=X0+i;if(x<-125||x>125)continue;const open=m.ouvertures.some((o,q)=>Math.abs(x-o)<m.demi[q]-2);if(!open)ok[i+NX*j]=0}}}
  /* bâtiments, dômes, tours */
  for(const b of boxes)for(let z=Math.ceil(b.z-margin);z<=b.z+b.d+margin;z++)for(let x=Math.ceil(b.x-margin);x<=b.x+b.w+margin;x++){const i=x-X0,j=z-Z0;if(i>=0&&j>=0&&i<NX&&j<NZ)ok[i+NX*j]=0}
  for(const[x,z]of LY.TOW)for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const i=Math.round(x+a)-X0,j=Math.round(z+b)-Z0;if(i>=0&&j>=0&&i<NX&&j<NZ)ok[i+NX*j]=0}
  return{ok,cost,id,cell:(x,z)=>[Math.round((x-X0)/CELL),Math.round((z-Z0)/CELL)]};
}

/* Dijkstra multi-cibles : de (sx,sz) vers l'une des cases de `cibles` (Set d'indices) */
function route(G,sx,sz,cibles){
  const[si,sj]=G.cell(sx,sz),n=NX*NZ,dist=new Float32Array(n).fill(1e9),prev=new Int32Array(n).fill(-1);
  const heap=[];const push=(d,k)=>{heap.push([d,k]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let a=2*i+1,b=a+1,m=i;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return t};
  const s=si+NX*sj;dist[s]=0;push(0,s);let end=-1;
  while(heap.length){const[d,k]=pop();if(d>dist[k])continue;if(cibles.has(k)){end=k;break}
    const i=k%NX,j=(k/NX)|0;
    for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=NX||b>=NZ)continue;const q=a+NX*b;if(!G.ok[q]&&!cibles.has(q))continue;
      const turn=prev[k]>=0&&((k-prev[k])!==(q-k))?1.5:0;const nd=d+(G.cost[q]===1?1:G.cost[q]||4)+turn;if(nd<dist[q]){dist[q]=nd;prev[q]=k;push(nd,q)}}}
  if(end<0)return null;const out=[];for(let k=end;k>=0;k=prev[k])out.push([X0+(k%NX),Z0+((k/NX)|0)]);out.reverse();
  /* simplification : on garde les coudes */
  const r=[out[0]];for(let i=1;i<out.length-1;i++){const a=out[i-1],b=out[i],c=out[i+1];if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])!==0)r.push(b)}r.push(out[out.length-1]);return r}

const rast=(pts,G)=>{const S=new Set();for(let i=1;i<pts.length;i++){const[a,b]=[pts[i-1],pts[i]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.5);for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,[i2,j2]=G.cell(x,z);if(i2>=0&&j2>=0&&i2<NX&&j2<NZ)S.add(i2+NX*j2)}}return S};

export function buildL(opt={}){
  const bats=[];
  for(const k in LY.BAT){const b=LY.BAT[k];bats.push({id:k,n:NAME[k]??k,x:b.x,z:b.z,w:b.w,d:b.d,top:20,c:COL[k]??'saf',kind:'bat'})}
  for(const s of LY.SVCS)bats.push({id:s.id.toLowerCase(),n:s.id,x:s.x,z:s.z,w:s.w,d:s.d,top:14,c:COL[s.id]??'saf',kind:'svc'});
  /* rues du graphe, vers un site dégagé */
  const emissary=[[-118,106],[124,106],[124,83],[145,83]];
  const trunks=[[[0,-43],[0,106]],[[-75,-70],[-75,82],[-86,82],[-86,106]],[[97,-70],[97,82],[86,82],[86,106]]];
  const G=grille(bats,1.6);
  const cib=new Set();for(const t of[...trunks,emissary])for(const k of rast(t,G))cib.add(k);
  /* les cases des troncs doivent rester passables */
  for(const k of cib)G.ok[k]=1;
  for(const b of bats){
    let found=null;
    for(const lax of[0,1]){if(found)break;for(const dx of[0,3,-3,6,-6,9,-9,-12,12]){const p=[Math.round(b.x+b.w/2+dx),Math.round(b.z-2.6)],[i,j]=G.cell(p[0],p[1]);if(i<0||j<0||i>=NX||j>=NZ||!G.ok[i+NX*j]||(!lax&&G.cost[i+NX*j]===1)||cib.has(i+NX*j)||dx!==0&&(p[0]<b.x+1||p[0]>b.x+b.w-1))continue;
      const r=route(G,p[0],p[1],cib);if(r){found={p,r,dx};break}}}
    if(found){b.bin=found.p;b.link=found.r.slice(1);if(!b.link.length)b.link=[found.r[0]]}
  }
  /* métro : une station par dôme le long de l'avenue est (x=97), plus la station Tunnel au port est */
  const dome=id=>LY.SVCS.find(s=>s.id===id),dc=id=>{const s=dome(id);return[s.x+s.w/2,s.z+s.d/2]};
  const cx=Math.round(dc('Commandes')[0]),mpath=[[cx,-76],[cx,-70],[97,-70],[97,82],[88,82],[88,109],[118,109]];
  const metro={c:'#2d8c8c',y:GROUND+3.6,pal:'teal',path:mpath,
    st:[['commandes','Commandes',cx,-76,'Commandes'],['paiement','Paiement',97,-67,'Paiement'],['stock','Stock',97,-58,'Stock'],['catalogue','Catalogue',97,-9,'Catalogue'],['comptes','Comptes',97,16,'Comptes'],['tunnel','Tunnel',118,109]]};
  /* exporters : les îles de layout.js ; Prometheus est le robinet (pull) */
  const idOf=n=>n;
  const exporters=LY.ILES.exp.map(([n,x,z])=>({id:idOf(n),n,x,z,mode:/prometheus/i.test(n)?'pull':'push'}));
  const coll={x:150,z:62,w:44,d:36,y:22,emissary,trunks,echelle:60};
  const hw={A1:{y:HW_Y,w:HW_W,pts:[[-160,140],[134,140]],sorties:[['po',-146,25],['em',-86,25],['ep',36,25],['ea',86,25],['pe',118,25]],peages:['em','ep','ea']},
            A2:{y:HW_Y,w:HW_W,pts:[[134,140],[134,-100]],sorties:[['s1',-4,30],['s2',-48,30],['s3',-84,30]],peages:[]}};
  return{ground:GROUND,water:WATER,hw,metro,bats,coll,exporters,cityC:[0,10]};
}
export default buildL;
