import * as T from 'three';
import {WORLD,MV,BAT,SVCS,GATE_MV,ILES} from './layout.js';
import {worldBuild} from './world.js';
import {infraStruct} from './infra-struct.js';
export const GX=WORLD.GX,GY=WORLD.GY,GZ=WORLD.GZ,OX=WORLD.OX,OZ=WORLD.OZ,AOD=WORLD.aoDiv,BH=1.2,PAL=[],pi={};
/* OFS : décalage [dx,dz] du bâtiment en cours de construction (lu par set, P, Cy, W, S, grp, doors, rooms, smoke) */
let OFS=[0,0];const at0=k=>{OFS=MV[k]??[0,0]};
const pal=(n,h,smooth)=>{pi[n]=PAL.length+1;PAL.push({c:new T.Color(h),s:smooth})};
[['red','#d8321a'],['dred','#9e2415'],['terra','#dd8a2e'],['brick','#b8702a'],['cream','#f6e7c6'],['white','#f7f3ea'],['pink','#eda394'],['rose','#d9776f'],['ochre','#eeb04a'],['saf','#f8af02'],['teal','#2d8c8c'],['dteal','#1d5f66'],['sky','#8ec9d6'],['sand','#dcc79c'],['ink','#2e3031'],['grey','#9b9a94'],['lgrey','#c9c5bb'],['green','#5c8a3e'],['lgreen','#86ad4c'],['wood','#8a5430'],['blue','#33608f'],['lilac','#a796c4'],['mint','#9cc9ae'],['steel','#6c7f8c']].forEach(a=>pal(...a));
[['cobalt','#2457d6'],['navy','#1c3557'],['vert','#0f5c4d'],['orange','#e8743b'],['coral','#ff8a70'],['menthe','#7fd6b5'],['violet','#7b61ff'],['cyan','#35cfe8'],['glass','#a9dcea'],['bisc','#d9964a'],['nug','#5a3218']].forEach(a=>pal(...a));
pal('pave','#e3d6ba',1);pal('pave2','#d3c29f',1);pal('stone','#b9b2a3',1);pal('plank','#a56c40',1);pal('tile','#efe6d2',1);pal('tile2','#8fa9ad',1);
export const col=n=>PAL[pi[n]-1].c;
let g=new Uint8Array(GX*GY*GZ),gid=new Uint8Array(g.length);const ix=(x,y,z)=>x+GX*(z+GZ*y),ok=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<GX&&y<GY&&z<GZ;
/* groupes : 0 sol, 1 décor, 2.. bâtiments */
export const GR=[{top:6},{top:14}];let G=0;const grp=o=>{if(OFS[0]||OFS[1]){o={...o};if(o.x!==undefined)o.x+=OFS[0];if(o.z!==undefined)o.z+=OFS[1];if(o.cut!==undefined)o.cut+=OFS[1]}GR.push(o);G=GR.length-1;return G};
const set=(x,y,z,c)=>{x=Math.floor(x+OFS[0])-OX;z=Math.floor(z+OFS[1])-OZ;if(ok(x,y,z)){const i=ix(x,y,z);g[i]=c?pi[c]:0;gid[i]=G}};
const fill=(x0,x1,y0,y1,z0,z1,c)=>{for(let y=y0;y<y1;y++)for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++)set(x,y,z,typeof c==='function'?c(x,y,z):c)};
let seed=11;export const rnd=(a=1,b)=>{seed=(seed*16807)%2147483647;const r=seed/2147483647;return b===undefined?r*a:a+r*(b-a)};
export const isles=[],shapes=[];
const FONT={M:['10001','11011','10101','10001','10001'],C:['111','100','100','100','111'],P:['111','101','111','100','100'],A:['111','101','111','101','101'],I:['1','1','1','1','1']};
const word=(t,x,y,z,c)=>{for(const l of t){const F=FONT[l];F.forEach((r,j)=>[...r].forEach((b,i)=>{if(b==='1')fill(x+i,x+i+1,y+4-j,y+5-j,z,z+1,c)}));x+=F[0].length+1}};
const S=(k,t,x,y,z,r,c,o={})=>shapes.push({k,t,p:[x+OFS[0],y,z+OFS[1]],r,c,o});
export const parts=[],wedges=[],cyls=[],arcs=[],studs=[],bricks=[],small=[],smoke=[],rooms={},doors={};
/* chaque pièce porte [groupe, hauteur relative, façade ouvrable] */
let inside=0,FX=null;const tag=(y,z,x)=>{const B=GR[G];if(FX)return[G,.5,2];return[G,Math.min(1,y/(B.top*BH||20)),!inside&&B.cut!==undefined&&z>B.cut&&y<(B.lid??99)*BH?1:0]};
const P=(x,y,z,sx,sy,sz,c,gl=0)=>{if(FX){const s=FX.s;x=FX.x+x*s;y=FX.y+y*s;z=FX.z+z*s;sx*=s;sy*=s;sz*=s}else{x+=OFS[0];z+=OFS[1]}parts.push([x,y,z,sx,sy,sz,col(c),gl,...tag(y,z)])};
const Cy=(x,y,z,r,h,c,rx=0,rz=0,gl=0)=>{if(FX){const s=FX.s;x=FX.x+x*s;y=FX.y+y*s;z=FX.z+z*s;r*=s;h*=s}else{x+=OFS[0];z+=OFS[1]}cyls.push([x,y,z,r,h,col(c),rx,rz,gl,...tag(y,z)])};
const W=(x,y,z,sx,sy,sz,s,c)=>{x+=OFS[0];z+=OFS[1];wedges.push([x,y,z,sx,sy,sz,s,c,...tag(y,z)])};
const face=(B,s)=>{const{x,z,w,d}=B;return s===0?(u,o)=>[x+u,z+d+o]:s===1?(u,o)=>[x+w+o,z+d-u]:s===2?(u,o)=>[x+w-u,z-o]:(u,o)=>[x-o,z+u]};
const FP=(B,s,u,y,o,su,sy,so,c,gl)=>{const[a,b]=face(B,s)(u,o);s%2?P(a,y,b,so,sy,su,c,gl):P(a,y,b,su,sy,so,c,gl)};
const carve=(B,s,u,y,w,h)=>{const f=face(B,s);for(let i=0;i<w;i++)for(let j=0;j<h;j++){const[a,b]=f(u+i+.5,-.5);set(a,y+j,b,0)}};
const win=(B,s,u,y,h=3,tr='white')=>{const w=B.blind?1:3;if(B.blind)u+=1;carve(B,s,u,y,w,h);const Y=y*BH,H=h*BH,lit=rnd()<.8?1:.12;FP(B,s,u+w/2,Y+H/2,-.82,w,H,.1,B.blind?'ink':'dteal',lit);if(!B.blind)FP(B,s,u+1.95,Y+H/2,-.7,.12,H,.14,tr);for(const k of[.07,w-.07])FP(B,s,u+k,Y+H/2,-.45,.14,H,.9,tr);for(const k of[0,H])FP(B,s,u+w/2,Y+k,-.4,w,.14,.95,tr)};
const door=(B,s,u,c='wood',tr='white')=>{carve(B,s,u,3,3,4);const Y=3*BH;FP(B,s,u+1.5,Y+2.2,-.75,3,4.4,.14,c);FP(B,s,u+1.5,Y+2.2,-.65,.1,4.4,.14,'ink');for(const k of[-.1,3.1])FP(B,s,u+k,Y+2.2,.1,.35,4.8,.4,tr);FP(B,s,u+1.5,Y+4.7,.15,3.8,.4,.6,tr);FP(B,s,u+1.5,2.4+.6,.6,3.8,1.2,1.2,'lgrey');FP(B,s,u+1.5,2.4+.3,1.5,3.8,.6,.9,'lgrey');
 for(const k of[-1,4]){FP(B,s,u+k,Y+3.6,.35,.5,.8,.5,'saf',1.6);FP(B,s,u+k,Y+4.15,.35,.7,.2,.7,'ink')}};
const awn=(B,s,u,w,y,a,b)=>{for(let i=0;i<w;i++){const[p,q]=face(B,s)(u+i+.5,1.05);W(p,y*BH,q,1,.9,2.1,s,col(i%2?a:b));FP(B,s,u+i+.5,y*BH-.12,2.02,.96,.42,.12,i%2?a:b)}};
const wedge=(x,y,z,l,s,c)=>W(x,y,z,l,BH,1,s,col(c));
const gable=(B,y,rc,wc)=>{const{x,z,w,d}=B,S=d,L=w;for(let i=0;i<=S/2;i++){for(let k=-1;k<L+1;k+=2){const l=Math.min(2,L+1-k),u=k+l/2,c=rnd()<.14?'brick':rc;wedge(x+u,(y+i)*BH,z+d-i+.5,l,0,c);wedge(x+u,(y+i)*BH,z+i-.5,l,2,c)}if(i<S/2)fill(x,x+w,y+i,y+i+1,z+i,z+d-i,a=>a===x||a===x+w-1?wc:rc)}};
const pyr=(x,z,w,d,y,c,c2,st=1)=>{let i=0;while(w-2*i>0&&d-2*i>0){for(let k=0;k<st;k++)fill(x+i,x+w-i,y,y+1,z+i,z+d-i,()=>rnd()<.15?c2:c),y++;i++}return y};
const chim=(x,y,z,h,c='brick')=>{fill(x,x+2,y,y+h,z,z+2,c);P(x+1,(y+h)*BH+.15,z+1,2.4,.3,2.4,'ink');smoke.push([x+1+OFS[0],(y+h)*BH+.4,z+1+OFS[1],G])};
const band=(B,y,c,o=.18)=>{for(let s=0;s<4;s++){const L=s%2?B.d:B.w;FP(B,s,L/2,y*BH,o/2,L+o*2,.42,o,c)}};
/* immeuble creux : murs, planchers, cloisons, pièces meublées */
const FH=5;
const build=(key,o)=>{const B=o,{x,z,w,d,fl,c,c0=c,tr='white',sh,n=1}=o;B.top=3+FH*fl;if(key){o.id=grp({key,x,z,w,d,top:B.top+(o.roofH??6),cut:z+d-1.02,lid:B.top,B})}else{grp({x,z,w,d,top:B.top+6})}
 fill(x,x+w,2,3,z,z+d,key?'tile':'lgrey');fill(x,x+w,3,B.top,z,z+d,(a,b,e)=>(a===x||a===x+w-1||e===z||e===z+d-1)?(b<4?(o.base??'lgrey'):b<3+FH?c0:c):key?0:'grey');if(!key)for(let y=3;y<B.top;y++)fill(x+1,x+w-1,y,y+1,z+1,z+d-1,'grey');
 for(let f=1;f<=fl;f++)fill(x,x+w,2+FH*f,3+FH*f,z,z+d,(a,b,e)=>(a===x||a===x+w-1||e===z||e===z+d-1)?tr:f===fl?(o.roof??'lgrey'):'tile');
 for(let s=0;s<4;s++){const L=s%2?d:w,k=Math.floor((L-1)/4),off=Math.floor((L-(k*4-2))/2);for(let f=0;f<fl;f++)for(let i=0;i<k;i++){const u=off+i*4;if(f===0&&s===0&&o.door!==undefined&&u<o.door+5&&u+2>o.door-2)continue;if(o.skip?.(s,f,i))continue;win(B,s,u,4+FH*f,3,tr,f?sh:0,f||o.arch0?1:0)}}
 if(o.door!==undefined){door(B,0,o.door,o.dc);if(key)doors[key]=[x+o.door+1.5+OFS[0],z+d+2+OFS[1]]}
 for(let f=1;f<=fl;f++)band(B,3+FH*f-.5,tr,f===fl?.5:.2);
 if(key&&n){rooms[key]=[];const iw=(w-1)/n;for(let f=0;f<fl;f++)for(let i=0;i<n;i++){const a=x+(i?i*iw+.5:1),b=x+(i+1)*iw+(i===n-1?0:.5),Y=(3+FH*f)*BH;if(i){inside=1;P(a-.25,Y+2.4,z+d/2-.5,.5,4.8,d-2,o.in??'cream');inside=0}rooms[key].push({x0:a+OFS[0],x1:b+OFS[0],cx:(a+b)/2+OFS[0],w:b-a,y:Y,z0:z+1+OFS[1],z1:z+d-1+OFS[1],f})}}
 return B};
/* ---------- mobilier ---------- */
const desk=(x,y,z,c='wood',gl=1)=>{P(x,y+1.15,z,2.6,.2,1.3,c);for(const a of[-1.1,1.1])P(x+a,y+.55,z,.2,1.1,1.1,c);P(x,y+1.9,z-.3,1.5,1,.14,'ink');P(x,y+1.9,z-.21,1.3,.8,.06,'sky',gl);P(x,y+1.32,z-.3,.3,.3,.3,'ink')};
const rack=(x,y,z,h=3.8)=>{P(x,y+h/2,z,1.5,h,1.2,'ink');for(let i=0;i<h*2-1;i++){P(x-.2,y+.5+i*.5,z+.62,.9,.26,.06,'steel');P(x+.5,y+.5+i*.5,z+.63,.14,.14,.06,['saf','mint','red'][i%3],1.5)}};
const shelf=(x,y,z,w,cs=['red','teal','ochre','blue','cream'])=>{P(x,y+1.9,z-.35,w,3.8,.15,'wood');for(const a of[-w/2,w/2])P(x+a,y+1.9,z,.16,3.8,.8,'wood');for(let j=0;j<4;j++){P(x,y+.1+j*1.15,z,w,.14,.8,'wood');if(j<3)for(let a=-w/2+.25;a<w/2-.2;a+=.34)if(rnd()<.85)P(x+a,y+.17+j*1.15+.4,z,.26,.6+rnd(.25),.55,cs[rnd(cs.length)|0])}};
const keyp=(x,y,z,s=1,c='saf')=>{Cy(x,y,z,.3*s,.12,c,1.5708);P(x,y-.55*s,z,.13*s,.8*s,.12,c);P(x+.16*s,y-.85*s,z,.24*s,.12*s,.12,c);P(x+.14*s,y-.65*s,z,.2*s,.1*s,.12,c)};
const crate=(x,y,z,s,c,t='ink')=>{P(x,y+s/2,z,s,s,s,c);P(x,y+s/2,z,s*1.03,s*1.03,s*.2,t);P(x,y+s/2,z,s*.2,s*1.03,s*1.03,t)};
const gear=(x,y,z,r,c)=>{Cy(x,y,z,r,.3,c,1.5708);Cy(x,y,z+.1,r*.35,.3,'ink',1.5708);for(let i=0;i<8;i++){const a=i*.785;P(x+Math.cos(a)*r*1.08,y+Math.sin(a)*r*1.08,z,.34*r,.34*r,.28,c)}};
const screen=(x,y,z,w,h,f)=>{P(x,y,z,w+.3,h+.3,.2,'ink');P(x,y,z+.1,w,h,.06,'dteal',.35);f&&f()};
const lampe=(x,y,z)=>{P(x,y-.25,z,.06,.5,.06,'ink');P(x,y-.6,z,.8,.22,.8,'saf',1.8)};
const KIT={
 accueil:r=>{const{cx,y,z0,w}=r;P(cx,y+.8,z0+4,Math.min(w-2,5),1.6,1.2,'ink');P(cx,y+1.7,z0+4,Math.min(w-2,5)+.3,.2,1.5,'saf');for(const a of[-2.6,2.6]){P(cx+a,y+.5,z0+8,1.4,.4,1.4,'red');P(cx+a,y+1.1,z0+7.4,1.4,1.2,.3,'red')}r.logo=1},
 plugins:r=>{const{cx,y,z0,w}=r;shelf(cx,y,z0+.6,w-1.4,['red','saf','teal','blue','lilac','mint']);for(let i=0;i<4;i++)crate(cx-w/2+1.6+i*1.7,y,z0+4+(i%2)*1.6,1+.2*(i%3),['saf','teal','red','lilac'][i])},
 bureau:r=>{const{cx,y,z0,w}=r;for(const a of w>8?[-2.2,2.2]:[0]){desk(cx+a,y,z0+3.6);P(cx+a,y+.45,z0+5.6,1,.2,1,'ink');Cy(cx+a,y+.2,z0+5.6,.12,.5,'ink')}screen(cx,y+3,z0+.2,Math.min(w-2,4),1.7,()=>{for(let i=0;i<4;i++)P(cx-1.2+i*.8,y+2.5+[.3,.5,.2,.6][i],z0+.36,.4,[.6,1,.4,1.2][i],.05,'saf',1)})},
 serveurs:r=>{const{cx,y,z0,w}=r;for(let i=0;i<Math.floor((w-1)/1.8);i++)rack(r.x0+1.2+i*1.8,y,z0+1);desk(cx,y,z0+5.4,'white')},
 leviers:r=>{const{cx,y,z0}=r;P(cx,y+.9,z0+2.6,4.4,1.8,1.2,'steel');P(cx,y+1.85,z0+2.6,4.6,.14,1.4,'ink');for(let i=0;i<4;i++){P(cx-1.5+i,y+2.4,z0+2.6+(i%2?.2:-.2),.12,1.1,.12,'lgrey');Cy(cx-1.5+i,y+3,z0+2.6+(i%2?.2:-.2),.22,.3,['red','saf','mint','saf'][i],0,0,.8)}for(const a of[-1.4,1.4]){Cy(cx+a,y+3,z0+.3,.8,.2,'white',1.5708);P(cx+a+.15,y+3.2,z0+.45,.12,.6,.08,'red')}},
 radar:r=>{const{cx,y,z0}=r;Cy(cx,y+.6,z0+4,1.9,1.2,'ink');Cy(cx,y+1.25,z0+4,1.6,.1,'teal',0,0,.8);Cy(cx,y+1.31,z0+4,1.05,.06,'dteal');Cy(cx,y+1.35,z0+4,.95,.06,'teal',0,0,.9);P(cx+.5,y+1.42,z0+3.6,.2,.1,.2,'red',2);P(cx-.4,y+1.42,z0+4.6,.2,.1,.2,'saf',2);P(cx,y+1.4,z0+3.3,.08,.08,1.4,'mint',1);rack(r.x0+1.2,y,z0+1);rack(r.x1-1.2,y,z0+1);screen(cx,y+3,z0+.2,2.6,1.6)},
 compteurs:r=>{const{cx,y,z0,w}=r;for(let i=0;i<3;i++){const a=cx+(i-1)*w*.28;Cy(a,y+2.6,z0+.4,.85,.25,'white',1.5708);Cy(a,y+2.6,z0+.35,.98,.2,'ink',1.5708);P(a+.2,y+2.85,z0+.56,.1,.7,.06,'red');P(a,y+1.2,z0+.4,.5,.5,.2,'saf',.8)}desk(cx,y,z0+4.6)},
 cles:r=>{const{cx,y,z0,w}=r;P(cx,y+2.5,z0+.2,w-1.4,3.4,.15,'wood');for(let j=0;j<2;j++)for(let i=0;i<Math.floor((w-2)/1);i++)keyp(r.x0+1.4+i,y+3.7-j*1.6,z0+.4,.8,(i+j)%4?'saf':'lgrey');P(cx,y+.7,z0+4.4,3.4,1.4,1.3,'wood');keyp(cx-.5,y+2.1,z0+4.4,1.2);P(cx+1,y+1.65,z0+4.4,.7,.5,.5,'steel')},
 barriere:r=>{const{cx,y,z0,w}=r;P(cx-w*.3,y+.9,z0+4,.7,1.8,.7,'ink');for(let i=0;i<6;i++)P(cx-w*.3+.7+i*.7,y+1.5,z0+4,.7,.28,.28,i%2?'white':'red');P(cx-w*.3,y+2,z0+4,.4,.4,.4,'red',2);P(cx,y+2.6,z0+.2,2.4,2.4,.15,'red');P(cx,y+2.6,z0+.32,1.6,.5,.06,'white')},
 horloge:r=>{const{cx,y,z0}=r;Cy(cx,y+2.7,z0+.4,1.6,.3,'saf',1.5708);Cy(cx,y+2.7,z0+.5,1.35,.3,'white',1.5708);P(cx,y+3.15,z0+.7,.14,1,.06,'ink');P(cx+.35,y+2.7,z0+.7,.8,.14,.06,'ink');for(const a of[-1.6,1.6]){P(cx+a,y+.1,z0+4.4,1,.2,1,'wood');Cy(cx+a,y+.6,z0+4.4,.35,.8,'sky');P(cx+a,y+.6,z0+4.4,.2,.8,.2,'sand');Cy(cx+a,y+1.4,z0+4.4,.35,.8,'sky');P(cx+a,y+1.9,z0+4.4,1,.2,1,'wood')}},
 tampon:r=>{const{cx,y,z0}=r;P(cx,y+.8,z0+3.8,4.2,1.6,1.5,'wood');P(cx-.8,y+1.65,z0+3.9,1.4,.08,.9,'white');P(cx+1,y+1.65,z0+3.9,1.4,.08,.9,'white');P(cx-.8,y+2.1,z0+3.9,.7,.3,.7,'red');Cy(cx-.8,y+2.6,z0+3.9,.16,.8,'wood');Cy(cx-.8,y+3.05,z0+3.9,.28,.3,'wood');P(cx+1,y+1.72,z0+3.9,.4,.06,.4,'red');P(cx,y+3,z0+.2,3,1.8,.12,'cream');Cy(cx+.9,y+2.6,z0+.34,.35,.08,'red',1.5708);for(let i=0;i<3;i++)P(cx-.5,y+3.4-i*.35,z0+.3,1.4,.1,.04,'ink')},
 presse:r=>{const{cx,y,z0}=r;P(cx,y+.5,z0+3.6,3.2,1,2,'steel');for(const a of[-1.3,1.3])P(cx+a,y+2,z0+3.6,.35,3,.8,'ink');P(cx,y+3.4,z0+3.6,3.2,.5,1,'ink');Cy(cx,y+2.6,z0+3.6,.2,1.4,'lgrey');P(cx,y+1.8,z0+3.6,1.8,.35,1.2,'red');for(let i=0;i<4;i++)P(cx,y+1.06+i*.07,z0+3.6,1.4,.05,1,i%2?'white':'mint');for(let i=0;i<3;i++)P(cx-1.4+i*1.4,y+2.6,z0+.2,1.1,1.5,.1,['teal','red','blue'][i])},
 guichet:r=>{const{cx,y,z0,w}=r;P(cx,y+.8,z0+4,w-1.2,1.6,.8,'wood');P(cx,y+1.7,z0+4,w-1,.16,1.2,'ink');for(let i=-1;i<=1;i++)P(cx+i*(w-1.4)/2,y+2.9,z0+4,.14,2.3,.14,'saf');P(cx,y+4.05,z0+4,w-1.2,.2,.2,'saf');for(const a of[-1,1]){P(cx+a*w*.22,y+2.7,z0+3.95,w*.36,1.7,.05,'sky',.3)}shelf(cx,y,z0+.6,w-2,['teal','red','blue','saf'])},
 archives:r=>{const{cx,y,z0,w}=r;shelf(cx,y,z0+.6,w-1.2);shelf(r.x0+1.8,y,z0+4.4,2.2);P(cx+1,y+.9,z0+5.6,2.2,.16,1.4,'wood');P(cx+1,y+.45,z0+5.6,.3,.9,.3,'wood');P(cx+1,y+1.02,z0+5.6,1.2,.08,.8,'white')},
 standard:r=>{const{cx,y,z0,w}=r;P(cx,y+2,z0+.7,w-1.4,4,1,'wood');for(let j=0;j<4;j++)for(let i=0;i<Math.floor((w-2)/.7);i++)P(r.x0+1.3+i*.7,y+1.6+j*.6,z0+1.24,.26,.26,.08,(i*7+j*5)%3?'ink':'saf',(i*7+j*5)%3?0:1.8);P(cx,y+.95,z0+1.7,w-1.4,.2,1.2,'wood');P(cx,y+.45,z0+3.4,1,.2,1,'red')},
 coffre:r=>{const{cx,y,z0}=r;P(cx,y+1.7,z0+1.6,3.4,3.4,2.4,'steel');P(cx,y+1.7,z0+2.85,2.8,2.8,.2,'lgrey');Cy(cx,y+1.7,z0+3,.75,.2,'ink',1.5708);for(let i=0;i<3;i++){const a=i*1.047;P(cx+Math.cos(a)*0,y+1.7,z0+3.15,i===0?1.9:.14,i===1?1.9:.14,.12,'saf')}for(let i=0;i<5;i++)for(let k=0;k<=i%3;k++)Cy(cx-2+i,y+.12+k*.2,z0+5+(i%2)*.8,.4,.18,'saf')},
 oracle:r=>{const{cx,y,z0}=r;Cy(cx,y+.3,z0+4,1.7,.6,'dteal');Cy(cx,y+.75,z0+4,1.2,.3,'saf');r.orb=[cx,y+2.2,z0+4];for(const a of[-2.1,2.1]){Cy(cx+a,y+2,z0+1.4,.35,4,'white');Cy(cx+a,y+.15,z0+1.4,.5,.3,'saf')}},
 scanner:r=>{const{cx,y,z0,w}=r;for(const a of[-1.4,1.4])P(cx+a,y+1.8,z0+4,.5,3.6,1.2,'ink');P(cx,y+3.7,z0+4,3.3,.5,1.2,'ink');for(const a of[-1.1,1.1])P(cx+a,y+1.8,z0+4,.08,3,.5,'red',2.2);P(cx,y+.2,z0+4,w-1.2,.4,1.4,'steel');crate(cx,y+.4,z0+4,1,'sand');screen(cx,y+3,z0+.2,3,1.5)},
 mur:r=>{const{cx,y,z0,w}=r;P(cx,y+2.4,z0+.2,w-1.4,3.6,.14,'sand');for(let j=0;j<2;j++)for(let i=0;i<4;i++){const a=r.x0+1.5+i*(w-2.4)/3.3,b=y+3.3-j*1.7;P(a,b,z0+.34,.95,1.25,.06,'white');P(a,b+.1,z0+.4,.55,.5,.06,'ink');P(a,b-.42,z0+.4,.6,.1,.05,'red')}desk(cx,y,z0+4.6)},
 engrenages:r=>{const{cx,y,z0}=r;gear(cx-1.1,y+2.4,z0+.7,1.3,'saf');gear(cx+1.1,y+3.1,z0+.7,.9,'red');gear(cx+1.3,y+1.2,z0+.7,.75,'teal');P(cx,y+.6,z0+4.4,3,1.2,1.4,'steel');Cy(cx-.7,y+1.6,z0+4.4,.4,.8,'saf');P(cx+.8,y+1.4,z0+4.4,.8,.4,.8,'ink')},
 cellule:r=>{const{x0,x1,cx,y,z0,w}=r;P(cx,y+.6,z0+1.1,w-1.6,.3,1.6,'wood');P(x0+1.3,y+.85,z0+1.1,1,.25,1.2,'white');for(let a=x0+.3;a<x1-.2;a+=.62)P(a,y+2.2,z0+4.6,.16,4.4,.16,'steel');for(const b of[.2,2.4,4.4])P(cx,y+b,z0+4.6,w-.4,.2,.24,'steel');r.jail=1},
 miel:r=>{const{cx,y,z0}=r;for(const[a,b,s]of[[-1.6,2,1],[.2,1.6,1.3],[1.9,2.3,.9]]){Cy(cx+a,y+.8*s,z0+b,.85*s,1.6*s,'ochre');Cy(cx+a,y+1.7*s,z0+b,.95*s,.25,'wood');P(cx+a,y+.8*s,z0+b+.85*s,.7*s,.5*s,.08,'white')}P(cx,y+.12,z0+5.4,1.8,.24,1.2,'steel');P(cx,y+.4,z0+5.4,.5,.3,.5,'ochre');r.jail=2},
 four:r=>{const{cx,y,z0}=r;P(cx,y+1.8,z0+1.4,4.2,3.6,2.2,'brick');P(cx,y+1.5,z0+2.5,2,1.5,.2,'ink');P(cx,y+1.3,z0+2.6,1.6,.9,.1,'saf',2.6);P(cx,y+3.7,z0+1.4,4.5,.3,2.5,'lgrey');P(cx,y+1,z0+5,3.6,.18,1.4,'wood');for(const a of[-1.5,1.5])P(cx+a,y+.5,z0+5,.2,1,1.2,'wood');for(let i=0;i<4;i++)P(cx-1.2+i*.8,y+1.16,z0+5,.6,.14,.7,'ochre')},
 comptoir:r=>{const{cx,y,z0,w}=r;P(cx,y+.8,z0+4.4,w-2,1.6,1.4,'wood');P(cx,y+1.7,z0+4.4,w-1.7,.2,1.7,'white');for(let i=0;i<4;i++)P(cx-w*.3+i*w*.2,y+2,z0+4.4,.7,.4,.7,['ochre','red','teal','ochre'][i]);for(let j=0;j<2;j++){P(cx,y+2+j*1.4,z0+.6,w-1.6,.14,.9,'wood');for(let i=0;i<Math.floor((w-2)/.95);i++)P(r.x0+1.4+i*.95,y+2.4+j*1.4,z0+.6,.6,.6,.6,['ochre','sand','red','teal'][(i+j)%4])}},
 rouleau:r=>{const{cx,y,z0,w}=r;P(cx,y+1.1,z0+4,w-2,.2,1.8,'wood');for(const a of[-1,1])P(cx+a*(w/2-1.4),y+.5,z0+4,.2,1,1.5,'wood');Cy(cx-.8,y+1.5,z0+4,.3,1.8,'sand',0,1.5708);Cy(cx-.8,y+1.5,z0+4,.12,2.8,'red',0,1.5708);for(let i=0;i<3;i++)P(cx+1+i*.1,y+1.28+i*.16,z0+4,1.3-i*.35,.14,1.2-i*.3,'ochre');shelf(cx,y,z0+.6,w-2,['ochre','sand','white'])},
 tuyaux:r=>{const{cx,y,z0,w}=r;['red','teal','saf','blue'].forEach((c,i)=>{const a=r.x0+1.3+i*(w-2.4)/3;Cy(a,y+2.4,z0+.8,.3,4.8,c);Cy(a,y+1.2+i*.6,z0+.8,.46,.35,'ink');Cy(a,y+1.4,z0+1.4,.42,.14,'lgrey',1.5708)});for(let i=0;i<3;i++){Cy(cx-1.6+i*1.6,y+.8,z0+4.6,.65,1.6,['teal','red','saf'][i]);Cy(cx-1.6+i*1.6,y+.8,z0+4.6,.7,.15,'ink')}},
 courrier:r=>{const{cx,y,z0,w}=r;P(cx,y+2.2,z0+.5,w-1.4,3.8,.8,'wood');for(let j=0;j<3;j++)for(let i=0;i<4;i++){const a=r.x0+1.5+i*(w-2.8)/3;P(a,y+1.1+j*1.15,z0+.92,(w-2.4)/4.4,.85,.1,'ink');if((i+j)%3)P(a,y+1.05+j*1.15,z0+1,(w-2.4)/5.4,.3,.12,'white')}P(cx-1,y+.9,z0+4.4,1.2,1.8,1.2,'red');P(cx-1,y+1.95,z0+4.4,1.4,.3,1.4,'red');P(cx-1,y+1.4,z0+5.02,.8,.12,.06,'ink');crate(cx+1.2,y,z0+4.6,1.1,'white','blue')},
 tapis:r=>{const{cx,y,z0,w}=r;P(cx,y+.9,z0+4,w-1,.25,1.6,'ink');for(let a=r.x0+1;a<r.x1-.6;a+=1.2)Cy(a,y+.72,z0+4,.22,1.5,'lgrey',1.5708);for(const a of[-1,1])P(cx+a*(w/2-1.2),y+.4,z0+4,.3,.8,1.2,'steel');for(let i=0;i<4;i++)crate(r.x0+1.4+i*(w-2.6)/3,y+1.03,z0+4,.85,['white','saf','teal','red'][i]);P(cx,y+3.4,z0+1.6,1.4,1,1.4,'steel');P(cx,y+2.6,z0+1.6,.4,.8,.4,'ink')},
 tableau:r=>{const{cx,y,z0,w}=r;const W2=Math.min(w-1.6,5);screen(cx,y+2.7,z0+.2,W2,2.8,()=>{for(let i=0;i<6;i++)P(cx-W2/2+.6+i*(W2-1.2)/5,y+1.5+[.5,.8,.6,1.1,.9,1.3][i]*.7,z0+.37,.4,[.5,.8,.6,1.1,.9,1.3][i]*1.4,.05,i===5?'red':'saf',1.1)});desk(cx,y,z0+4.8,'white')},
 caisses:r=>{const{cx,y,z0,w}=r;for(let i=0;i<4;i++)crate(r.x0+1.4+i*1.5,y,z0+1.4,1.35,['sand','teal','sand','red'][i%4]);for(let i=0;i<2;i++)crate(r.x0+2.1+i*1.5,y+1.35,z0+1.4,1.2,['saf','sand'][i]);crate(cx+.6,y,z0+4.8,1.1,'lilac');desk(cx-1.4,y,z0+5)},
 etabli:r=>{const{cx,y,z0,w}=r;P(cx,y+1.1,z0+3.8,w-2,.3,1.5,'wood');for(const a of[-1,1])P(cx+a*(w/2-1.3),y+.5,z0+3.8,.4,1,1.2,'wood');P(cx-.8,y+1.6,z0+3.8,.8,.7,.8,'steel');P(cx+1,y+1.45,z0+3.8,1.2,.4,.6,'red');P(cx,y+2.9,z0+.2,w-2,2.4,.14,'sand');for(let i=0;i<4;i++){P(cx-1.6+i*1.05,y+2.8,z0+.36,.14,1.2,.1,'wood');P(cx-1.6+i*1.05,y+3.4,z0+.36,.5,.3,.14,i%2?'steel':'red')}}};
export let RK={};
/* petit mobilier, à l'échelle fine : un personnage fait environ 3 */
const pick=a=>a[rnd(a.length)|0];
const plant=(x,y,z,s=1)=>{Cy(x,y+.35*s,z,.42*s,.7*s,pick(['white','coral','ink']));Cy(x,y+.72*s,z,.36*s,.08,'nug');for(let i=0;i<9;i++){const a=i*2.4,q=.12+.05*i;P(x+Math.cos(a)*q*s,y+(1+i*.17)*s,z+Math.sin(a)*q*s,.34*s,.5*s,.12*s,i%3?'green':'lgreen')}};
const chair=(x,y,z,c='ink')=>{Cy(x,y+.12,z,.5,.1,'steel');Cy(x,y+.5,z,.08,.8,'steel');P(x,y+.95,z,.95,.16,.9,c);P(x,y+1.6,z+.46,.95,1.1,.14,c);for(const s of[-1,1]){P(x+s*.5,y+1.3,z+.1,.1,.1,.6,'steel');P(x+s*.5,y+1.12,z+.3,.08,.35,.08,'steel')}};
const mug=(x,y,z)=>{const k=pick(['coral','saf','white','cobalt']);Cy(x,y+.14,z,.12,.28,k);P(x+.16,y+.15,z,.08,.14,.04,k)};
const poste=(x,y,z,c='white')=>{P(x,y+1.42,z,3.3,.12,1.5,c);for(const s of[-1,1]){P(x+s*1.5,y+.7,z,.1,1.36,1.2,'ink')}P(x+1.1,y+1,z+.1,.8,.7,1.1,'lgrey');for(let i=0;i<2;i++)P(x+1.1,y+.85+i*.32,z+.67,.5,.05,.05,'ink');
 for(const s of[-.62,.5]){P(x+s,y+2.15,z-.42,1.05,.72,.07,'ink');P(x+s,y+2.15,z-.375,.95,.62,.03,'navy',.5);for(let i=0;i<4;i++)P(x+s-.1-rnd(.15),y+2.38-i*.14,z-.35,.3+rnd(.4),.05,.02,pick(['cyan','saf','menthe','white']),1.2);Cy(x+s,y+1.65,z-.45,.04,.35,'steel');Cy(x+s,y+1.5,z-.45,.2,.04,'steel')}
 P(x-.1,y+1.51,z+.25,1.1,.05,.38,'ink');for(let i=0;i<8;i++)P(x-.52+i*.12,y+1.545,z+.2+(i%2)*.1,.09,.02,.07,'lgrey');P(x+.7,y+1.51,z+.28,.16,.06,.24,'lgrey');mug(x-1.3,y+1.48,z+.1);for(let i=0;i<3;i++)P(x+1.25-i*.02,y+1.5+i*.03,z+.2+i*.03,.5,.025,.65,i%2?'white':'cream');chair(x,y,z+1.6,pick(['ink','cobalt','coral','dteal']))};
const baie=(x,y,z,h=5)=>{P(x,y+h/2,z,1.7,h,1.3,'ink');P(x,y+h/2,z+.66,1.5,h-.3,.04,'nug');for(let i=0;i<h*2.6-1;i++){const Y=y+.35+i*.37;P(x-.12,Y,z+.7,1.15,.28,.05,i%4===3?'lgrey':'steel');for(let k=0;k<4;k++)P(x-.5+k*.2,Y,z+.735,.1,.05,.02,'ink');P(x+.58,Y+.06,z+.72,.09,.09,.04,pick(['menthe','menthe','cyan','saf']),2);P(x+.58,Y-.07,z+.72,.09,.06,.04,'cyan',rnd()<.5?1.6:.1)}P(x,y+h+.1,z,1.5,.2,1.1,'steel');for(let k=0;k<3;k++)Cy(x-.4+k*.4,y+h+1,z-.3,.06,2,pick(['saf','cyan','ink']))};
const biblio=(x,y,z,w,h=4.6)=>{P(x,y+h/2,z-.4,w,h,.1,'wood');for(const s of[-1,1])P(x+s*w/2,y+h/2,z,.12,h,.9,'wood');const n=Math.round(h/1.1);for(let j=0;j<=n;j++)P(x,y+j*h/n,z,w,.1,.9,'wood');for(let j=0;j<n;j++)for(let a=-w/2+.2;a<w/2-.15;){const t=.12+rnd(.14);if(rnd()<.88)P(x+a+t/2,y+j*h/n+.1+(.55+rnd(.3))/2,z+.05,t,.55+rnd(.3),.6,pick(['coral','cobalt','saf','menthe','cream','violet','dteal','white']));a+=t+.02}};
const tapis2=(x,y,z,w,d,c,c2)=>{P(x,y+.03,z,w,.05,d,c);P(x,y+.05,z,w-.5,.05,d-.5,c2);P(x,y+.07,z,w-1,.05,d-1,c)};
const canape=(x,y,z,c)=>{P(x,y+.5,z,3.4,.6,1.4,c);P(x,y+1.2,z-.6,3.4,1.1,.35,c);for(const s of[-1,1]){P(x+s*1.75,y+.8,z,.35,1,1.4,c);P(x+s*.8,y+.88,z+.05,1.5,.2,1.1,'white');P(x+s*1.5,y+.1,z+.5,.15,.25,.15,'ink')}P(x-.9,y+1.2,z-.25,.7,.6,.2,'saf')};
const table=(x,y,z)=>{Cy(x,y+1.1,z,1.1,.1,'white');Cy(x,y+.55,z,.1,1.1,'ink');Cy(x,y+.06,z,.6,.1,'ink');mug(x+.4,y+1.15,z+.2);mug(x-.4,y+1.15,z-.3);P(x,y+1.17,z+.45,.6,.03,.45,'cyan',.4)};
const luminaire=(x,y,z,w)=>{for(const s of[-1,1])P(x+s*w*.35,y-.45,z,.03,.9,.03,'ink');P(x,y-.95,z,w,.14,.5,'ink');P(x,y-1.04,z,w-.2,.05,.38,'white',2.2)};
const cadre=(x,y,z,w,h,c)=>{P(x,y,z,w,h,.1,'ink');P(x,y,z+.06,w-.16,h-.16,.03,c);P(x-w*.1,y+h*.12,z+.085,w*.35,h*.3,.02,'white');P(x,y-h*.22,z+.085,w*.6,.06,.02,'ink');P(x-w*.06,y-h*.33,z+.085,w*.45,.05,.02,'ink')};
const FILL=[(x,y,z)=>poste(x,y,z),(x,y,z)=>poste(x,y,z,'wood'),(x,y,z)=>{canape(x,y,z,pick(['cobalt','coral','dteal','violet']));table(x,y,z+2.3)},(x,y,z)=>{table(x,y,z);chair(x,y,z+1.7,'coral')},(x,y,z)=>{biblio(x,y,z-1,3.2,2.6);plant(x,y+2.65,z-1,.7)}];
const ACC={porte:'saf',mcp:'cyan',cles:'cobalt',pki:'vert',waf:'cyan',prison:'steel',llm:'violet',biscuit:'bisc',events:'teal',apim:'coral',flow:'saf',wasm:'violet',git:'orange',obs:'navy',ctl:'saf'};
/* la chaîne : tapis roulant et poste central où la fonction s'applique */
const chaine=(W,Z,op,c)=>{P(0,1.2,Z,W-.5,.16,1.5,'ink');for(let x=-W/2+.6;x<W/2-.4;x+=.62)P(x,1.3,Z,.5,.04,1.3,'steel');for(const s of[-1,1]){P(0,1.36,Z+s*.8,W-.5,.16,.1,c);}for(let x=-W/2+1;x<W/2;x+=2.4)for(const s of[-1,1]){P(x,.6,Z+s*.6,.14,1.1,.14,'ink');P(x,.05,Z+s*.6,.4,.1,.4,'steel')}
 for(const s of[-1,1]){P(0,2.3,Z+s*1.15,1.9,4.4,.4,'ink');P(0,2.3,Z+s*1.37,1.5,3.6,.06,c)}P(0,4.6,Z,2.1,.7,2.9,'ink');P(0,4.6,Z+1.48,1.7,.44,.06,c,.9);P(0,5.05,Z,1.2,.2,1.6,c);Cy(0,5.45,Z,.28,.6,'saf',0,0,2);for(let i=0;i<5;i++)P(-.6+i*.3,1,Z+1.42,.16,.16,.05,pick(['menthe','cyan','coral','saf']),1.6);P(.35,2.7,Z+1.42,.6,.45,.05,'navy',.8);P(-.4,2.7,Z+1.42,.5,.45,.05,'white',.5);for(let i=0;i<3;i++)Cy(-.5+i*.5,1.9,Z+1.44,.12,.08,['coral','menthe','saf'][i],1.5708,0,.8);
 if(op==='c'||op==='q'){P(3.1,.7,Z+3,2,1.4,1.6,'ink');P(3.1,1.42,Z+3,2.15,.12,1.75,'coral');P(3.1,1.44,Z+3,1.7,.1,1.3,'nug');P(3.1,.75,Z+3.83,1.2,.5,.05,'coral')}if(op==='s'){for(const s of[-1,1])P(W/2-1.6,1.25,Z+s*1.5,2.6,.14,1.2,'ink')}};
const furnish=(INFO,DET)=>{for(const k in rooms){const L=INFO[k][5],A=ACC[k];G=GR.findIndex(a=>a.key===k);rooms[k].forEach((r,i)=>{if(!L[i])return;r.t=L[i][0];const s=.56,W=(r.w-.15)/s,D=(r.z1-r.z0-.1)/s,op=DET[k][i][0];r.fx={x:r.cx,y:r.y,z:r.z0,s,W,D};r.op=op;r.i=i;r.k=k;FX=r.fx;
  /* enveloppe */
  const pl=k==='prison'?['grey','lgrey']:i%2?['wood','plank']:['tile','cream'];for(let q=0;q<Math.floor(D/1.1);q++)for(let x=-W/2;x<W/2-.1;x+=3.2)P(Math.min(x+1.6+(q%2)*.5,W/2-1.3),.02,q*1.1+.55,3.1,.05,1.04,rnd()<.35?pl[1]:pl[0]);
  for(let x=-W/2+.75;x<W/2-.4;x+=1.5)P(x,1.1,.1,1.42,2.1,.1,rnd()<.2?'white':'cream');P(0,2.22,.14,W,.14,.18,A);P(0,.14,.16,W,.28,.16,'ink');P(0,8.05,.5,W,.22,.9,A);for(const q of[-1,1]){P(q*(W/2-.05),.14,D/2,.1,.28,D,'ink');P(q*(W/2-.04),2.2,D/2,.08,.12,D,A)}
  /* chemin de câbles, aération */
  P(W/2-.8,7.7,D/2-1,.8,.1,D-3,'steel');for(let q=1;q<D-3;q+=.9)P(W/2-.8,7.78,q,.7,.06,.08,'ink');for(let q=0;q<3;q++)P(W/2-1.05+q*.25,7.86,D/2-1,.12,.12,D-3,['saf','cyan','ink'][q]);Cy(-W/2+.9,7.55,D/2-1,.42,D-3,'lgrey',1.5708);for(let q=2;q<D-3;q+=3)Cy(-W/2+.9,7.55,q,.48,.2,'steel',1.5708);
  /* pièce maîtresse de la fonction, deux fois plus fine qu'avant */
  const f={cx:0,x0:-W/2,x1:W/2,w:W,y:0,z0:.2,z1:D};KIT[L[i][2]]?.(f);if(f.orb)r.orb=[r.cx+f.orb[0]*s,r.y+f.orb[1]*s,r.z0+f.orb[2]*s];r.jail=f.jail;
  luminaire(0,8,11,W*.6);
  chaine(W,9.4,op,A);
  /* avant-scène */
  const left=-W/2+2.4,mid=W/2-2.3;tapis2(left,0,D-4,4.4,4.6,A,'cream');FILL[(i*2+k.length)%FILL.length](left,0,D-4.4);if(W>11&&op!=='c'&&op!=='q')FILL[(i+1+k.length)%FILL.length](mid,0,D-4.4);plant(-W/2+.8,0,7.2,1.25);plant(W/2-.8,0,D-1.4,1.3);baie(W/2-1.1,0,1.1,4.6);if(W>13)baie(W/2-2.9,0,1.1,4.6);
  for(const q of[-1,1])for(let n=0;n<2;n++){const c2=pick(['coral','menthe','cobalt','saf','violet']);const x=q*(W/2-.12);P(x,4.2,11.5+n*3,.1,1.5,1.9,'ink');P(x-q*.07,4.2,11.5+n*3,.04,1.3,1.7,c2);P(x-q*.1,4.4,11.5+n*3-.2,.03,.5,.8,'white')}
  P(-W/2+2,.5,6.6,1,1,1,'sand');P(-W/2+2,1.02,6.6,1.02,.05,.25,A);
  FX=null})}};
export const FINE=f=>f;
const ofs0=()=>{OFS=[0,0]};
const K={set,fill,P,Cy,W,grp,S,useG:g=>{G=g},G:()=>G,ofs:o=>{OFS=o},rnd,isles,doors,BH,crate,face,pyr,col};
export function city(INFO,DET,L){
 worldBuild(K);

 /* MCP : une prise universelle */
 {at0('mcp');const B=build('mcp',{x:-11,z:-24,w:22,d:15,fl:2,n:2,c:'ink',c0:'ink',tr:'saf',door:3,dc:'saf',roof:'ink',roofH:18,in:'lgrey',base:'ink'}),y=B.top;for(let k=0;k<7;k++)for(let a=-7;a<7;a++)for(let b=-6;b<6;b++){const q=Math.hypot(a+.5,b+.5);if(q<5.6&&q>(k===6?-1:4))set(a,y+k,-18+b,k===0||k===5?'saf':'white')}
  for(const s of[-1,1]){fill(s*3-1,s*3+1,y+7,y+16,-20,-16,'lgrey');for(const f of[-15.9,-20.1])Cy(s*3,(y+13)*BH,f,.65,.2,'ink',1.5708)}word('MCP',-8,y,-11,'saf');
  for(const s of[-1,1])for(let i=0;i<3;i++){const z=-21.5+i*4.6,c=['coral','cyan','menthe','violet','saf','white'][i+(s>0?3:0)];P(s*11.6,8.5,z,1.2,3.4,3.4,'saf');S('mcp','box',s*13.4,8.5,z,2.3,c,{f:'plug',a:s,i:i+(s>0?3:0)})}S('mcp','tor',0,(y+9)*BH,-18,5.2,'cyan',{f:'scan',h:8,g:1,flat:1,t:.22})}
 /* clés : un cadenas */
 {at0('cles');const B=build('cles',{x:-40,z:-26,w:13,d:12,fl:2,n:2,c:'cobalt',c0:'cobalt',tr:'white',door:5,dc:'saf',roof:'cobalt',roofH:10,base:'ink'}),y=B.top;S('cles','arc',-33.5,(y+4)*BH,-20,4.5,'lgrey',{f:'lock',t:1.05,legs:4.8});Cy(-33.5,(y+.35)*BH,-20,2.1,.8,'saf');P(-33.5,(y+.9)*BH,-20,.8,.5,2.2,'ink')}
 /* certificats : un passeport dressé */
 {at0('pki');const B=build('pki',{x:-58,z:-27,w:16,d:13,fl:2,n:2,c:'white',c0:'white',tr:'lgrey',door:6,dc:'vert',roof:'white',roofH:17,base:'ink'}),y=B.top;fill(-58,-42,y,y+15,-24,-22,(a,k)=>((a===-58||a===-43)&&(k===y+14))?0:'vert');S('pki','tor',-50,(y+9)*BH,-21.7,3.7,'saf',{t:.3});S('pki','tor',-50,(y+9)*BH,-21.7,3.7,'saf',{t:.22,sx:.45});P(-50,(y+9)*BH,-21.75,7.4,.4,.4,'saf');for(const k of[-1,1])P(-50,(y+9+k*1.6)*BH,-21.75,6.2,.28,.36,'saf');for(const k of[0,1])P(-50,(y+3.6-k*1.2)*BH,-21.75,9-k*3,.6,.4,'saf');S('pki','box',-50,(y+2)*BH,-21.4,1,'cyan',{f:'scan',h:13.5,g:1,bx:[15.4,.28,.3]})}
 /* threat protection : un bouclier entre des pylônes */
 {at0('waf');const B=build('waf',{x:32,z:-30,w:20,d:15,fl:2,n:3,c:'ink',c0:'ink',tr:'cyan',door:8,dc:'saf',roof:'ink',roofH:17,in:'lgrey',base:'ink'}),y=B.top;[[1,7],[3,10],[5,13],[7,15],[10,16],[16,16]].reduce((k,[t,w])=>{for(;k<t;k++){fill(42-w/2,42+w/2,y+k,y+k+1,-24,-22,'ink');if(w>3)fill(42-w/2+1,42+w/2-1,y+k,y+k+1,-22,-21,'saf')}return k},0);for(const[k,w]of[[5,2],[6,4],[7,6],[8,8],[9,8],[10,8],[11,8]])P(42,(y+k+.5)*BH,-20.85,w,BH,.3,'ink');for(const[k,w]of[[7,2],[8,4],[9,4],[10,4]])P(42,(y+k+.5)*BH,-20.6,w,BH,.3,'cyan',1.2);
  for(const[x,z]of[[30,-31],[53,-31],[30,-15],[53,-15]]){P(x,15,z,1.6,25,1.6,'lgrey');P(x,28,z,2.2,1,2.2,'saf',1.6)}for(const z of[-31,-15])S('waf','box',41.5,10,z,1,'cyan',{f:'beam',bx:[21.5,.22,.22],g:1})}
 /* prison : une cage suspendue */
 {at0('prison');const B=build('prison',{x:45,z:-2,w:14,d:13,fl:2,n:2,c:'grey',c0:'grey',tr:'ink',door:5,dc:'ink',base:'ink',roof:'steel',roofH:10,in:'lgrey',blind:1}),y=B.top;fill(44,60,y+10,y+11,-3,11,'ink');for(let x=45.5;x<59;x+=1.6)for(const z of[-1.5,10.3])P(x,(y+5)*BH,z,.34,12,.34,'lgrey');for(let z=-1.5;z<10.5;z+=1.6)for(const x of[45.5,58.5])P(x,(y+5)*BH,z,.34,12,.34,'lgrey');fill(48,56,y+2,y+8,1,8,'ink');P(52,(y+5)*BH,8.1,4,2,.2,'saf',1.5);P(52,(y+9)*BH,4.5,.5,2.4,.5,'lgrey')}
 /* LLM : une conversation géante */
 {at0('llm');const B=build('llm',{x:-59,z:-4,w:19,d:15,fl:3,n:2,c:'glass',c0:'glass',tr:'white',door:4,dc:'violet',roof:'white',roofH:15,base:'ink'}),y=B.top;for(let k=0;k<3;k++)fill(-55-k,-49+k,y+k,y+k+1,-1,6,'white');const bul=(x0,x1,y0,y1,z0,z1,c)=>fill(x0,x1,y0,y1,z0,z1,(a,k)=>{const e=Math.min(a-x0,x1-1-a)+Math.min(k-y0,y1-1-k);return e<2?0:c});bul(-61,-40,y+3,y+13,-2,6,'white');bul(-47,-35,y+8,y+15,-8,-3,'ink');for(let i=0;i<3;i++){S('llm','sph',-56+i*5.5,(y+8)*BH,6.6,1.5,'saf',{f:'dot',i,g:1});S('llm','sph',-44+i*3,(y+11.6)*BH,-2.8,.8,'cyan',{f:'dot',i:i+1,g:1})}for(const k of[3,13])P(-50.5,(y+k)*BH,6.1,17,.3,.3,'violet',2)}
 /* biscuit : un biscuit croqué debout */
 {at0('biscuit');const B=build('biscuit',{x:20,z:31,w:17,d:11,fl:2,n:2,c:'white',c0:'white',tr:'lgrey',door:7,dc:'bisc',roof:'white',roofH:15,base:'ink'}),y=B.top;for(let k=0;k<14;k++)for(let a=-7;a<7;a++)if(Math.hypot(a+.5,k-6.5)<7.1&&Math.hypot(a-4.6,k-11.5)>3.6)fill(28+a,29+a,y+k,y+k+1,35,37,'bisc');for(const[a,k]of[[-4,4],[-2,9],[1,5],[-5,8],[3,3],[-1,2],[1.6,8],[-2.6,6]])S('biscuit','sph',28.5+a,(y+k+.5)*BH,37.1,.75,'nug',{});fill(20,37,8,9,42,44,'saf')}
 /* événements : une tour relais */
 {at0('events');const B=build('events',{x:-12,z:-51,w:10,d:10,fl:5,n:1,c:'glass',c0:'glass',tr:'white',door:3,dc:'teal',roof:'white',roofH:17,base:'ink'}),y=B.top;Cy(-7,(y+8)*BH,-46,.6,19,'lgrey');[[3,6],[7,4.5],[11,3]].forEach(([k,r],i)=>S('events','tor',-7,(y+k)*BH,-46,r,'saf',{flat:1,t:.42,f:'wave',i,g:.2}));S('events','sph',-7,(y+16.4)*BH,-46,1.2,'cyan',{g:1})}
 /* API management : un présentoir de capsules */
 {at0('apim');const B=build('apim',{x:-58,z:-52,w:28,d:14,fl:2,n:3,c:'white',c0:'white',tr:'coral',door:12,dc:'coral',roof:'white',roofH:14,base:'ink'}),y=B.top;let n=0;for(let r=0;r<3;r++)for(let i=0;i<4-r;i++){const x=-57+i*5.2+r*2.6,c=['coral','menthe','saf','glass'][n++%4];fill(Math.round(x),Math.round(x)+5,y+r*4,y+r*4+4,-48,-42,c);Cy(Math.round(x)+2.5,(y+r*4+2)*BH,-41.9,1.5,.3,'white',1.5708);Cy(Math.round(x)+2.5,(y+r*4+2)*BH,-41.75,1.1,.2,'dteal',1.5708,0,1)}word('API',-41,y,-40,'ink')}
 /* workflows : un schéma devenu bâtiment */
 {at0('flow');const B=build('flow',{x:0,z:-50,w:14,d:12,fl:2,n:2,c:'lgrey',c0:'lgrey',tr:'ink',door:5,dc:'saf',roof:'ink',roofH:16,base:'ink'}),y=B.top;fill(0,4,y+1,y+5,-46,-42,'saf');P(2,(y+.5)*BH,-44,.6,1.2,.6,'ink');S('flow','sph',7.2,(y+8)*BH,-44,2.4,'cyan',{f:'dot',i:1,g:.5});P(7.2,(y+3)*BH,-44,.5,8,.5,'ink');Cy(12,(y+13)*BH,-44,2.3,4,'white');P(12,(y+5.6)*BH,-44,.5,13,.5,'ink');for(const[x,k,w,h]of[[5.2,3,3,.5],[6.6,4.4,.5,3.6],[9.2,8,3.4,.5],[10.6,10,.5,5]])P(x,(y+k)*BH,-44,w,h,.5,'ink');S('flow','box',2,(y+3)*BH,-44,.9,'white',{f:'flow',g:1})}
 /* plugins : une pièce de puzzle */
 {at0('wasm');const B=build('wasm',{x:-39,z:0,w:12,d:11,fl:2,n:2,c:'white',c0:'white',tr:'violet',door:4,dc:'violet',roof:'white',roofH:12,base:'ink'}),y=B.top;S('wasm','puz',-33,(y+5.4)*BH,5,1,'violet',{f:'clip'});for(const x of[-38,-28])P(x,(y+5.5)*BH,2,.7,13,.7,'lgrey');P(-33,(y+11)*BH,2,10.7,.8,.8,'lgrey')}
 /* gitops : des plateaux qui se réalignent */
 {at0('git');const B=build('git',{x:28,z:-54,w:15,d:13,fl:2,n:2,c:'glass',c0:'glass',tr:'orange',door:6,dc:'orange',roof:'white',roofH:15,base:'ink'}),y=B.top;for(let k=0;k<4;k++){const o=[2,-2,2,0][k];fill(30,41,y+k*3,y+k*3+1,-52,-43,'glass');if(k<3)fill(28+o,43+o,y+k*3+1,y+k*3+3,-54,-41,k%2?'white':'orange')}S('git','box',35.5,(y+11)*BH,-47.5,1,'white',{f:'drift',bx:[15,2.4,13]});for(const[x,k]of[[33,14],[33,19],[38,19]])S('git','sph',x,(y+k)*BH,-47,1,'ink',{});P(33,(y+16.5)*BH,-47,.5,6,.5,'ink');P(38,(y+18)*BH,-47,.5,2.4,.5,'ink');P(35.5,(y+17)*BH,-47,5,.5,.5,'ink')}
 /* observabilité : un œil géant */
 {at0('obs');const B=build('obs',{x:27,z:-1,w:14,d:12,fl:2,n:2,c:'navy',c0:'navy',tr:'white',door:5,dc:'saf',roof:'navy',roofH:12,base:'ink'}),y=B.top;S('obs','tor',34,(y+1)*BH,5,5,'saf',{flat:1,t:.8});S('obs','eye',34,(y+5.6)*BH,5,5.6,'white',{f:'eye'})}
 /* otoroshictl : un phare terminal */
 {at0('ctl');const cx=-50,cz=41,fl=4;grp({key:'ctl',x:-57,z:34,w:14,d:14,top:36,cut:cz+1.6,lid:3+FH*fl});doors.ctl=[cx+OFS[0],50+OFS[1]];rooms.ctl=[];for(let y=2;y<3+FH*fl;y++){const r=6.6-y*.05;for(let a=-7;a<7;a++)for(let b=-7;b<7;b++){const q=Math.hypot(a+.5,b+.5);if(q<r&&(q>r-1.35||y===2||(y-2)%FH===0))set(cx+a,y,cz+b,q<=r-1.35?'tile':y<4?'ink':(y===11||y===12||y===20||y===21)?'saf':'white')}}
  for(let f=0;f<fl;f++)rooms.ctl.push({x0:cx-3.8+OFS[0],x1:cx+3.8+OFS[0],cx:cx+OFS[0],w:7.6,y:(3+FH*f)*BH,z0:cz-4.2+OFS[1],z1:cz+4+OFS[1],f});const y=3+FH*fl;for(let a=-8;a<8;a++)for(let b=-8;b<8;b++)if(Math.hypot(a+.5,b+.5)<7.4)set(cx+a,y,cz+b,'ink');P(cx,(y+1.8)*BH,cz,5,1.6,5,'lgrey');S('ctl','term',cx,(y+6.6)*BH,cz,1,'ink',{f:'term'});P(cx,5.6,cz+6.5,2.2,4.3,.3,'saf')}

 /* petites maisons */
 const svc=(x,z,w,d,n,c,f)=>{const B=build(0,{x,z,w,d,fl:1,c:'white',c0:'white',door:(w>>1)-1,dc:c,roof:'green',tr:c}),X=x+w/2,Z=z+d/2,Y=B.top*BH;f(X,Y,Z);GR[G].svc=n;small.push({n,p:[X+OFS[0],Y+10.5,Z+OFS[1]],b:B,id:G});shapes.push({id:G,t:'dome',p:[X+OFS[0],2.4,Z+OFS[1]],r:Math.max(w,d)*.86,c:'saf',o:{f:'dome'}})};
 at0('Commandes');svc(-38,31,9,9,'Commandes','coral',(X,Y,Z)=>{P(X,Y+2.1,Z,4.2,3,3,'coral');P(X,Y+4.2,Z,2,1.6,.5,'ink');P(X,Y+4,Z,1.1,1.4,.7,'glass')});
 at0('Paiement');svc(-27,32,8,8,'Paiement','cobalt',(X,Y,Z)=>{P(X,Y+2.6,Z,5.4,3.6,.6,'cobalt');P(X,Y+3.3,Z+.34,5.4,.8,.1,'ink');P(X-1.5,Y+2,Z+.36,1.2,.8,.1,'saf')});
 at0('Catalogue');svc(42,31,8,9,'Catalogue','menthe',(X,Y,Z)=>{for(let i=0;i<4;i++)P(X-1.8+i*1.2,Y+2+(i%2)*.3,Z,.9,3.6+(i%2)*.6,2.6,['menthe','coral','saf','violet'][i])});
 at0('Comptes');svc(52,32,7,8,'Comptes','violet',(X,Y,Z)=>{Cy(X,Y+1.4,Z,1.9,2.2,'violet');Cy(X,Y+3.6,Z,1.15,2,'bisc')});
 at0('Stock');svc(47,-55,10,9,'Stock','orange',(X,Y,Z)=>{crate(X-1.7,Y+.2,Z,2.6,'sand','orange');crate(X+1.5,Y+.2,Z+.4,2.4,'sand','orange');crate(X,Y+2.8,Z,2.2,'sand','orange')});
 ofs0();
 furnish(INFO,DET);
 /* infrastructure (infra-struct.js) : autoroutes, métro, collecteur ; positions absolues, toutes tirées de L */
 L&&infraStruct({P,Cy,grp,use:k=>{if(typeof k==='number'){G=k;return}const f=String(k).toLowerCase(),i=k?GR.findIndex(b=>(b.key??b.svc??'').toLowerCase()===f):-1;G=i<0?1:i}},L);
 /* assemblage en briques */
 const used=new Uint8Array(g.length),at=(x,y,z)=>ok(x,y,z)?g[ix(x,y,z)]:0,sm=(x,y,z,d)=>at(x,y,z)&&gid[ix(x,y,z)]===d,hid=(x,y,z)=>{const d=gid[ix(x,y,z)];return sm(x-1,y,z,d)&&sm(x+1,y,z,d)&&sm(x,y,z-1,d)&&sm(x,y,z+1,d)&&sm(x,y+1,z,d)&&(y===0||sm(x,y-1,z,d))};
 const fl=(i,y,z)=>{const B=GR[gid[i]];return B.cut!==undefined&&z+OZ+.5>B.cut&&y<B.lid?1:0};
 for(let y=0;y<GY;y++)for(let z=0;z<GZ;z++)for(let x=0;x<GX;x++){const i=ix(x,y,z),c=g[i];if(!c||used[i])continue;if(hid(x,y,z)){used[i]=1;continue}const id=gid[i],F=fl(i,y,z),S=PAL[c-1].s;
  const ax=(y+(S?(x>>2)+(z>>2):0))%2,free=(a,b)=>{const q=ix(a,y,b);return at(a,y,b)===c&&!used[q]&&gid[q]===id&&fl(q,y,b)===F&&!hid(a,y,b)};let m=1,M=[2,3,4,4,2][rnd(5)|0];if(S)M=8;while(m<M&&(ax?free(x,z+m):free(x+m,z)))m++;let w=1;if(S){/* dalles : jusqu'à 8 x 4 */while(w<4){let r=true;for(let k=0;k<m;k++)if(!(ax?free(x+w,z+k):free(x+k,z+w))){r=false;break}if(!r)break;w++}}else if(!sm(x,y+1,z,id)){let o2=true;for(let k=0;k<m;k++)if(!(ax?free(x+1,z+k):free(x+k,z+1)))o2=false;if(o2)w=2}
  const sx=ax?w:m,sz=ax?m:w;for(let a=0;a<sx;a++)for(let b=0;b<sz;b++)used[ix(x+a,y,z+b)]=1;const cc=PAL[c-1].c.clone().offsetHSL(0,0,rnd(-.018,.018)),T3=[id,Math.min(1,(y+.5)/(GR[id].top||6)),F];bricks.push([x+OX+sx/2,(y+.5)*BH,z+OZ+sz/2,sx,BH,sz,cc,0,...T3]);
  if(!S)for(let a=0;a<sx;a++)for(let b=0;b<sz;b++)if(!at(x+a,y+1,z+b))studs.push([x+a+OX+.5,(y+1)*BH+.1,z+b+OZ+.5,cc,...T3])}
 /* occlusion ambiante grossière : moyenne 2x2x2 puis flou de rayon 1 par axe, texture AOD fois plus petite */
 const CX=GX/AOD,CZ=GZ/AOD,CY=GY/AOD,k8=1/(AOD*AOD*AOD);let a=new Float32Array(CX*CZ*CY);
 for(let y=0;y<GY;y++){const cy=(y/AOD)|0;for(let z=0;z<GZ;z++){const rb=GX*(z+GZ*y),cb=CX*(((z/AOD)|0)+CZ*cy);for(let x=0;x<GX;x++)if(g[rb+x])a[cb+((x/AOD)|0)]+=k8}}
 g=gid=null;
 const pass=(st,n,r)=>{const b=new Float32Array(a.length),s=[1,CX,CX*CZ][st],k=2*r+1,outer=a.length/n/s;for(let o=0;o<outer;o++)for(let q=0;q<s;q++){const base=o*s*n+q;let t=0;const v=p=>p<0?(st===2?1:0):p>=n?0:a[base+p*s];for(let p=-r;p<=r;p++)t+=v(p);for(let p=0;p<n;p++){b[base+p*s]=t/k;t+=v(p+r+1)-v(p-r)}}a=b};pass(0,CX,1);pass(1,CZ,1);pass(2,CY,1);
 const u8=new Uint8Array(a.length);for(let i=0;i<u8.length;i++)u8[i]=Math.min(255,a[i]*255+.5)|0;
 const t=new T.Data3DTexture(u8,CX,CZ,CY);t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
