/* Layout de secours : reconstruit un objet "layout" (même forme que layout.json de urbanisme.md)
   à partir des données actuelles de v7. Sert à tester la sidebar seule ; quand le module "monde"
   fournit layout.json, app.js passe `layout:` à initUI et ce fichier n'est plus utilisé. */
export function legacyLayout({GR,isles,ND,ED,LAND,ORDER,world}){
 const Q={
  Q1:['Entrées et ports','#f8af02',['porte']],
  Q2:['Sécurité','#35cfe8',['cles','pki','waf','biscuit','prison']],
  Q3:['IA','#7b61ff',['llm','mcp']],
  Q4:['Données et analytics','#2d8c8c',['obs','events']],
  Q5:['Développeurs','#e8743b',['apim','flow','wasm','git','ctl']],
  Q6:['Services protégés','#ff8a70',[]]};
 const of={};for(const q in Q)for(const k of Q[q][2])of[k]=q;
 const bat=[];for(const b of GR){if(!b.key||b.isle||b.w===undefined)continue;bat.push({id:b.key,q:of[b.key]??'Q6',x:b.x,z:b.z,w:b.w,d:b.d})}
 const quartiers={};
 for(const q in Q){const L=bat.filter(b=>b.q===q);let x=0,z=0,d=230;
  if(L.length){x=L.reduce((a,b)=>a+b.x+b.w/2,0)/L.length;z=L.reduce((a,b)=>a+b.z+b.d/2,0)/L.length}
  if(q==='Q6'){x=70;z=0}if(q==='Q3'){x=-60;z=5}
  quartiers[q]={nom:Q[q][0],c:Q[q][1],cam:[Math.round(x),Math.round(z),d]}}
 const iles={llm:[],db:[],be:[],exp:[]};for(const q of isles)(iles[q.kind]??=[]).push([q.n,q.c[0],q.c[2]]);
 const blocs={};LAND.forEach((r,i)=>blocs['L'+i]=r);
 const nd={};for(const k in ND)nd[k]=ND[k];
 return{world,quartiers,blocs,bat,iles,nd,ed:ED.map(([a,b,h])=>[a,b,h?'p':'r']),legacy:1};
}
