/* Source unique du plan de la ville (urbanisme.md + urbanisme-reponse.md).
   Aucune dépendance : importable par city.js, app.js et par les scripts de vérification Node.
   x et z des bâtiments sont les coins minimaux du plan final ; mv est la translation appliquée au code d'origine de city.js. */
export const WORLD={GX:480,GY:56,GZ:292,OX:-240,OZ:-116,aoDiv:2};
export const QUARTIERS={Q1:{nom:'Entrées et ports',c:'#f8af02',cam:[0,100,260]},Q2:{nom:'Sécurité',c:'#35cfe8',cam:[0,5,230]},Q3:{nom:'IA',c:'#7b61ff',cam:[-140,0,330]},Q4:{nom:'Données et analytics',c:'#2d8c8c',cam:[120,80,300]},Q5:{nom:'Développeurs',c:'#e8743b',cam:[-50,-70,300]},Q6:{nom:'Services protégés',c:'#ff8a70',cam:[110,-30,300]}};
/* blocs : [x0,x1,z0,z1] avec x1 et z1 exclus (cellules de terre) */
export const BLOCS={NW:[-122,-64,-100,-40],NC:[-50,50,-100,-40],NE:[64,122,-100,-40],MW:[-122,-64,-26,36],MC:[-50,50,-26,36],ME:[64,122,-26,36],SW:[-122,-64,50,100],SC:[-50,50,50,100],SE:[64,122,50,100]};
export const CANAUX={x:[[-64,-50],[50,64]],z:[[-40,-26],[36,50]]};
export const QUAI=[-122,122,100,112],PORTS={O:[-160,-122,100,124],E:[122,150,100,124]},CAUSEWAY=[122,150,74,86];
export const MUR={z:99,ouvertures:[-86,0,86],demi:[10,14,10]},LB=[0,124,9],JETEE=[0,112,0,172],P0=[0,160];
export const ADMIN=['ctl','git','apim','flow','pki','obs'];
/* bâtiments d'extension : door = décalage de la porte dans la façade sud (comme build()) ; tall = 20 d'écart exigé */
export const BAT={
 porte:{q:'Q1',x:-14,z:88,w:28,d:8,mv:[0,48]},
 noeuds:{q:'Q1',x:-100,z:62,w:18,d:14,mv:null,door:7},
 cles:{q:'Q2',x:-40,z:18,w:13,d:12,mv:[0,44],door:5},
 pki:{q:'Q2',x:28,z:-58,w:16,d:13,mv:[86,-31],door:6,tall:1},
 waf:{q:'Q2',x:20,z:-22,w:20,d:15,mv:[-12,8],door:8,tall:1},
 biscuit:{q:'Q2',x:22,z:14,w:17,d:11,mv:[2,-17],door:7},
 prison:{q:'Q2',x:30,z:58,w:14,d:13,mv:[-15,60],door:5},
 llm:{q:'Q3',x:-112,z:-20,w:19,d:15,mv:[-53,-16],door:4,tall:1},
 mcp:{q:'Q3',x:-108,z:16,w:22,d:15,mv:[-97,40],door:3,tall:1},
 obs:{q:'Q4',x:-7,z:-62,w:14,d:12,mv:[-34,-61],door:5},
 events:{q:'Q4',x:72,z:56,w:10,d:10,mv:[84,107],door:3,tall:1},
 apim:{q:'Q5',x:-44,z:-94,w:28,d:14,mv:[14,-42],door:12},
 flow:{q:'Q5',x:22,z:-92,w:14,d:12,mv:[22,-42],door:5},
 wasm:{q:'Q5',x:-42,z:-22,w:12,d:11,mv:[-3,-22],door:4},
 git:{q:'Q5',x:-84,z:-92,w:15,d:13,mv:[-112,-38],door:6},
 ctl:{q:'Q5',x:-118,z:-96,w:14,d:14,mv:[-61,-130],door:5.5,tall:1}};
/* services protégés sous dômes (door = (w>>1)-1 comme svc()) */
export const SVCS=[{id:'Commandes',x:78,z:-90,w:9,d:9,mv:[116,-121]},{id:'Paiement',x:104,z:-76,w:8,d:8,mv:[131,-108]},{id:'Stock',x:79,z:-63,w:10,d:9,mv:[32,-8]},{id:'Catalogue',x:80,z:-13,w:8,d:9,mv:[38,-44]},{id:'Comptes',x:105,z:12,w:7,d:8,mv:[53,-20]}];
SVCS.forEach(s=>s.door=(s.w>>1)-1);
export const MV={};for(const k in BAT)if(BAT[k].mv)MV[k]=BAT[k].mv;for(const s of SVCS)MV[s.id]=s.mv;
/* gates du rempart d'origine (x=-35 et 35, z=52) et mur d'origine : décalages vers le nouveau mur */
export const GATE_MV={w:[-51,47],e:[51,47]};
/* îles : [nom, x, z, couleur a, couleur b, hauteur, variante] */
export const ILES={
 llm:[['OpenAI',-156,-88,'white','mint',13,0],['Anthropic',-198,-70,'sand','terra',11,1],['Mistral AI',-156,-52,'orange','ink',12,2],['Gemini',-198,-34,'sky','blue',14,0],['Hugging Face',-156,-16,'coral','wood',9,1],['Scaleway',-198,2,'lilac','white',12,2],['OVHcloud',-156,20,'blue','sky',10,0],['Ollama, en local',-198,38,'lgrey','ink',8,1]],
 db:[['Redis',-146,72,'white'],['PostgreSQL',-186,88,'sky'],['Cassandra',-222,66,'lilac'],['S3',-176,124,'sand']],
 be:[['Commandes 1',172,-86,'teal','white',10,1],['Commandes 2',208,-66,'teal','white',10,1],['Paiement 1',172,-46,'rose','white',9,2],['Paiement 2',208,-26,'rose','white',9,2],['Catalogue',172,-6,'ochre','cream',8,0]],
 exp:[['Elasticsearch',222,66,'teal','white',9,0],['Webhook',222,98,'rose','white',9,1],['Kafka',222,130,'lgrey','ink',11,1],['OpenTelemetry',186,134,'blue','white',10,2],['Prometheus',156,132,'ochre','white',10,1],['Datadog',222,162,'lilac','white',9,2]]};
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export const FAM=[['llm','Fournisseurs d’IA',30],['db','Bases de données',27],['exp','Exporteurs',25],['be','Backends externes',28]].map(([k,n,y])=>({k,n,p:[mean(ILES[k].map(a=>a[1])),y,mean(ILES[k].map(a=>a[2]))]}));
/* ---------- graphe de rues ---------- */
const nodes={},byXY={};let nn=0;
const NAMES={'0,160':'p0','0,124':'lb','0,106':'p1','-86,106':'lw','86,106':'le','0,97':'g','-86,97':'gw','86,97':'ge','0,86':'f0'};
const nid=(x,z,name)=>{const k=x+','+z;if(byXY[k])return byXY[k];const id=NAMES[k]??name??'n'+nn++;nodes[id]=[x,z];byXY[k]=id;return id};
const edges=[];const eKey=new Set();
const CAN=CANAUX;
const bridgeOf=(a,b)=>{if(a[1]===b[1]&&a[0]!==b[0]&&a[1]<100){const lo=Math.min(a[0],b[0]),hi=Math.max(a[0],b[0]);for(const[c0,c1]of CAN.x)if(lo<=c0&&hi>=c1)return[1,c0,c1]}else if(a[0]===b[0]&&a[1]!==b[1]){const lo=Math.min(a[1],b[1]),hi=Math.max(a[1],b[1]);for(const[c0,c1]of CAN.z)if(lo<=c0&&hi>=c1)return[0,c0,c1]}return 0};
const link=(a,b,w=8)=>{if(a===b)return;const k=a<b?a+'|'+b:b+'|'+a;if(eKey.has(k))return;eKey.add(k);const h=bridgeOf(nodes[a],nodes[b]);edges.push([a,b,h,w])};
/* lignes : chaque ligne est une suite de coordonnées le long d'un axe fixe */
const LINES={};const line=(id,ax,f,cs)=>{LINES[id]={ax,f,cs:new Set(cs)}};
const put=(id,c)=>{LINES[id].cs.add(c)};
const at=(l,c)=>l.ax==='x'?[c,l.f]:[l.f,c];
line('HQ','x',106,[-118,-86,0,86,118]);line('HS','x',82,[-118,-86,-75,-66,-48,0,48,66,86,97,118]);line('HM','x',2,[-118,-75,-66,-48,0,48,66,97,118]);line('HN','x',-70,[-118,-75,-66,-48,-12,0,12,48,66,97]);
line('HMsW','x',34,[-75]);line('HMsC','x',34,[0]);line('HNs','x',-43,[-12,0,12]);
line('VC','z',0,[97,86,82,52,34,2,-24,-43]);line('VCn','z',0,[-70,-96]);line('VW','z',-75,[82,52,34,2,-24,-43,-70]);line('VE','z',97,[82,52,34,2,-24,-43,-70]);
line('BYW','z',-12,[-70,-43]);line('BYE','z',12,[-70,-43]);
/* fiches des portes : ligne d'accrochage ; la porte est au pied de la façade sud */
const ATT={cles:'HMsC',mcp:'HMsW',biscuit:'HMsC',llm:'HM',wasm:'HM',waf:'HM',Catalogue:'HM',obs:'HNs',pki:'HNs',ctl:'HN',git:'HN',apim:'HN',flow:'HN',Commandes:'HN',prison:'HS',events:'HS',Comptes:'VE',Stock:'VE',Paiement:'VE'};
const blockOf=(x,z)=>Object.values(BLOCS).find(b=>x>=b[0]&&x<b[1]&&z>=b[2]&&z<b[3]);
const doorOf=k=>{const b=BAT[k]??SVCS.find(s=>s.id===k);return[b.x+b.door+1.5,b.z+b.d+2]};
export const DOORS={};
const door={};
for(const k in ATT){const b=BAT[k]??SVCS.find(s=>s.id===k),dx=b.x+b.door+1.5,B=blockOf(b.x+1,b.z+1);let nz=Math.min(b.z+b.d+5,B[3]-2);const l=LINES[ATT[k]];
 const near=(v)=>[...l.cs].find(u=>Math.abs(u-v)<1.2)??v;
 if(l.ax==='x'){if(Math.abs(nz-l.f)<=2.5)nz=l.f;const X=near(dx);l.cs.add(X);door[k]=[X,nz]}else{const Z=near(nz);l.cs.add(Z);door[k]=[dx,Z]}}
/* nœuds de ligne, puis chaînes */
const chain=(l,id0)=>{const cs=[...l.cs].sort((a,b)=>a-b);let prev=null;for(const c of cs){const[x,z]=at(l,c);const id=nid(x,z);if(prev)link(prev,id,id0==='HQ'?0:id0==='VC'||id0==='VCn'?16:8);prev=id}};
for(const k in door){const[x,z]=door[k],l=LINES[ATT[k]];const ln=l.ax==='x'?[x,l.f]:[l.f,z];door[k]={n:[x,z],line:ln}}
/* noms : les nœuds de porte portent le nom du bâtiment (ou de la ligne quand la porte est sur la ligne) */
for(const k in door){const{n}=door[k];const key=n[0]+','+n[1];if(!NAMES[key])NAMES[key]=k}
for(const id in LINES)chain(LINES[id],id);
for(const k in door){const{n,line:ln}=door[k];const a=nid(n[0],n[1],k),b=nid(ln[0],ln[1]);link(a,b,4);door[k]=a}
/* jetée, quai, portes du mur, contournement */
nid(0,124);nid(0,160);nid(-86,97);nid(86,97);
link('lb','p0',0);link('lb','p1',0);link('p1','g',14);link('lw','gw',10);link('le','ge',10);link('gw',byXY['-86,82']);link('ge',byXY['86,82']);
export const DN={};for(const k in door)DN[k]=door[k];
/* arêtes trop longues : un pas de 40 maximum, sauf ponts */
const ED=[];
for(const e of edges){const[a,b,h]=e,A=nodes[a],B=nodes[b],L=Math.hypot(A[0]-B[0],A[1]-B[1]);if(L<=40||h){ED.push(e.slice(0,3));continue}const n=Math.ceil(L/40);let p=a;for(let i=1;i<n;i++){const id=nid(A[0]+(B[0]-A[0])*i/n,A[1]+(B[1]-A[1])*i/n);ED.push([p,id]);p=id}ED.push([p,b])}
export const ND=nodes,EDGES=ED;
export const STREETS=edges.filter(e=>!e[2]&&e[3]).map(([a,b,,w])=>[nodes[a][0],nodes[a][1],nodes[b][0],nodes[b][1],w]);
export const BRIDGES=edges.filter(e=>e[2]).map(([a,b,h,w])=>({h,a:nodes[a],b:nodes[b],w}));
/* nœuds hors ville (jetée, quai) : pas de patrouille */
export const OUT=['p0','p1','lb','lw','le'];
export const HUBS=[[0,82],[0,2],[0,-70],[-75,2],[97,2],[-75,82],[97,82],[0,34]].map(([x,z])=>byXY[x+','+z]);
export const START=['g','gw','ge'];
/* ---------- ancres ---------- */
const c=(k)=>{const b=BAT[k];return[b.x+b.w/2,b.z+b.d/2]};
export const ROOF0={porte:[0,23,44,'porte'],biscuit:[34,17.6,38],obs:[39,15.8,8.5],waf:[49,15.8,-17],git:[41,15.8,-43],flow:[10.5,15.8,-40],events:[-4,33.8,-43],apim:[-33,15.8,-41],pki:[-45,15.8,-16],cles:[-29.5,15.8,-16],wasm:[-29,15.8,9],llm:[-42,21.8,9]};
export const ROOF={};for(const k in ROOF0){const[x,y,z]=ROOF0[k],m=MV[k]??BAT[k]?.mv??[0,0];ROOF[k]=[x+m[0],y,z+m[1]]}
ROOF.g2=[-86,18,98];
export const RING=['porte','biscuit','obs','waf','git','flow','events','apim','pki','cles','wasm','llm','g2'];
export const EVH=[c('events')[0],52,c('events')[1]];
export const PORTE={x:0,z:93.6,front:96,y:15};
export const TOW=[[-120.5,98.5],[-97.5,98.5],[-74.5,98.5],[-15.5,98.5],[15.5,98.5],[74.5,98.5],[97.5,98.5],[120.5,98.5]];
export const HORN=[[-10,80],[10,80],[-10,0],[10,4],[-77,80],[77,80],[-10,-68],[10,-72]];
export const KIO=[[-37,-76],[9,-66],[-82,4],[102,-66]];
export const SVC=SVCS.map(s=>[s.x+s.w/2,s.z+s.d/2]);
export const GATES_SCAN=[[0,8.6,95.6,11.6,12.2],[-86,6.4,100,7.6,8],[86,6.4,100,7.6,8]];
export const CARTS=[[10,98.6],[-75.5,98.2],[76.5,98.2]];
export const BOARD=[30,46,-107.5];
export const ADMIN_GATES=[[-75,-46,8],[0,-46,16],[97,-46,8]];
export const PUB=[[-18,148,17,8.5,7],[18,148,17,8.5,7],[14,9,8,4,7],[-30,9,8,4,7],[90,9,8,4,7]];
export const LIGHTS=[[0,9,92],[0,9,2],[-75,9,82],[97,9,82],[-75,9,-70],[97,9,-70]];
export const LLM_A=[c('llm')[0]-8.5,38,c('llm')[1]-1.5];
export const TUBE=(()=>{const L=BAT.llm,M=BAT.mcp,y=14.5,x1=L.x+L.w+1,x2=-78,z1=L.z+7,z2=M.z+M.d/2;return[[x1,y,z1],[x2,y,z1],[x2,y,z2],[M.x+M.w+.5,y,z2]]})();
export const FERRY={Commandes:[124,-76],Paiement:[124,-16]};
export const PATHS={db:[[-132,80],[-146,56],[-186,60],[-204,78],[-204,104],[-190,112],[-166,104],[-166,90],[-146,94],[-132,88],[-132,80]],exp:[[138,116],[200,116],[200,150],[138,150],[138,116]],prom:[[140,116],[146,122],[149,126.5]]};
/* terre : rectangles pour la noyade et les tests */
export const LAND=[...Object.values(BLOCS),QUAI,PORTS.O,PORTS.E,[-4,4,112,172],[-9,9,115,133]];
/* vues */
export const VIEW={wide:{t:[-14,0,10],d:900},pan:{x:[-228,228],z:[-108,170]},see:{waf:{t:[0,8,92],d:300},llm:{t:[-110,8,10],d:420},biscuit:{t:[10,8,60],d:300},events:{t:[60,18,40],d:300},apim:{t:[-30,20,-60],d:300},wasm:{t:[-40,8,10],d:300}},llmWide:{t:[-120,8,10],d:520},llmCut:{t:[-170,6,0],d:420},beCut:{t:[150,6,-20],d:420}};
export const SHADOW={c:[0,0,30],x:[-300,300],y:[-250,250]};
export const doorOfKey=k=>doorOf(k);
export const PAN=VIEW.pan;
