/* Sol, rues, ponts, quai, ports, torii, rempart, îles, décor : tout ce qui n'est pas un bâtiment d'extension.
   Reçoit les primitives de city.js dans K et lit le plan dans layout.js. */
import {BLOCS,QUAI,PORTS,MUR,LB,ILES,GATE_MV,PUB,BAT,SVCS,STREETS,BRIDGES,TOW,JETEE,ADMIN_GATES} from './layout.js';
export function worldBuild(K){
 const{set,fill,P,Cy,W,grp,ofs,useG,rnd,isles,doors,BH,crate,face,pyr,col}=K;
 const pick=a=>a[rnd(a.length)|0];
 /* ---------- primitives de décor ---------- */
 const tree=(x,z,h=3,c='green')=>{Cy(x,2.4+h*.6,z,.35,h*1.2,'wood');const y=2+h;for(const[r,k]of[[2,0],[2.2,1],[1.6,2],[.8,3]])for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(a*a+b*b<=r*r+.3)set(Math.floor(x)+a,y+k,Math.floor(z)+b,rnd()<.3?'lgreen':c)};
 const cyp=(x,z,h=7)=>{for(let y=0;y<h;y++){const r=y===h-1?0:1;for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(Math.abs(a)+Math.abs(b)<=r||(y>0&&y<h-3))set(x+a,2+y,z+b,rnd()<.25?'lgreen':'green')}};
 const lamp=(x,z,y=2.4)=>{Cy(x,y+.2,z,.4,.4,'ink');Cy(x,y+2.2,z,.14,4,'ink');P(x,y+4.5,z,.75,.9,.75,'saf',2);P(x,y+5.05,z,1.05,.22,1.05,'ink')};
 const tile=(x,z)=>((x>>3)+(z>>2))%3?'pave':'pave2';
 const isl=(x0,x1,z0,z1)=>fill(x0,x1,0,2,z0,z1,(x,y,z)=>y===0?'lgrey':(x===x0||x===x1-1||z===z0||z===z1-1)?'stone':tile(x,z));
 const slab=(x0,x1,z0,z1,top)=>fill(x0,x1,0,2,z0,z1,(x,y,z)=>y===0?'lgrey':(x===x0||x===x1-1||z===z0||z===z1-1)?'stone':typeof top==='function'?top(x,y,z):top);
 const bridge=(ax,c0,c1,a,b,H)=>{const L=b-a;for(let i=0;i<L;i++){const t=(i+.5)/L,h=1+Math.round(Math.sin(t*Math.PI)*H),u=Math.round(Math.sin(t*Math.PI)*(H+1.2))-2;for(let k=c0;k<c1;k++)for(let y=Math.max(0,u);y<=h;y++){const ed=k===c0||k===c1-1,c=ed?'white':y===h?'pave':'rose';ax?set(a+i,y,k,c):set(k,y,a+i,c)}for(const k of[c0,c1-1]){ax?set(a+i,h+1,k,'white'):set(k,h+1,a+i,'white');const yy=(h+2)*BH;if(i%2===0)ax?P(a+i+.5,yy+.35,k+.5,.5,.7,.5,'cream'):P(k+.5,yy+.35,a+i+.5,.5,.7,.5,'cream');ax?P(a+i+.5,yy+.8,k+.5,1,.24,.8,'white'):P(k+.5,yy+.8,a+i+.5,.8,.24,1,'white')}}};
 /* ---------- sol : neuf blocs, rues en pierre, quai, ports ---------- */
 useG(0);ofs([0,0]);
 for(const k in BLOCS){const[a,b,c,d]=BLOCS[k];isl(a,b,c,d)}
 for(const[x0,z0,x1,z1,w]of STREETS){const h=w/2,xa=Math.min(x0,x1),xb=Math.max(x0,x1),za=Math.min(z0,z1),zb=Math.max(z0,z1);
  if(x0===x1)fill(Math.floor(xa-h),Math.ceil(xb+h),1,2,Math.floor(za),Math.ceil(zb)+1,'stone');else fill(Math.floor(xa),Math.ceil(xb)+1,1,2,Math.floor(za-h),Math.ceil(zb+h),'stone')}
 for(const b of BRIDGES){const[isX,lo,hi]=b.h,h=b.w/2;if(isX){const z=b.a[1];bridge(1,z-h,z+h,lo-1,hi+1,3)}else{const x=b.a[0];bridge(0,x-h,x+h,lo-1,hi+1,3)}}
 const pl=(x,y,z)=>((x>>3)+(z>>2))&1?'stone':'pave2';
 slab(QUAI[0],QUAI[1],QUAI[2],QUAI[3],(x,y,z)=>pl(x,y,z));
 for(const k of['O','E']){const[a,b,c,d]=PORTS[k];slab(a,b,c,d,(x,y,z)=>((x>>3)+(z>>2))&1?'plank':'stone');
  const cx=(a+b)/2;for(let x=a+3;x<b-2;x+=8)for(const z of[d-2])P(x,2.4+.6,z,.7,1.2,.7,'ink');
  for(const[i,cc]of[[0,'sand'],[1,'saf'],[2,'teal'],[3,'red']])crate(a+6+i*4,2.2,c+6+(i%2)*3,2.2+(i%2)*.6,cc);
  P(cx-5,2.4+8,d-6,1.2,16,1.2,'ink');P(cx+5,2.4+8,d-6,1.2,16,1.2,'ink');P(cx,2.4+16.4,d-6,12,1.2,1.6,'saf');P(cx,2.4+12,d-6,.3,8,.3,'lgrey')}
 /* quai : bornes d'amarrage, lampes aux trois portes */
 for(let x=QUAI[0]+4;x<QUAI[1]-2;x+=8)P(x,2.4+.5,QUAI[3]-1.5,.7,1,.7,'ink');
 for(const x of[-86,0,86])for(const s of[-1,1])lamp(x+s*(x?12:10),103);
 /* jetée du répartiteur : de la rive jusqu'à l'entrée, plateforme ronde */
 {const[,z0,,z1]=JETEE;fill(-3,3,1,2,z0,z1,'plank');for(let z=z0+4;z<z1;z+=6)for(const x of[-4,3])fill(x,x+1,0,4,z,z+1,'wood');
  const R=LB[2];for(let a=-R;a<R;a++)for(let b=-R;b<R;b++){const l=Math.hypot(a+.5,b+.5);if(l<R)for(let y=0;y<2;y++)set(LB[0]+a,y,LB[1]+b,y?(l>R-1?'stone':'pave2'):'lgrey')}
  for(const[x,z]of[[-7,118],[7,118],[-7,130],[7,130]])P(x,3.2,z,.5,2,.5,'saf');for(let z=z0+12;z<z1-6;z+=12)for(const s of[-1,1])P(s*3.2,3.2,z,.5,2,.5,'saf')}
 /* ---------- le torii (l'entrée principale) et les deux portes latérales ---------- */
 ofs([0,48]);
 grp({key:'porte',x:-14,z:40,w:28,d:8,top:20});for(const s of[-1,1]){const x=s<0?-9:6;fill(x,x+3,2,16,43,46,(a,y)=>y<4?'ink':'red');P(x+1.5,2.6,44.5,4,.5,4,'lgrey')}
 fill(-12,12,12,14,44,45,'red');fill(-12,-11,11,15,43,46,'ink');fill(11,12,11,15,43,46,'ink');fill(-13,13,16,17,43,46,'red');fill(-14,14,17,18,42,47,'ink');fill(-15,-11,18,19,42,47,'ink');fill(11,15,18,19,42,47,'ink');P(0,15*BH,45.3,4.4,4,.5,'ink');
 for(const s of[-1,1]){const x=s*15.5;P(x,2.4+1.8,44.5,3,3.6,3,'cream');P(x,6.2,44.5,3.6,.4,3.6,'ink');P(x,4.4,46.05,1.6,1.4,.1,'sky',1);P(x,7,44.5,1.2,1.2,1.2,'saf',1.5)}doors.porte=[4.6+0,48.5+48];
 for(const[gx,mv]of[[-35,GATE_MV.w],[35,GATE_MV.e]]){ofs(mv);for(const s of[-1,1]){const x=gx+(s<0?-6:4);fill(x,x+2,2,11,50,52,(a,y)=>y<3?'ink':'red')}fill(gx-8,gx+8,9,10,50,52,'red');fill(gx-8,gx+8,12,13,50,52,'red');for(const s of[-5,4])fill(gx+s,gx+s+1,11,12,50,52,'red');fill(gx-9,gx+9,13,14,50,52,'ink');fill(gx-10,gx-7,14,15,50,52,'ink');fill(gx+7,gx+10,14,15,50,52,'ink');P(gx,11*BH+.6,52.2,2.6,2.4,.4,'saf')}
 ofs([0,0]);
 /* ---------- le rempart : la ville entière est la gateway ---------- */
 {grp({mur:1,top:7});const z0=MUR.z,open=x=>MUR.ouvertures.some((o,i)=>Math.abs(x-o)<MUR.demi[i]);
  const w=(x,z)=>{if(open(x+.5))return;for(let y=0;y<5;y++)set(x,y,z,y<2?'stone':'ink');set(x,5,z,(x+z)&1?'saf':0)};for(let x=QUAI[0];x<QUAI[1];x++)w(x,z0);
  for(const[x,z]of TOW.map(([x,z])=>[Math.round(x-1.5),Math.round(z-1.5)])){fill(x,x+3,2,8,z,z+3,'ink');fill(x,x+3,8,9,z,z+3,'saf');P(x+1.5,13.5,z+1.5,.24,6,.24,'lgrey');P(x+3,15,z+1.5,2.8,2,.14,'saf')}
  /* portiques de la zone Administration, à la sortie nord des ponts */
  for(const[x,z,gw]of ADMIN_GATES){const h=gw/2+1;for(const s of[-1,1])fill(x+s*h-1,x+s*h+1,2,11,z,z+2,'ink');fill(x-h-1,x+h+1,11,12,z,z+2,'saf');fill(x-h-1,x+h+1,12,14,z,z+2,'ink');P(x,2.4+14.4,z+2.1,gw*.6,1.6,.2,'white')}
  for(let x=-114;x<122;x+=18)if(!open(x)&&!TOW.some(t=>Math.abs(t[0]-x)<5)){P(x,9.6,z0-.5,.2,5,.2,'lgrey');P(x+1.1,11.2,z0-.5,2,1.5,.12,'saf')}}
 /* ---------- les îles ---------- */
 const ile=(n,kind,x,z,a,b,h,v)=>{grp({isle:n,kind,x:x-7,z:z-7,w:14,d:14,top:h+9});for(let p=-7;p<7;p++)for(let q=-7;q<7;q++){const l=Math.hypot(p+.5,q+.5);if(l<7)for(let y=0;y<2;y++)set(x+p,y,z+q,y?(l>6?'stone':(p+q)%3?'pave':'pave2'):'lgrey')}
  const w=v%3===2?6:7,d=6;fill(x-3,x-3+w,2,2+h,z-3,z-3+d,(i,y)=>y<3?'ink':(y-2)%4===0?b:a);for(let y=4;y<h;y+=4)for(let i=0;i<w-1;i+=2){P(x-2+i,(y+.7)*BH,z+3.06,1.2,1.7,.14,'dteal',rnd()<.8?1:.1);P(x-3+w+.06,(y+.7)*BH,z-2+Math.min(i,4),.14,1.7,1.2,'dteal',rnd()<.8?1:.1)}
  fill(x-4,x-2+w,2+h,3+h,z-4,z-2+d,b);if(v%3===0)pyr(x-3,z-3,w,d,3+h,a,b);else if(v%3===1){fill(x-2,x+2,3+h,6+h,z-2,z+1,a);fill(x-3,x+3,6+h,7+h,z-3,z+2,b)}else for(let i=0;i<3;i++)Cy(x-1.6+i*1.8,(3+h)*BH+1,z,.7,2,b);
  P(x-1,2.4+1.8,z+3.1,1.8,3.4,.2,'wood');Cy(x+5,2.4+5.5,z-1,.28,11,'ink');isles.push({n,kind,id:K.G(),p:[x+5,14,z-1],c:[x,(h+11)*BH,z]})};
 const coffre=(n,x,z,a)=>{grp({isle:n,kind:'db',x:x-8,z:z-8,w:16,d:16,top:22});for(let p=-8;p<8;p++)for(let q=-8;q<8;q++){const l=Math.hypot(p+.5,q+.5);if(l<8)for(let y=0;y<2;y++)set(x+p,y,z+q,y?(l>7?'ink':'pave2'):'ink');if(l<7.6&&l>6.2&&!(q>5&&Math.abs(p+.5)<2))for(let y=2;y<5;y++)if(y<4||(p+q)&1)set(x+p,y,z+q,y===3?'steel':'ink')}
  for(let i=0;i<3;i++){Cy(x,2.4+2+i*3.5,z,3.6,3,a);Cy(x,2.4+3.65+i*3.5,z,3.75,.45,'ink')}P(x,2.4+3.6,z+3.6,2.2,1.9,.5,'saf');for(const s of[-.7,.7])P(x+s,2.4+5.1,z+3.6,.35,1.5,.35,'lgrey');P(x,2.4+5.8,z+3.6,1.75,.35,.35,'lgrey');P(x,2.4+3.6,z+3.9,.4,.8,.1,'ink');for(const s of[-1,1]){P(x+s*2.6,2.4+3.4,z+7,1.2,2,1.2,'ink');P(x+s*2.6,2.4+4.8,z+7,.9,.9,.9,'saf',2)}Cy(x,2.4+13,z,.28,4,'ink');isles.push({n,kind:'db',id:K.G(),p:[x,17.4,z],c:[x,21.5,z]})};
 ILES.llm.forEach(([n,x,z,a,b,h,v])=>ile(n,'llm',x,z,a,b,h,v));ILES.be.forEach(([n,x,z,a,b,h,v])=>ile(n,'be',x,z,a,b,h,v));ILES.db.forEach(a=>coffre(...a));ILES.exp.forEach(([n,x,z,a,b,h,v])=>ile(n,'exp',x,z,a,b,h,v));
 /* ---------- décor : arbres et lampes le long des rues, fontaine, étals, panneaux ---------- */
 useG(1);
 const rects=[...Object.values(BAT).map(b=>[b.x-6,b.x+b.w+6,b.z-6,b.z+b.d+6]),...SVCS.map(s=>{const r=Math.max(s.w,s.d)*.86+2,cx=s.x+s.w/2,cz=s.z+s.d/2;return[cx-r,cx+r,cz-r,cz+r]})];
 const inBloc=(x,z,m)=>Object.values(BLOCS).some(b=>x>=b[0]+m&&x<b[1]-m&&z>=b[2]+m&&z<b[3]-m)&&z<95;
 const freeAt=(x,z,m=2)=>inBloc(x,z,m)&&!rects.some(r=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3]);
 const onSt=(x,z,m)=>STREETS.some(([x0,z0,x1,z1,w])=>x>=Math.min(x0,x1)-w/2-m&&x<=Math.max(x0,x1)+w/2+m&&z>=Math.min(z0,z1)-w/2-m&&z<=Math.max(z0,z1)+w/2+m);
 for(const[x0,z0,x1,z1,w]of STREETS){if(w<8)continue;const L=Math.hypot(x1-x0,z1-z0),n=Math.floor(L/22);for(let i=0;i<=n;i++){const t=n?i/n:.5,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,vert=x0===x1,o=w/2+1.6;for(const s of[-1,1]){const lx=vert?x+s*o:x,lz=vert?z:z+s*o;if(freeAt(lx,lz,3)&&i%2===0)lamp(Math.round(lx),Math.round(lz));else if(freeAt(lx,lz,3)&&i%2===1)tree(Math.round(lx+(vert?s*2:0)),Math.round(lz+(vert?0:s*2)),rnd()<.5?3:4)}}}
 for(const b of Object.values(BLOCS))for(let x=b[0]+6;x<b[1]-4;x+=22)for(let z=b[2]+6;z<b[3]-4;z+=22){const X=x+rnd(-5,5)|0,Z=z+rnd(-5,5)|0;if(freeAt(X,Z,4)&&!onSt(X,Z,3)){rnd()<.5?tree(X,Z,rnd()<.5?3:4):cyp(X,Z,6+(rnd(3)|0))}}
 Cy(-16,2.7,66,3.6,.6,'lgrey');Cy(-16,3.05,66,3,.3,'sky',0,0,.3);Cy(-16,3.8,66,.6,2.2,'lgrey');Cy(-16,4.9,66,1.6,.3,'lgrey');
 [[-12,12,'saf','ink'],[12,-12,'red','white'],[-12,-14,'teal','white']].forEach(([x,z,a,b])=>{Cy(x,4.6,z,.12,4.4,'wood');P(x,3.5,z,3,.2,2,'wood');for(const s of[0,2])for(let i=0;i<4;i++){const[p,q]=face({x:x-2,z,w:4,d:0},s)(i+.5,1);W(p,6.4,q,1,1,2,s,col(i%2?a:b))}for(let i=0;i<4;i++)crate(x-1+i*.7,3.6,z+(i%2?.4:-.4),.55,['white','saf','teal','red'][i])});
 for(const[x,z,w,h,y]of PUB){useG(1);const c=Math.cos(.5),s=Math.sin(.5);for(const k of[-1,1]){Cy(x+k*c*w*.32,y/2,z-k*s*w*.32,.3,y,'ink')}}
 useG(0);
}
