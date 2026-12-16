import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {city,GX,GY,GZ,OX,OZ,BH,GR,bricks,parts,wedges,cyls,arcs,studs,small,smoke,rooms,doors,col,isles,shapes} from './city.js';
import {initUI} from './ui.js';import {uiLayout} from './layout-ui.js';
import * as LY from './layout.js';const PUB=LY.PUB;
import {createExitGame,adaptLayout,SHORTNAME,TH,BAD as BADX,hex} from './exits-game.js';import {lookGeos} from './exits-looks.js';import {retext} from './exits-game.js';import infra from './infra.js';import {createTycoon} from './tycoon-app.js';import {buildL} from './infra-layout.js';
import {createControls} from './controls.js';
import {createNavbar} from './navbar.js';
import {createLessons} from './lessons.js';
import {createLessonCard} from './lessons-card.js';
import {INFO,ORDER} from './data.js';import {DET,ADDS} from './det.js';
import solG from './soldier.glb';import robG from './robot.glb';import solP from './soldier.png';import robP from './robot.png';import logoS from './logo.svg';import f1 from './dela.woff2';import f2 from './zen.woff2';import f3 from './zen5.woff2';
const $=i=>document.getElementById(i),cv=$('c'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},E=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,R0=(a,b)=>a+Math.random()*(b-a),pickOf=a=>a[Math.random()*a.length|0];
const INFRA_L=buildL(),aoT=city(INFO,DET,INFRA_L),NG=GR.length,gi={};GR.forEach((b,i)=>{if(b.key)gi[b.key]=i});
const R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.08;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,8,3300),bg=new T.Color();scene.background=bg;scene.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
const key=new T.DirectionalLight('#fff0d8',2.55);key.position.set(90+LY.SHADOW.c[0],150,122+LY.SHADOW.c[2]);key.target.position.set(...LY.SHADOW.c);scene.add(key.target);key.castShadow=true;key.shadow.mapSize.set(4096,4096);Object.assign(key.shadow.camera,{left:LY.SHADOW.x[0],right:LY.SHADOW.x[1],top:LY.SHADOW.y[1],bottom:LY.SHADOW.y[0],near:10,far:560});key.shadow.bias=-.0005;key.shadow.normalBias=.2;key.shadow.radius=3;scene.add(key);
/* groupes : progression (uB) et ouverture (uC) de chaque bâtiment, lues par les shaders dans une texture 256x1 (RG utile) */
const MAXG=256,uB=new Float32Array(MAXG),uC=new Float32Array(MAXG),gD=new Float32Array(MAXG*4),gT=new T.DataTexture(gD,MAXG,1,T.RGBAFormat,T.FloatType);gT.minFilter=gT.magFilter=T.NearestFilter;gT.needsUpdate=true;const U={ao:{value:aoT},night:{value:0},t:{value:0},g:{value:gT},f:{value:-1},al:{value:0},waf:{value:1}};
/* ---------- plastique : biseaux, joints, occlusion, montage brique par brique ---------- */
const BUILD=`vec3 transformed=vec3(position);vec2 gv=texelFetch(uG,ivec2(int(bd.x+.5),0),0).xy;float bP=gv.x,bC=bd.z>1.5?1.-smoothstep(.15,.8,gv.y):bd.z*gv.y;float bK=clamp((bP*1.32-bd.y-fract(bd.w)*.06)/.26,0.,1.);float bE=1.-pow(1.-bK,3.);transformed*=smoothstep(0.,.3,bK)*(1.-bC);`;
const PROJ=`vec4 mvPosition=vec4(transformed,1.);mvPosition=instanceMatrix*mvPosition;mvPosition.y+=(1.-bE)*(10.+14.*fract(bd.w*7.3));vec4 wP=modelMatrix*mvPosition;mvPosition=viewMatrix*wP;gl_Position=projectionMatrix*mvPosition;`;
const VH=`attribute vec4 bd;uniform sampler2D uG;\n`;
const AOF=`precision highp sampler3D;uniform float uAll;uniform sampler3D uAO;uniform float uN;varying vec3 vW,vWN;float aoAt(vec3 p){return texture(uAO,(p-vec3(${OX}.,0.,${OZ}.)).xzy/vec3(${GX}.,${GZ}.,${(GY*BH).toFixed(1)})).r;}\n`;
const AOA=(o='')=>`float oc=aoAt(vW+vWN*1.)*.6+aoAt(vW+vWN*2.6)*.4;float ao=clamp(1.22-oc*1.25,.22,1.);${o}reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.35);`;
const inst=(o={},bevel=1)=>{const m=new T.MeshStandardMaterial({roughness:.34,...o});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uAO:U.ao,uN:U.night,uG:U.g,uF:U.f,uAll:U.al});
 s.vertexShader=VH+'uniform float uF;varying float vF;varying vec3 vW,vWN;'+(bevel?'attribute vec3 sz;varying vec3 vL,vS,vLN;attribute float gl;varying float vG;':'')+'\n'+s.vertexShader.replace('#include <begin_vertex>',BUILD).replace('#include <project_vertex>',PROJ+`vec3 wn=objectNormal;mat3 iq=mat3(instanceMatrix);wn/=vec3(dot(iq[0],iq[0]),dot(iq[1],iq[1]),dot(iq[2],iq[2]));vW=wP.xyz;vWN=normalize(iq*wn);vF=abs(bd.x-uF)<.5?1.:0.;${bevel?'vL=position*sz;vS=sz*.5;vLN=normal;vG=gl;':''}`);
 s.fragmentShader=AOF+'varying float vF;'+(bevel?'varying vec3 vL,vS,vLN;varying float vG;':'')+'\n'+s.fragmentShader
 .replace('#include <normal_fragment_maps>',bevel?`{vec3 e=vS-abs(vL);float px=max(length(fwidth(vL)),.0001);float bw=.085;vec3 k=smoothstep(bw,0.,e)*(1.-step(.5,abs(vLN)));float fade=clamp(bw/px,0.,1.);vec3 dl=normalize(vLN+k*sign(vL)*.75*fade);vec3 ax=dl-vLN;vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition);vec3 a=dFdx(vL),b=dFdy(vL);float aa=dot(a,a),bb=dot(b,b),ab=dot(a,b),dt=aa*bb-ab*ab;if(dt>1e-12){vec3 t2=ax-vLN*dot(ax,vLN);float p=dot(t2,a),q=dot(t2,b);normal=normalize(normal+((p*bb-q*ab)*vx+(q*aa-p*ab)*vy)/dt);}
  vec3 gg=(1.-smoothstep(.0,.035+px*.6,e))*(1.-step(.5,abs(vLN)));diffuseColor.rgb*=1.-.42*max(gg.x,max(gg.y,gg.z))*clamp(.09/px,.12,1.);}`:'#include <normal_fragment_maps>')
 .replace('#include <aomap_fragment>',AOA('ao=mix(ao,max(ao,.8),vF*.8);ao=mix(1.,ao,uAll);'))
 .replace('#include <emissivemap_fragment>',bevel?`totalEmissiveRadiance+=mix(vec3(1.,.62,.2),diffuseColor.rgb*1.4,vF)*vG*max(uN*1.15,vF*.42);`:'')};m.customProgramCacheKey=()=>'i'+bevel;return m};
const dep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dep.onBeforeCompile=s=>{Object.assign(s.uniforms,{uG:U.g});s.vertexShader=VH+s.vertexShader.replace('#include <begin_vertex>',BUILD).replace('#include <project_vertex>',PROJ)};
/* pièces simples (enseignes, barques) */
const plain=(o={})=>{const m=new T.MeshStandardMaterial({roughness:.4,...o});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uAO:U.ao,uN:U.night});s.vertexShader='varying vec3 vW,vWN;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 ww=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nww=instanceMatrix*ww;\n#endif\nvW=(modelMatrix*ww).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');s.fragmentShader=AOF+s.fragmentShader.replace('#include <aomap_fragment>',AOA())};m.customProgramCacheKey=()=>'plain';return m};
const O=new T.Object3D(),mk=(geo,list,mat,f,cast=1)=>{const n=list.length,m=new T.InstancedMesh(geo,mat,n),sz=new Float32Array(n*3),gl=new Float32Array(n),bd=new Float32Array(n*4);list.forEach((b,i)=>{const r=f(b,O);O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i,r.c);sz.set(r.s??[1,1,1],i*3);gl[i]=r.g??0;bd.set([r.b[0],r.b[1],r.b[2],Math.random()],i*4)});geo.setAttribute('sz',new T.InstancedBufferAttribute(sz,3));geo.setAttribute('gl',new T.InstancedBufferAttribute(gl,1));geo.setAttribute('bd',new T.InstancedBufferAttribute(bd,4));m.castShadow=!!cast;m.receiveShadow=true;m.customDepthMaterial=dep;m.frustumCulled=false;scene.add(m);return m};
const fineM={},rough=l=>l.filter(b=>b.at(-1)!==2),byId=l=>{const o={};l.forEach(b=>{if(b.at(-1)===2)(o[b.at(-3)]??=[]).push(b)});return o};
const bxf=k=>(b,o)=>{o.rotation.set(0,0,0);o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[5]);return{c:b[6],s:[b[3]*k,b[4]*k,b[5]*k],g:b[7],b:b.slice(8)}},cyf=(b,o)=>{o.rotation.set(b[6],0,b[7]);o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[3]);return{c:b[5],s:[9,9,9],g:b[8],b:b.slice(9)}};
{const a=byId(parts),c=byId(cyls);for(const i in a)fineM[i]=[mk(new T.BoxGeometry(1,1,1),a[i],inst(),bxf(4)),mk(new T.CylinderGeometry(1,1,1,18,1),c[i]??[],inst(),cyf)]}
mk(new T.BoxGeometry(1,1,1),bricks.concat(rough(parts)),inst(),(b,o)=>{o.rotation.set(0,0,0);o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[5]);return{c:b[6],s:[b[3],b[4],b[5]],g:b[7],b:b.slice(8)}});
const studM=mk(new T.CylinderGeometry(.3,.3,.2,6,1,true),studs,inst({},0),(b,o)=>{o.scale.set(1,1,1);o.position.set(b[0],b[1],b[2]);return{c:b[3],b:b.slice(4)}},0);
{const w=new T.BufferGeometry(),v=[-.5,0,.5,.5,0,.5,.5,1,-.5,-.5,0,.5,.5,1,-.5,-.5,1,-.5,.5,0,.5,.5,0,-.5,.5,1,-.5,-.5,0,.5,-.5,1,-.5,-.5,0,-.5,-.5,0,-.5,-.5,1,-.5,.5,1,-.5,-.5,0,-.5,.5,1,-.5,.5,0,-.5,-.5,0,.5,-.5,0,-.5,.5,0,-.5,-.5,0,.5,.5,0,-.5,.5,0,.5];w.setAttribute('position',new T.Float32BufferAttribute(v,3));w.computeVertexNormals();mk(w,wedges,inst(),(b,o)=>{o.rotation.set(0,b[6]*Math.PI/2,0);o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[5]);return{c:b[7],s:[b[3],b[4]*2.2,b[5]*3],b:b.slice(8)}})}
mk(new T.CylinderGeometry(1,1,1,24,1),rough(cyls),inst(),(b,o)=>{o.rotation.set(b[6],0,b[7]);o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[3]);return{c:b[5],s:[9,9,9],g:b[8],b:b.slice(9)}});
mk(new T.TorusGeometry(1.12,.2,5,10,Math.PI),arcs,inst({},0),(b,o)=>{o.rotation.set(0,b[3]*Math.PI/2,0);o.position.set(b[0],b[2],b[1]);o.scale.set(1,.85,1);return{c:col(b[4]),b:b.slice(5)}});
/* eau, socle, fond */
const CZ=OZ+GZ/2,wat=new T.Mesh(new T.PlaneGeometry(GX,GZ),new T.MeshStandardMaterial({color:'#2a9db0',roughness:.12,envMapIntensity:1.1}));wat.rotation.x=-Math.PI/2;wat.position.set(0,1.05,CZ);wat.receiveShadow=true;scene.add(wat);
let now=0;const rip=Array.from({length:8},()=>new T.Vector3(0,0,-99));let ri=0;const splash=(x,z)=>rip[ri++%8].set(x,z,now);
wat.material.onBeforeCompile=s=>{Object.assign(s.uniforms,{uAO:U.ao,uT:U.t,rip:{value:rip}});s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=`precision highp sampler3D;uniform sampler3D uAO;uniform float uT;uniform vec3 rip[8];varying vec3 vW;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}\n`+s.fragmentShader.replace('#include <normal_fragment_maps>',`float oc=texture(uAO,(vec3(vW.x,2.,vW.z)-vec3(${OX}.,0.,${OZ}.)).xzy/vec3(${GX}.,${GZ}.,${(GY*BH).toFixed(1)})).r;vec2 p=vW.xz;float n1=ns(p*.55+uT*.5)+ns(p*.8-uT*.4+9.);float n2=ns(p*.55+vec2(.3,0.)+uT*.5)+ns(p*.8+vec2(.3,0.)-uT*.4+9.);float cr=0.;for(int i=0;i<8;i++){float q=uT-rip[i].z;if(q>0.&&q<3.){float e=distance(p,rip[i].xy)-q*3.2;cr+=exp(-e*e*9.)*exp(-q*1.1);}}normal=normalize(normal+vec3((n2-n1)*.5,(n1-1.)*.07,0.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.22,.3),clamp(oc*1.1,0.,.8));diffuseColor.rgb+=smoothstep(1.5,1.56,n1)*.13*(1.-oc)+cr*.8;`)};
{const m=plain({color:'#2e3031'}),z0=OZ,z1=OZ+GZ;for(const[x,z,w,d,h]of[[0,z1+.75,GX+3,1.5,2.4],[0,z0-.75,GX+3,1.5,2.4],[GX/2+.75,CZ,1.5,GZ,2.4],[-GX/2-.75,CZ,1.5,GZ,2.4],[0,CZ,GX,GZ,.5]]){const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,h/2-.6,z);b.castShadow=b.receiveShadow=true;scene.add(b)}const f=new T.Mesh(new T.PlaneGeometry(2600,2600),new T.ShadowMaterial({opacity:.26}));f.rotation.x=-Math.PI/2;f.position.y=-.62;f.receiveShadow=true;scene.add(f)}
const pls=LY.LIGHTS.map(([x,y,z])=>{const l=new T.PointLight('#ffae4a',0,38,1.5);l.position.set(x,y,z);scene.add(l);return l}),inL=new T.PointLight('#fff1d6',0,60,1.1);scene.add(inL);
/* ---------- personnages Kenney (CC0), animations précalculées dans une texture ---------- */
const buf=u=>u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength),PH=3.7;let jailed=0,logoTex;
const pix=async u=>{const i=await createImageBitmap(new Blob([u],{type:'image/png'})),c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height);return(a,b)=>{const p=((cl(b,0,.999)*c.height|0)*c.width+(cl(a,0,.999)*c.width|0))*4;return[d.data[p],d.data[p+1],d.data[p+2]]}};
async function bake(glb,png,clips,robot){
 const G=await new GLTFLoader().parseAsync(buf(glb),''),px=await pix(png),mx=new T.AnimationMixer(G.scene),ms=[];G.scene.traverse(o=>{if(o.isMesh)ms.push(o)});const A=n=>G.animations.find(a=>a.name===n),bone=n=>G.scene.getObjectByName(n);
 let nv=0;const I=[],cls=[],hd=[];for(const m of ms){const p=m.geometry.attributes.position,uv=m.geometry.attributes.uv,id=m.geometry.index;for(let i=0;i<id.count;i++)I.push(id.getX(i)+nv);for(let i=0;i<p.count;i++){const[r,g,b]=px(uv.getX(i),uv.getY(i)),head=/head/.test(m.name);let c;
   if(robot)c=b<90&&r<100?5:b>g+25?1:(r>180&&b<110)?0:4;else{c=b<90&&r<100?5:r>200&&g<115?2:b>r?(head?3:1):g/r<.655?6:0}cls.push(c);hd.push(head?1:0)}nv+=p.count}
 const fr=[],at={};let nf=0;const v=new T.Vector3(),torso=[];
 const shot=()=>{G.scene.updateMatrixWorld(true);const a=new Float32Array(nv*3);let k=0;for(const m of ms){const p=m.geometry.attributes.position;if(m.isSkinnedMesh)m.skeleton.update();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(m.isSkinnedMesh)m.applyBoneTransform(i,v);v.applyMatrix4(m.matrixWorld);a.set([v.x,v.y,v.z],k);k+=3}}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setIndex(I);g.computeVertexNormals();fr.push([a,g.attributes.normal.array]);torso.push(bone('torso').matrixWorld.clone());nf++};
 for(const[n,src,k,hold]of clips){at[n]=[nf,k];let q;if(hold){mx.stopAllAction();mx.clipAction(A(hold)).reset().play();mx.setTime(0);q=['arm-left','arm-right'].map(b=>[bone(b),bone(b).quaternion.clone()])}mx.stopAllAction();const c=A(src);mx.clipAction(c).reset().play();for(let i=0;i<k;i++){mx.setTime(c.duration*i/k);q?.forEach(([b,w])=>b.quaternion.copy(w));shot()}}
 const tex=new Float32Array(nv*nf*2*4);fr.forEach(([p,n],f)=>{for(let i=0;i<nv;i++){tex.set([p[i*3],p[i*3+1],p[i*3+2],1],(f*2*nv+i)*4);tex.set([n[i*3],n[i*3+1],n[i*3+2],0],((f*2+1)*nv+i)*4)}});const t=new T.DataTexture(tex,nv,nf*2,T.RGBAFormat,T.FloatType);t.needsUpdate=true;
 return{t,I,cls,hd,nv,at,torso,rest:fr[0]}}
class Crowd{constructor(B,n,keep,calmF){this.B=B;this.n=n;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(B.rest[0].slice(),3));g.setAttribute('normal',new T.BufferAttribute(B.rest[1].slice(),3));g.setAttribute('cls',new T.Float32BufferAttribute(calmF?B.cls.map((c,i)=>c===6&&B.hd[i]?0:c):B.cls,1));const I=[];for(let i=0;i<B.I.length;i+=3)if(keep([B.I[i],B.I[i+1],B.I[i+2]]))I.push(B.I[i],B.I[i+1],B.I[i+2]);g.setIndex(I);
  this.fr=new T.InstancedBufferAttribute(new Float32Array(n*3),3);this.cs=['cSkin','cTop','cAcc','cHair'].map(k=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*3),3);g.setAttribute(k,a);return a});g.setAttribute('fr',this.fr);
  const m=new T.MeshStandardMaterial({roughness:.55});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{vat:{value:B.t},uAO:U.ao,uN:U.night});s.vertexShader=`uniform sampler2D vat;attribute vec3 fr,cSkin,cTop,cAcc,cHair;attribute float cls;varying vec3 vC;varying vec3 vW,vWN;vec3 V(float f,float o){return texelFetch(vat,ivec2(gl_VertexID,int(f)*2+int(o)),0).xyz;}\n`+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(mix(V(fr.x,1.),V(fr.y,1.),fr.z));').replace('#include <begin_vertex>','vec3 transformed=mix(V(fr.x,0.),V(fr.y,0.),fr.z);vC=cls<.5?cSkin:cls<1.5?cTop:cls<2.5?cAcc:cls<3.5?cHair:cls<4.5?vec3(.85):cls<5.5?vec3(.03):cHair*.8;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(instanceMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(instanceMatrix)*objectNormal);');s.fragmentShader='varying vec3 vC;'+AOF+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vC;').replace('#include <aomap_fragment>',AOA('ao=max(ao,.6);'))};
  this.m=new T.InstancedMesh(g,m,n);this.m.frustumCulled=false;this.m.receiveShadow=true;scene.add(this.m)}
 color(i,c){this.cs.forEach((a,k)=>{a.setXYZ(i,c[k].r,c[k].g,c[k].b);a.needsUpdate=true})}
 put(i,M,clip,ph){const[a,k]=this.B.at[clip]??this.B.at.walk,f=((ph%1)+1)%1*k,f0=Math.floor(f);this.fr.setXYZ(i,a+f0,a+(f0+1)%k,f-f0);this.m.setMatrixAt(i,M);return a+f0}
 done(){this.fr.needsUpdate=this.m.instanceMatrix.needsUpdate=true}}
const C3=a=>a.map(c=>new T.Color(c)),SK=C3(['#f2c39a','#c98d5e','#8a5a3a','#f6d9b8']),TOP=C3(['#f7f3ea','#2d8c8c','#eda394','#33608f','#86ad4c','#a796c4','#d9776f']),HA=C3(['#3a2a20','#7a4a28','#d9a441','#1f1f22','#9a3d22','#c9c5bb']),INK=new T.Color('#202224'),SAF=new T.Color('#f8af02'),RED=new T.Color('#e2371c'),VIO=new T.Color('#5b3a86');
/* ---------- rues ---------- */
const ND=LY.ND,ED=LY.EDGES;
const NK=Object.keys(ND),AD={};NK.forEach(k=>AD[k]=[]);ED.forEach(([a,b,h])=>{AD[a].push([b,h]);AD[b].push([a,h])});
const DN={};ORDER.forEach(k=>{if(LY.DN[k])DN[k]=LY.DN[k]});const DK=Object.keys(DN),NODEKEY={};for(const k in DN)NODEKEY[DN[k]]=k;
const V3=(k,y=2.4)=>new T.Vector3(ND[k][0],y,ND[k][1]),dist=(a,b)=>Math.hypot(ND[a][0]-ND[b][0],ND[a][1]-ND[b][1]);
/* plus court chemin : un Dijkstra par destination, mis en cache (table du nœud suivant) */
const NXT={};const route=(a,b)=>{if(a===b)return[a];let T=NXT[b];if(!T){const D={[b]:0},N={},Q=new Set([b]);while(Q.size){let u=null;for(const k of Q)if(u===null||D[k]<D[u])u=k;Q.delete(u);for(const[v]of AD[u]){const d=D[u]+dist(u,v);if(D[v]===undefined||d<D[v]){D[v]=d;N[v]=u;Q.add(v)}}}T=NXT[b]=N}if(T[a]===undefined)return[a];const o=[a];while(o[o.length-1]!==b)o.push(T[o[o.length-1]]);return o};
/* ponts : le profil dépend de la plage du canal [axe x ?, début, fin] portée par l'arête */
const seg=(pts,a,b)=>{const h=AD[a].find(e=>e[0]===b)?.[1];if(h){const p=V3(a),q=V3(b);for(let i=1;i<=14;i++){const t=i/14,w=p.clone().lerp(q,t),u=cl(((h[0]?w.x:w.z)-h[1])/(h[2]-h[1]));w.y=2.4+Math.sin(u*Math.PI)*3*BH;pts.push(w)}}else pts.push(V3(b))};
const poly=ns=>{const p=[V3(ns[0])];for(let i=1;i<ns.length;i++)seg(p,ns[i-1],ns[i]);return p};
const meas=p=>{const d=[0];for(let i=1;i<p.length;i++)d.push(d[i-1]+p[i].distanceTo(p[i-1]));return{p,d,L:d.at(-1)}};
const along=(r,s,o)=>{let i=1;while(i<r.d.length-1&&r.d[i]<s)i++;const A=r.p[i-1],B=r.p[i]??A,t=cl((s-r.d[i-1])/((r.d[i]??1)-r.d[i-1]||1));o.lerpVectors(A,B,t);return Math.atan2(B.x-A.x,B.z-A.z)};
/* ---------- population ---------- */
let BASE=84;const NADM=6,NP=160,PAT=44,PAT0=12,folk=[],BAD=BADX,NB=TH.length*2,AUTO=TH.length,IC=TH.map(t=>new T.Color(hex(t.look.color??'#ffffff'))),XL=adaptLayout(LY);
let cit,grd,rob,items={},decal,tagsB=[];const tmp=new T.Vector3(),M4=new T.Matrix4(),M5=new T.Matrix4();
const on={llm:1,waf:1,biscuit:1,events:1,apim:1,wasm:1,ban:0},built=k=>uB[gi[k]]>.95,okD=()=>DK.filter(k=>built(k)&&k!=='prison'&&!LY.ADMIN.includes(k));
const OUT=LY.OUT;const trip=(w,from,to)=>{const e=pickOf(LY.START);w.ns=from==='p0'?[...route('p0',e),...route(e,to).slice(1)]:to==='p0'?[...route(from,e),...route(e,'p0').slice(1)]:route(from,to);w.r=meas(poly(w.ns));w.s=0;w.to=to};
const newCit=w=>{const D=okD();if(!D.length){w.hide=1;return}w.hide=0;trip(w,'p0',DN[pickOf(D)]);w.s=-R0(0,w.surge?10:70);w.v=R0(2.6,4)*(w.surge?1.4:1);w.o=R0(-1.9,1.9);w.st='go';if(w.surge&&w.i%2){trip(w,'p0','g');w.s=-R0(0,10);w.over=1}};
const sees=k=>XG.sees(k);
const newBad=(w,i)=>{w.kind=i%TH.length;if(!XG.can(w.kind)){w.hide=1;return}w.miss=0;w.idle=0;w.st='roam';w.xs=null;w.hide=0;w.o=R0(-1,1);w.v=R0(2.4,3.2);w.age=0;const D=okD();if(D.length<3){w.hide=1;return}trip(w,'p0',DN[pickOf(D)]);XG.route(w);w.s=-R0(0,w.auto?40:1)};
function people(){
 const skinOf=b=>[pickOf(SK),pickOf(TOP),pickOf(TOP),pickOf(HA)];
 for(let i=0;i<NP;i++){const w={t:'cit',i,ph:Math.random()*9,c:skinOf(),k:i%4===0?'':'parcel',ic:pickOf(TOP)};cit.color(i,w.c);w.hide=1;w.off=i>=BASE;folk.push(w)}
 {let ri=0;for(let i=0;i<NB;i++){const k=i%TH.length,t=TH[k].look,c=[t.top,t.acc,t.hair].map(v=>new T.Color(hex(v??'ink')));const w={t:'bad',i:t.rob?ri++:NP+i,ph:Math.random()*9};if(!t.rob)cit.color(w.i,t.legit?skinOf():[pickOf(SK),c[0],c[1],c[2]]);else rob.color(w.i,[c[0],c[1],c[1],c[1]]);w.auto=i<AUTO;w.kind=k;w.hide=1;w.idle=!w.auto;w.st='roam';folk.push(w)}}
 let g=0;const GU=[SK[0],INK,SAF,INK];for(let i=0;i<PAT;i++){const w={t:'pat',i:g,ph:Math.random()*9,st:'walk',o:R0(-.8,.8),v:3.2,at:pickOf(NK.filter(k=>!OUT.includes(k)))};grd.color(g++,[pickOf(SK),...GU.slice(1)]);w.off=i>=PAT0;if(w.off)w.hide=1;else seat(w,XL.posts[i]);folk.push(w)}
 /* un agent devant chaque porte, deux à l'intérieur des pièces */
 for(const k of ORDER){const[x,z]=doors[k];for(const s of k==='porte'?[-1,1]:[1]){grd.color(g,[pickOf(SK),...GU.slice(1)]);folk.push({t:'post',i:g++,k,ph:Math.random()*9,p:new T.Vector3(k==='porte'?s*4.7:x+3,2.4,z+(k==='porte'?0:.2)),a:0,clip:'idle'})}}
 const mid=GR.findIndex(o=>o.mur);for(const[x,z,gw]of LY.ADMIN_GATES)for(const s of[-1,1]){grd.color(g,[pickOf(SK),...GU.slice(1)]);folk.push({t:'post',i:g++,gid:mid,ph:Math.random()*9,p:new T.Vector3(x+s*(gw/2-1.6),2.4,z+4),a:0,clip:'idle'})}
 for(const q of isles)if(q.kind==='db')for(const s of[-1,1]){grd.color(g,[pickOf(SK),...GU.slice(1)]);folk.push({t:'post',i:g++,gid:q.id,ph:Math.random()*9,p:new T.Vector3(q.c[0]+s*1.6,2.4,q.c[2]+8-1.2),a:0,clip:'idle'})}
 let c=NP+NB;for(let i=0;i<24;i++){cit.color(c,skinOf());folk.push({t:'fer',i:c++,f:i/4|0,dx:(i%2?1:-1)*.95,dz:((i%4)<2?1:-1)*1.5,ph:Math.random()*9})}
 for(let i=0;i<30;i++){const gd=i%5===4;if(gd)grd.color(g,[pickOf(SK),...GU.slice(1)]);else cit.color(c,skinOf());folk.push({t:'in',n:i,i:gd?g++:c++,s:gd?'grd':'cit',ph:Math.random()*9,sc:.5,p:new T.Vector3(0,-50,0),a:0,clip:'idle'})}
 for(let i=0;i<8;i++){cit.color(c,skinOf());const K=KIO[i/2|0];folk.push({t:'post',i:c++,s:'cit',k:'apim',ph:Math.random()*9,p:new T.Vector3(K[0]+(i%2?1.4:-.9),2.4,K[1]+3+(i%2)*1.5),a:3.14,clip:'work'})}
 /* les administrateurs ne sortent pas de la zone Administration (rangée nord) */
 for(let i=0;i<NADM;i++){cit.color(c,[pickOf(SK),INK,pickOf(TOP),pickOf(HA)]);const w={t:'adm',i:c++,ph:Math.random()*9,o:R0(-1,1),v:2.3,st:'walk'};const A=LY.ADMIN.map(k=>DN[k]);trip(w,A[i%A.length],A[(i+2)%A.length]);w.s=R0(0,w.r.L);folk.push(w)}
 for(let i=0;i<6;i++){rob.color(6+i,[new T.Color('#35cfe8'),new T.Color('#7b61ff'),new T.Color('#7b61ff'),new T.Color('#f7f3ea')]);const w={t:'ai',i:6+i,ph:Math.random()*9,o:R0(-1,1),v:2.6,at:pickOf(LY.HUBS),st:'walk'};trip(w,w.at,pickOf(NK.filter(k=>!OUT.includes(k))));folk.push(w)}}
const staff=key=>{const R2=rooms[key]??[];folk.forEach(w=>{if(w.t!=='in')return;const r=R2[w.n/5|0],m=w.n%5;w.k=r?key:null;w.wk=null;w.cell=0;if(!r){w.p.set(0,-50,0);return}const F=r.fx,q=(x,z)=>new T.Vector3(F.x+x*F.s,F.y+.05,F.z+z*F.s);w.sc=.46;
  if(r.jail===1&&m<4){w.p=q(-F.W/2+2.2+m*(F.W-4.4)/3,2.4+(m%2)*1.1);w.a=R0(-.5,.5);w.clip='idle';w.cell=m+1}
  else if(m===0){w.p=q(-F.W/2+2.4,F.D-2.7);w.a=3.14;w.clip='work'}else if(m===1){w.wk=[q(-F.W/2+1.4,6.4),q(F.W/2-3.6,6.4)];w.v=1.15}else if(m===2){w.wk=[q(F.W/2-1.4,12.3),q(-F.W/2+1.6,12.3)];w.v=.95}else if(m===3){w.p=q(1.9,6.9);w.a=.5;w.clip='work'}else{w.p=q(-2.1,11.5);w.a=2.6;w.clip='idle'}})};
const KIO=LY.KIO;
const seat=(w,p)=>{w.home=p[0];w.hx=p[1];w.at=p[0];w.st='stand';w.pos=V3(p[0])},nextPat=w=>{w.st='stand'};
const nearNode=p=>{let b='g',m=1e9;for(const k of NK){const d=Math.hypot(ND[k][0]-p.x,ND[k][1]-p.z);if(d<m){m=d;b=k}}return b};
const from=(w,p,to)=>{const a=nearNode(p),ns=route(a,to),q=poly(ns);if(q.length>1&&q[1].distanceTo(p)<q[1].distanceTo(q[0]))q.shift();q.unshift(p.clone());w.r=meas(q);w.s=0;w.to=to};
const LAND=LY.LAND,dry=(x,z,m)=>LAND.some(([a,b,c,d])=>x>a-m&&x<b+m&&z>c-m&&z<d+m);
const plouf=p=>{for(let R=4;R<60;R+=1.5){const s=Math.random()*6.28;for(let i=0;i<20;i++){const t=s+i*.314,x=p.x+Math.cos(t)*R,z=p.z+Math.sin(t)*R;if(Math.abs(x)<236&&z>-112&&z<172&&!dry(x,z,1.8))return new T.Vector3(x,-1.1,z)}}return new T.Vector3(-70,-1.1,-33)};
const PO=new T.Vector3();
function crowd(dt){
 const bad0=folk.filter(w=>w.t==='bad'&&!w.hide).length,n={};for(const k in items)n[k]=0;let dn=0;
 const item=(k,w,x,y,z,a,c)=>{const m=items[k];if(!m||n[k]>=m.count0)return;O.position.set(x+Math.sin(a)*1.15,y+1.15,z+Math.cos(a)*1.15);O.rotation.set(0,a,0);O.scale.setScalar(w.sc??1);O.updateMatrix();m.setMatrixAt(n[k],O.matrix);if(c)m.setColorAt(n[k],c);n[k]++};
 for(const w of folk){let a=0,clip='walk',sc=PH*(w.sc??1),ph=w.ph,C=w.s&&typeof w.s==='string'?w.s:null;
  if(w.t==='fer'){const F=fer[w.f];PO.set(0,-50,0);if(F&&F.vis>.5){const s=Math.sin(F.a),c=Math.cos(F.a);PO.set(F.x+w.dx*c+w.dz*s,1.75+F.y,F.z-w.dx*s+w.dz*c);a=F.a;sc*=.9}else sc=0;clip='idle';ph=now*.5+w.ph}else if(w.t==='post'||w.t==='in'){PO.copy(w.p);a=w.a;clip=w.clip;if(w.wk){const L=w.wk[0].distanceTo(w.wk[1]),u=((now*w.v+w.ph*3)/L)%2,v=u<1?u:2-u,e=cl(v*1.1-.05);PO.lerpVectors(w.wk[0],w.wk[1],e);const ta=Math.atan2((w.wk[1].x-w.wk[0].x)*(u<1?1:-1),0);w.la=(w.la??ta)+(ta-(w.la??ta))*Math.min(1,dt*7);a=w.la;clip=u<1?'carry':'walk'}ph=w.wk?now*1.15+w.ph:now*.45+w.ph;const b=w.k===null?0:uB[w.gid??gi[w.k]];sc*=ss(.92,1,b);if(w.t==='in')sc*=w.k&&U.f.value===gi[w.k]?uC[gi[w.k]]*(w.cell&&w.cell>jailed?0:1):0}
  else if(w.hide){sc=0;PO.set(0,-50,0);if(w.t==='ai')C='rob';if(w.unban&&now>w.unban){w.unban=0;w.idle=!w.auto}if(!w.off&&!w.idle&&Math.random()<dt*.35&&(w.t!=='bad'||bad0<8))w.t==='cit'?newCit(w):w.t==='bad'&&newBad(w,w.kind)}
  else if(w.t==='cit'){if(w.st==='in'){w.wait-=dt;sc=0;if(w.wait<0){const D=okD(),f=w.to;const to=Math.random()<.45?'p0':DN[pickOf(D)];if(to===f){w.wait=1}else{trip(w,f,to);w.st='go'}}along(w.r,w.r.L,PO)}else{w.s+=w.v*dt;a=along(w.r,Math.max(0,w.s),PO);const e=ss(0,4,w.s)*(1-ss(w.r.L-4,w.r.L,w.s));PO.x+=Math.cos(a)*w.o*e;PO.z-=Math.sin(a)*w.o*e;(w.pos??=new T.Vector3()).copy(PO);sc*=w.s<0?0:ss(0,1.5,w.s)*(1-ss(w.r.L-1.2,w.r.L,w.s));clip=w.k?'carry':'walk';ph=w.ph+now*w.v*.4;if(w.s>w.r.L){if(w.over){w.over=0;stat('ref');if(mode!=='intro')infra.emit('porte','ref');trip(w,'g','p0');w.surge=0;w.off=w.i>=BASE}else if(w.to==='p0'){if(w.off||w.surge){w.surge=0;w.off=w.i>=BASE;w.hide=1}else newCit(w)}else{w.st='in';w.wait=R0(2,7);stat('ok');if(mode!=='intro')infra.emit(NODEKEY[w.to]??'porte','ok')}}}}
  else if(w.t==='ai'){if(!built('llm')){sc=0;PO.set(0,-50,0)}else{w.s+=w.v*dt;a=along(w.r,w.s,PO);const e=ss(0,4,w.s)*(1-ss(w.r.L-4,w.r.L,w.s));PO.x+=Math.cos(a)*w.o*e;PO.z-=Math.sin(a)*w.o*e;ph=now*1.1+w.ph;if(w.s>w.r.L){w.at=w.to;trip(w,w.at,pickOf(NK.filter(k=>!OUT.includes(k)&&k!==w.at)))}w.pos=(w.pos??new T.Vector3()).copy(PO)}C='rob'}
  else if(w.t==='adm'){if(!LY.ADMIN.some(built)){sc=0;PO.set(0,-50,0)}else{w.s+=w.v*dt;a=along(w.r,w.s,PO);const e=ss(0,4,w.s)*(1-ss(w.r.L-4,w.r.L,w.s));PO.x+=Math.cos(a)*w.o*e;PO.z-=Math.sin(a)*w.o*e;ph=now*1.2+w.ph;if(w.s>w.r.L){w.at=w.to;const D=LY.ADMIN.filter(built).map(k=>DN[k]).filter(n=>n!==w.at);if(D.length)trip(w,w.at,pickOf(D))}w.pos=(w.pos??new T.Vector3()).copy(PO)}}
  else if(w.t==='pat'){if(w.st==='walk'){w.s+=w.v*dt;a=along(w.r,w.s,PO);const e=ss(0,4,w.s)*(1-ss(w.r.L-4,w.r.L,w.s));PO.x+=Math.cos(a)*w.o*e;PO.z-=Math.sin(a)*w.o*e;ph=now*1.25+w.ph;if(w.s>w.r.L){w.at=w.to;nextPat(w)}}
   else if(w.st==='stand'){PO.set(ND[w.home][0]+w.hx,2.4,ND[w.home][1]+.6);a=.4;clip='idle';ph=now*.4+w.ph}
   w.pos=(w.pos??new T.Vector3()).copy(PO)}
  else if(w.t==='bad'&&w.st==='exit'){const A=w.xs.actor;PO.copy(A.pos);a=A.rot.y;w.tum=0;w.pos=(w.pos??new T.Vector3()).copy(PO);clip=w.xs.clip;ph=now*(clip==='run'?2.2:.45)+w.ph;if(TH[w.kind].look.rob)C='rob';if(w.xs.state==='over'){XG.finish(w);sc=0}}
  else if(w.t==='bad'){w.tum=0;w.s+=(w.st==='roam'?w.v:0)*dt;a=along(w.r,Math.max(0,w.s),PO);const e=ss(0,4,w.s)*(1-ss(w.r.L-4,w.r.L,w.s));PO.x+=Math.cos(a)*w.o*e;PO.z-=Math.sin(a)*w.o*e;w.pos=(w.pos??new T.Vector3()).copy(PO);if(w.s<0)sc=0;ph=w.ph+now*w.v*.4;clip=w.st==='check'?'idle':'carry';
   if(w.st==='roam')XG.roam(w,PO,a);else if(w.st==='check')XG.check(w,dt);
   if(TH[w.kind].look.rob)C='rob'
  }
  C??=w.t==='pat'||w.t==='post'?'grd':'cit';if(foc&&foc!=='porte'&&w.t!=='in'&&(room>=0||PO.z>(GR[gi[foc]].z+GR[gi[foc]].d-.5)&&Math.abs(PO.x-GR[gi[foc]].x-GR[gi[foc]].w/2)<GR[gi[foc]].w/2+6))sc=0;const B={cit,grd,rob}[C];O.position.copy(PO);O.rotation.set(w.tum||0,a,0);O.scale.setScalar(Math.max(sc,.0001));if(w.st==='exit')XG.apply(w,O,sc);O.updateMatrix();M4.copy(O.matrix);const f=B.put(w.i,M4,C==='rob'?(clip==='idle'?'idle':'walk'):clip,ph);
  if(C==='grd'&&sc>.5){M5.multiplyMatrices(M4,grd.B.torso[f]);decal.setMatrixAt(dn++,M5)}
  if(sc>1){const s=w.sc;if(w.t==='cit'){if(w.k&&!(w.i%5===2&&built('biscuit')))item('parcel',{sc:1},PO.x,PO.y,PO.z,a,w.ic);if(w.i%5===2&&built('biscuit'))item('bisc',{sc:1},PO.x,PO.y,PO.z,a);if(w.i%6===0&&built('llm'))item('bub',{sc:1},PO.x-Math.sin(a)*1.15,PO.y+2.9+Math.sin(now*2+w.i)*.12,PO.z-Math.cos(a)*1.15,.45)}if(w.t==='bad'&&!TH[w.kind].look.rob&&(w.st==='roam'||w.st==='check')){item(BAD[w.kind][1],{sc:1},PO.x,PO.y+(w.kind===3?.1:0),PO.z,a,IC[w.kind])}}
  if(w.t==='bad'){const q=tagsB[w.q??=tagsB.findIndex(t=>!t.own&&t.kind===w.kind)];if(q){q.own=w;q.on=(w.st==='check'||w.st==='exit'||fol===w)&&sc>1;q.position.set(PO.x,PO.y+3.6,PO.z)}}
  w.spc=sc}
 for(const k in items){items[k].count=n[k];items[k].instanceMatrix.needsUpdate=true;if(items[k].instanceColor)items[k].instanceColor.needsUpdate=true}decal.count=dn;decal.instanceMatrix.needsUpdate=true;cit.done();grd.done();rob.done()}
/* ---------- barques, oiseaux, fumée ---------- */
const puff=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({color:'#fffaf0',roughness:1}),smoke.length*8);puff.frustumCulled=false;scene.add(puff);
function ambient(dt){smoke.forEach((s,k)=>{for(let i=0;i<8;i++){const p=(now*.16+i/8+k*.3)%1;O.position.set(s[0]+p*3+Math.sin(i+now)*.3,s[1]+p*9,s[2]);O.rotation.set(0,0,0);O.scale.setScalar((.3+p*1.2)*(1-ss(.65,1,p))*ss(.95,1,uB[s[3]]));O.updateMatrix();puff.setMatrixAt(k*8+i,O.matrix)}});puff.instanceMatrix.needsUpdate=true}
/* ---------- enseignes ---------- */
const tube=[],TUBC=[],signs=[],own=(o,k,f)=>{o.userData={k,s:o.scale.x,f};signs.push(o);scene.add(o)};
async function props(){
 const L=new Image();L.src='data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(logoS.replace('<svg ','<svg width="896" height="877" '))));await L.decode();
 const lc=document.createElement('canvas');lc.width=lc.height=512;const x=lc.getContext('2d');x.fillStyle='#f8af02';x.beginPath();x.roundRect(6,6,500,500,70);x.fill();x.drawImage(L,40,46,432,423);logoTex=new T.CanvasTexture(lc);logoTex.colorSpace=T.SRGBColorSpace;logoTex.anisotropy=8;logoTex.generateMipmaps=true;
 const lm=new T.MeshStandardMaterial({map:logoTex,transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2}),pan=(w,p,ry,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,w),lm);m.position.set(...p);m.rotation.y=ry;own(m,k)};
 pan(4,[0,15*BH+.1,45.58+48],0,'porte');const V4=(x,y,z)=>new T.Vector3(x,y,z),PM={};
 for(const q of shapes){const k=q.k??q.id,o=q.o,gl=o.g?{emissive:col(q.c),emissiveIntensity:o.g*.75}:{},m=PM[q.c+(o.g??0)]??=plain({color:col(q.c),roughness:.3,...gl}),g=new T.Group(),add=(G,M=m,x=0,y=0,z=0)=>{const e=new T.Mesh(G,M);e.position.set(x,y,z);e.castShadow=q.t!=='dome'&&!o.g;g.add(e);return e};
  if(q.t==='sph')add(new T.SphereGeometry(q.r,28,18));
  if(q.t==='tor'){const e=add(new T.TorusGeometry(q.r,o.t??.3,12,56));if(o.flat)e.rotation.x=Math.PI/2;if(o.sx)e.scale.x=o.sx}
  if(q.t==='box')add(new T.BoxGeometry(...(o.bx??[q.r,q.r,q.r])));
  if(q.t==='arc'){add(new T.TorusGeometry(q.r,o.t,14,40,Math.PI));for(const s of[-1,1])add(new T.CylinderGeometry(o.t,o.t,o.legs,18),m,s*q.r,-o.legs/2)}
  if(q.t==='puz'){const s=new T.Shape(),n=(x,y,X,Y,d)=>{const mx=(x+X)/2,my=(y+Y)/2,dx=X-x,dy=Y-y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;s.lineTo(mx-ux*1.1,my-uy*1.1);const c=[mx+uy*d*1.5,my-ux*d*1.5],a0=Math.atan2(my-uy*1.1-c[1],mx-ux*1.1-c[0]);for(let i=1;i<=14;i++){const t=a0+(d>0?1:-1)*i/15*4.65;s.lineTo(c[0]+Math.cos(t)*1.55,c[1]+Math.sin(t)*1.55)}s.lineTo(mx+ux*1.1,my+uy*1.1);s.lineTo(X,Y)};s.moveTo(-4.2,-4.2);s.lineTo(4.2,-4.2);n(4.2,-4.2,4.2,4.2,-1);n(4.2,4.2,-4.2,4.2,1);s.lineTo(-4.2,-4.2);add(new T.ExtrudeGeometry(s,{depth:1.7,bevelEnabled:true,bevelSize:.16,bevelThickness:.16,bevelSegments:2}).translate(0,0,-.85))}
  if(q.t==='eye'){add(new T.SphereGeometry(q.r,40,28));const I=add(new T.SphereGeometry(q.r*1.015,40,20,0,6.29,0,.52),plain({color:col('cyan'),emissive:col('cyan'),emissiveIntensity:.35}));I.rotation.x=Math.PI/2;const p=add(new T.SphereGeometry(q.r*1.03,32,14,0,6.29,0,.25),plain({color:'#16181a',roughness:.1}));p.rotation.x=Math.PI/2;add(new T.SphereGeometry(.6,14,10),plain({color:'#fff',emissive:'#fff',emissiveIntensity:.6}),1.3,1.5,q.r*.97)}
  if(q.t==='term'){const B=add(new T.BoxGeometry(11,8.6,8));const cy=plain({color:col('cyan'),emissive:col('cyan'),emissiveIntensity:.9});for(const s of[1,-1])for(const[x,y,w,h,rz]of[[-2.6,1,2.8,.7,-.6],[-2.6,-.75,2.8,.7,.6],[1.4,-1.9,3.2,.75,0]]){const e=add(new T.BoxGeometry(w,h,.25),cy,x*s,y,4.06*s);e.rotation.z=rz*s;if(rz===0)e.userData.cur=1}add(new T.BoxGeometry(11.6,.6,8.6),plain({color:col('saf')}),0,4.5)}
  if(q.t==='dome'){const M=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:U.t,n:U.night,w:U.waf},vertexShader:'varying vec3 p,nn,v;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);nn=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 p,nn,v;uniform float t,n,w;void main(){float f=pow(1.-abs(dot(normalize(nn),normalize(v))),2.2);float a=atan(p.x,p.z)/6.2832*18.,h=p.y*.9;float g=max(smoothstep(.93,1.,abs(fract(a)*2.-1.)),smoothstep(.93,1.,abs(fract(h)*2.-1.)));float q=smoothstep(.9,1.,sin(p.y*.8-t*1.6));vec3 c=mix(vec3(1.,.8,.25),vec3(1.,.97,.8),g*.6+q*.5);c=mix(c,vec3(.2,.82,.92),w*(.25+g*.7+q*.5));gl_FragColor=vec4(c,.12+f*.5+g*(.2+w*.3)+q*(.1+w*.35)+n*.08);}'});add(new T.SphereGeometry(q.r,40,20,0,6.29,0,Math.PI/2),M).scale.y=1.72;const R=add(new T.TorusGeometry(q.r,.22,8,56),plain({color:col('saf'),emissive:col('saf'),emissiveIntensity:.4}));R.rotation.x=Math.PI/2}
  g.position.set(...q.p);own(g,k,o.f);g.userData.o=o;g.userData.p=q.p}
 /* tube LLM vers MCP */
 {const g=new T.Group(),pts=LY.TUBE.map(p=>V4(...p));for(let q=1;q<pts.length;q++){const a=pts[q-1],b=pts[q],L=a.distanceTo(b),m=new T.Mesh(new T.CylinderGeometry(.85,.85,L,20,1,true),new T.MeshStandardMaterial({color:'#a9f1fa',transparent:true,opacity:.42,roughness:.05,side:T.DoubleSide,depthWrite:false}));m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V4(0,1,0),b.clone().sub(a).normalize());g.add(m);const n=Math.round(L/3.6);for(let i=0;i<=n;i++){const r=new T.Mesh(new T.TorusGeometry(.9,.13,8,24),plain({color:'#2e3031'}));r.position.copy(a).lerp(b,i/n);r.quaternion.setFromUnitVectors(V4(0,0,1),b.clone().sub(a).normalize());g.add(r)}}own(g,'mcp');tube.push(...pts);TUBC.length=0;let acc=0;TUBC.push(0);for(let q=1;q<pts.length;q++)TUBC.push(acc+=pts[q].distanceTo(pts[q-1]))}
 PUB.forEach(([x,z,w,h,y])=>{const g=new T.Group(),f=new T.Mesh(new T.BoxGeometry(w+.8,h+.8,.5),plain({color:'#2e3031'})),s=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:ptx,toneMapped:false}));s.position.z=.3;f.castShadow=true;g.add(f,s);g.position.set(x,y+h/2,z);g.rotation.y=.5;scene.add(g);pubs.push(g)});
 const box=(w,h,d)=>new T.BoxGeometry(w,h,d),merge=gs=>{const p=[],n=[];gs.forEach(g=>{g=g.index?g.toNonIndexed():g;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g};
 const I=(g,c,n)=>{const m=new T.InstancedMesh(g,plain(c?{color:c}:{}),n);m.count0=n;m.frustumCulled=false;scene.add(m);return m};
 for(const[k,[g,c,n]]of Object.entries(lookGeos(T)))items[k]=I(g,c,n);items.parcel=I(box(1,.9,.9),0,NP);items.key=I(merge([new T.TorusGeometry(.42,.14,8,16).translate(0,.75,0),box(.2,1.5,.2).translate(0,-.35,0),box(.5,.18,.2).translate(.3,-.95,0),box(.4,.18,.2).translate(.25,-.6,0)]),'#b9b7b0',9);items.pass=I(merge([box(1.1,1.5,.14).rotateX(-.4),box(.5,.5,.06).translate(0,.2,.12).rotateX(-.4)]),'#d8321a',9);items.bomb=I(merge([new T.SphereGeometry(.62,16,12),new T.CylinderGeometry(.16,.16,.3,10).translate(0,.68,0),new T.CylinderGeometry(.05,.05,.5,6).rotateZ(-.5).translate(.12,.98,0)]),'#1c1d1f',9);items.bisc=I(merge([new T.CylinderGeometry(.75,.75,.24,18).rotateX(Math.PI/2),...[[.3,.2],[-.25,.3],[-.1,-.3],[.35,-.25]].map(([x,y])=>new T.SphereGeometry(.13,8,6).translate(x,y,.13))]),'#d9964a',30);items.bub=I(merge([box(1.9,1.15,.3),box(.4,.4,.3).rotateZ(.78).translate(-.4,-.6,0),...[-.5,0,.5].map(x=>new T.SphereGeometry(.15,8,6).translate(x,0,.2))]),'#f7f3ea',30);items.mask=I(merge([box(1.4,1,.2),box(1,.12,.1).translate(0,.2,.14),box(1,.12,.1).translate(0,-.1,.14)]),'#a796c4',9);
 const dg=merge([new T.PlaneGeometry(.17,.17).rotateX(-.12).translate(0,.105,.128),new T.PlaneGeometry(.24,.24).rotateY(Math.PI).translate(0,.1,-.14)]);dg.setAttribute('uv',new T.Float32BufferAttribute([...Array(2)].flatMap(()=>[0,1,0,0,1,1,0,0,1,0,1,1]),2));decal=new T.InstancedMesh(dg,lm,300);decal.frustumCulled=false;decal.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(decal);
 const B=await bake(solG,solP,[['idle','idle',8],['walk','walk',14],['run','sprint',12],['carry','walk',14,'holding-both'],['work','interact-right',12]]),Rb=await bake(robG,robP,[['idle','idle',8],['walk','walk',12]],1);
 const inW=Object.values(rooms).flat().length;cit=new Crowd(B,NP+NB+24+24+8+NADM,t=>!t.every(i=>B.cls[i]===2&&B.hd[i])&&!t.some(i=>B.hd[i]&&B.rest[0][i*3+1]>.715),1);grd=new Crowd(B,PAT+28+8+8,()=>true);rob=new Crowd(Rb,12,()=>true)}
/* ---------- étiquettes ---------- */
const tag=(n,st)=>{const c=document.createElement('canvas'),x=c.getContext('2d'),F=st==='b'?'64px Dela':'84px Dela';x.font=F;const w=Math.ceil(x.measureText(n).width+(st==='b'?64:76)),h=st==='b'?112:150;c.width=w;c.height=h+30;const[bgc,fg]={n:['#2e3031','#fffaf0'],r:['#fffaf0','#2e3031'],b:['#f8af02','#2e3031']}[st];x.fillStyle=bgc;x.fillRect(0,0,w,h);x.beginPath();x.moveTo(w/2-22,h-1);x.lineTo(w/2+22,h-1);x.lineTo(w/2,h+28);x.fill();x.fillStyle=fg;x.textAlign='center';x.font=F;x.fillText(n,w/2,st==='b'?80:106);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false,toneMapped:false,opacity:0}));s.center.set(.5,0);s.userData={w,h:h+30};s.renderOrder={n:10,b:15,r:20}[st];scene.add(s);return s};
let names=[],rtags={},svcT=[];const TP={porte:24.5,mcp:38,cles:29,pki:37,waf:38,prison:33,llm:43,biscuit:36,events:57,apim:33,flow:37,wasm:31,git:38,obs:31,ctl:44};
/* ---------- caméra ---------- */
const C={t:new T.Vector3(0,12,0),az:.6,el:.5,d:400,v:0},F0={t:new T.Vector3()},T1={t:new T.Vector3()};let k=1,dur=1,asp=1,uAz=0,uEl=0,zoom=1,tS=0,mode='intro',foc=null,hov='',night=0,hf=-1,shad=9;
const tan=Math.tan(12*Math.PI/180),wide=()=>({t:new T.Vector3(asp<1?0:LY.VIEW.wide.t[0],0,asp<1?8:LY.VIEW.wide.t[2]),az:.42,el:.64,d:asp<1?500/(2*tan*asp):Math.max(LY.VIEW.wide.d,620/(2*tan*asp)),v:0});
const aim=(w,t=1.6)=>{Object.assign(F0,{az:C.az,el:C.el,d:C.d,v:C.v});F0.t.copy(C.t);while(w.az-C.az>Math.PI)w.az-=2*Math.PI;while(w.az-C.az<-Math.PI)w.az+=2*Math.PI;Object.assign(T1,{az:w.az,el:w.el,d:w.d,v:w.v});T1.t.copy(w.t);k=0;dur=calm?.01:t;uAz=uEl=0;zoom=1;spin=zt=0;tS=now};
let fol=null,peek=null,hands=false,lastDr=0,spin=0,zt=0,room=-1;const view={az:.4,el:.6,d:500},touched=()=>{if(!hands&&mode==='free'&&!foc){hands=true;uAz+=lastDr;setTimeout(()=>document.body.classList.add('moved'),4000)}};
/* bornes en distance réelle : on peut toujours reculer jusqu'à voir toute la ville, d'où qu'on parte */
const limitZoom=z=>foc?cl(z,.1,1.3):cl(z,45/C.d,wide().d*1.3/C.d);
const moveCam=dt=>{if(spin){const q=spin*Math.min(1,dt*6);uAz+=q;spin-=q;if(Math.abs(spin)<.01)spin=0}if(zt){const q=Math.pow(zt,Math.min(1,dt*6));zoom=limitZoom(zoom*q);zt/=q;if(Math.abs(zt-1)<.02)zt=0}if(!KD.size||foc)return;touched();fol=null;const v=innerHeight*.5*dt,g=c=>KD.has(c)?1:0;const x=g('KeyD')+g('ArrowRight')-g('KeyA')-g('ArrowLeft'),y=g('KeyS')+g('ArrowDown')-g('KeyW')-g('ArrowUp');if(x||y)pan(-x*v,-y*v);uAz+=(g('KeyQ')-g('KeyE'))*dt*1.4};
const endFol=P=>{fol=null;if(P&&!foc){peek=now+6;U.f.value=gi.prison;staff('prison');show('prison');const b=GR[gi.prison];GR.forEach((o,i)=>{if(i>1&&!o.isle&&o!==b&&o.z>b.z+b.d-2&&Math.abs(o.x+o.w/2-(b.x+b.w/2))<24){goal[i]=0;spd[i]=1.6}});goal[1]=0;spd[1]=2;const v=inside('prison');aim({...v,v:0,d:v.d*(asp<1?1:1.1)},1.5)}else setTimeout(()=>{if(!fol&&!foc&&mode==='free')aim(wide(),2)},1600)};
const inside=key=>{if(key==='porte'){const w=wide();return{...w,t:new T.Vector3(0,4,45),d:(asp<1?230:240)/(2*tan*asp*(asp<1?1:.5)),el:.5,v:1}}const b=GR[gi[key]],h=key==='porte'?26:b.lid===99?16*BH:b.lid*BH,pw=asp<1?1:.5,ph=asp<1?.46:1;const d=Math.max((h*1.2+3)/(2*tan*ph),(b.w*1.22+3)/(2*tan*asp*pw));return{t:new T.Vector3(b.x+b.w/2,h/2+1.6,b.z+b.d/2),az:key==='porte'?.35:.2,el:key==='porte'?.25:.17,d:d+b.d/2,v:1}};
const near=key=>{const b=GR[gi[key]],h=TP[key];if(key==='llm'&&asp>=1)return{t:new T.Vector3(...LY.VIEW.llmWide.t),az:.42,el:.5,d:LY.VIEW.llmWide.d,v:0};return{t:new T.Vector3(b.x+b.w/2,h*.46,b.z+b.d/2),az:.5,el:.42,d:Math.max(h,b.w*1.15)*3.5*(asp<1?Math.max(1,.8/asp):1)+20,v:0}};
/* ---------- construction progressive ---------- */
const goal=new Float32Array(MAXG),spd=new Float32Array(MAXG).fill(.55);let step=-2,stepT=0;
const base=i=>{const b=GR[i];if(b.key)return b.key==='prison'?on.waf&&on.ban:b.key==='mcp'?on.llm:on[b.key]??1;if(b.kind==='llm')return on.llm;return 1},setG=s=>{for(let i=0;i<NG;i++){goal[i]=base(i);if(s)spd[i]=s}};
const cap=(a,b,c)=>{$('cap').classList.toggle('on',!!a);if(a){$('capn').textContent=a;$('capr').textContent=b;$('capt').textContent=c}};
function startIntro(){LS.stop();closeP(true);document.body.classList.remove('play');for(const k in on)on[k]=k==='ban'?0:1;sync();fol=peek=null;mode='intro';uB.fill(0);goal.fill(0);uC.fill(0);spd.fill(.5);step=-1;stepT=0;goal[0]=1;folk.forEach(w=>{if(w.t==='cit'||w.t==='bad'){w.hide=1;w.st=w.t==='bad'?'roam':w.st}});$('skip').hidden=false;aim({...wide(),el:.6},.01);cap('La ville Otoroshi','Votre gateway, en miniature','Chaque bâtiment est une brique de la plateforme. Les habitants sont vos requêtes.')}
function endIntro(){infra.reveal();mode='free';step=99;setG(.5);document.body.classList.add('play');$('skip').hidden=true;cap();aim(wide(),2.4)}
function intro(dt){stepT+=dt;if(step===-1){if(stepT>3.4){next()}}else if(step<ORDER.length){if(stepT>(calm?3:4.6))next()}}
function next(){step++;stepT=0;if(step>=ORDER.length){endIntro();return}const key=ORDER[step];goal[gi[key]]=1;spd[gi[key]]=.5;if(step===1)goal[1]=1;GR.forEach((b,i)=>{if((key==='porte'&&b.mur)||(key==='cles'&&(b.kind==='be'||b.svc))||(key==='ctl'&&b.kind==='db')||(key==='llm'&&b.kind==='llm')||(key==='obs'&&b.kind==='exp')||(key==='cles'&&b.infra==='A1')||(key==='prison'&&b.infra==='A2')||(key==='obs'&&b.infra==='coll'))goal[i]=1});GR.forEach((b,i)=>{});aim(near(key),1.7);const[n,r,t]=INFO[key];cap(n,r,t)}
/* ---------- fiche façon jeu ---------- */
const elP=$('panel');function open(key){if(mode==='intro'){setG();$('skip').hidden=true;cap()}mode='focus';if(foc)setG();fol=null;peek=null;foc=key;document.body.classList.remove('play');hf=-1;const[n,r,,d,u,L]=INFO[key],b=GR[gi[key]];$('pn').textContent=n;$('pr').textContent=r;$('pd').textContent=d;$('pl').innerHTML='';room=-1;$('det').hidden=true;$('lst').hidden=false;staff(key);show(key);L.forEach(([a,t],i)=>{const e=document.createElement('button');e.type='button';e.id='f'+i;const h=document.createElement('b'),s=document.createElement('span');h.textContent=a;s.textContent=t;e.append(h,s);e.onmouseenter=e.onfocus=()=>hf=i;e.onmouseleave=e.onblur=()=>hf=-1;e.onclick=()=>openRoom(i);$('pl').append(e)});$('pg').href=u;$('pg').textContent=u.includes('github.io')?'Ouvrir la documentation':'Voir sur GitHub';$('jl').hidden=key!=='prison';$('jail').textContent=jailed;
 elP.classList.add('on');elP.inert=false;$('pb').scrollTop=0;
 /* on escamote ce qui cache la façade */
 GR.forEach((o,i)=>{if(i<2||o===b||o.isle)return;const dx=Math.abs((o.x+o.w/2)-(b.x+b.w/2)),front=o.z+o.d>b.z+b.d;if(front&&dx<(o.w+b.w)/2+16)goal[i]=0,spd[i]=1.6;else goal[i]=base(i)});goal[1]=0;spd[1]=2;GR.forEach((o,i)=>{if((o.mur||o.key==='porte')&&key!=='porte'){goal[i]=0;spd[i]=2}});rooms[key]&&(rtags[key]??=rooms[key].map(r=>{const s=tag(r.t,'r');s.position.set(r.cx,r.y+3.55,r.z1-1);return s}));U.f.value=gi[key];aim(inside(key),1.7)}
function closeP(q){elP.classList.remove('on');elP.inert=true;foc=null;if(mode==='focus'){mode='free';}if(!q){setG(1.1);document.body.classList.add('play');aim(wide(),1.8)}}
const turn=d=>{const i=ORDER.indexOf(foc);let j=i;do j=(j+d+ORDER.length)%ORDER.length;while(!base(gi[ORDER[j]]));open(ORDER[j])};
$('px').onclick=()=>closeP();$('pa').onclick=()=>turn(-1);$('pz').onclick=()=>turn(1);$('skip').onclick=()=>endIntro();
/* ---------- panneaux publicitaires ---------- */
const pc=document.createElement('canvas');pc.width=1024;pc.height=512;const pxx=pc.getContext('2d'),ptx=new T.CanvasTexture(pc);ptx.colorSpace=T.SRGBColorSpace;ptx.anisotropy=8;const pubs=[];
const paint=(a,b,st)=>{const x=pxx,[bgc,fg,ac]={r:['#2e3031','#f8af02','#f8af02'],s:['#f8af02','#2e3031','#2e3031'],k:['#2e3031','#fffaf0','#f8af02'],g:['#fffaf0','#2e3031','#f8af02']}[st];x.fillStyle=bgc;x.fillRect(0,0,1024,512);x.fillStyle=ac;x.fillRect(0,0,1024,26);x.fillRect(0,486,1024,26);x.fillStyle=fg;x.textAlign='center';
 let s=112;const wrap=(t,m)=>{const L=[];let l='';for(const w of t.split(' ')){if(l&&x.measureText(l+' '+w).width>m){L.push(l);l=w}else l=l?l+' '+w:w}L.push(l);return L};let L;do{x.font=s+'px Dela';L=wrap(a,920);s-=6}while((L.length>2||L.some(l=>x.measureText(l).width>940))&&s>50);s+=6;x.font='700 60px Zen';const M=wrap(b,900),H=L.length*s*1.08+26+M.length*70;let y=256-H/2+s*.8;x.font=s+'px Dela';L.forEach(l=>{x.fillText(l,512,y);y+=s*1.08});y+=2;x.font='700 60px Zen';M.forEach(l=>{x.fillText(l,512,y-s*.35);y+=70});ptx.needsUpdate=true};
const ADS=()=>{const L=[['Présentez votre clé','Aucun accès sans clé d’API valide.','s'],['Vitesse limitée','Respectez vos quotas : débit, jour et mois.','k'],['Passeport exigé','mTLS en vigueur sur cette route.','s']];if(on.waf)L.unshift(['Rue contrôlée','Threat Protection inspecte chaque requête.','k'],['Souriez','Règles OWASP actives, en entrée comme en sortie.','r'],['Robots filtrés','Preuve de travail demandée aux visiteurs suspects.','k']);else L.push(['Services protégés','Commandes, paiement, stock : à l’abri derrière Otoroshi.','s'],['Plusieurs entrées','Web, mobile, partenaires : les mêmes règles.','s']),L.unshift(['Zone non protégée','Threat Protection est retirée. Le contenu n’est plus inspecté.','r']);if(on.llm)L.push(['Prompts surveillés','Garde-fous actifs vers tous les fournisseurs.','s']);if(on.biscuit)L.push(['Biscuits acceptés','Jetons vérifiés à chaque porte.','g']);if(on.events)L.push(['Dernières nouvelles','Kafka et MQTT desservis par Otoroshi.','g']);if(on.apim)L.push(['Abonnez-vous','Vos clés sur le portail développeur.','g']);return L};
let adI=0,adT=0;function panel(dt){adT-=dt;if(adT<0){const L=ADS();paint(...L[adI++%L.length]);adT=6}const b=foc&&foc!=='porte'?0:ss(.9,1,uB[1]);pubs.forEach(m=>m.scale.setScalar(Math.max(.0001,b)))}
const say=(a,b,st)=>{if(mode==='intro'||LS?.active)return;paint(a,b,st);adT=5;const e=$('news');e.textContent=a+'. '+b;e.className='on '+st;clearTimeout(say.t);say.t=setTimeout(()=>e.className='',5200)};
const caught=Array(TH.length).fill(0),ST={ok:0,ref:0,miss:0},stat=k=>{if(mode==='intro')return;ST[k]++};
const INFRA_G=id=>{const c=TH[id].control.id.split('.')[0];return{cles:'cles',pki:'pki',waf:'waf',llm:'llm',biscuit:'biscuit'}[c]??'porte'};
const XG_MAX=Math.min(PAT-PAT0,XL.nodeSlots.length*2);
const XG=createExitGame({T,scene,cam,calm,ND,built:k=>built(k),say,stat,caught,L:XL,len:ns=>meas(poly(ns)).L,now:()=>now,ban:()=>built('prison'),sees:c=>LS.sees(c)??TY.sees(c),onMiss:w=>{const s=tagsB[w.q];if(s)s.boom=3;if(LS.active)w.idle=1;settle(w)},onDone:(w,ban)=>{if(mode!=='intro')infra.emit(INFRA_G(w.kind),'sus');if(ban){jailed++}settle(w)}});
/* en leçon, la caméra reste là où l'action s'est produite */
const settle=w=>{
 LS.resolved(w);

 if(fol!==w)return;

 if(LS.active)fol=null;
 else endFol(0);
};
/* ---------- connexions vivantes ---------- */
const isl=[],fam=[],ent=[],fer=[],alive=k=>isl.filter(q=>q.kind===k&&q.cut<now&&uB[q.id]>.95&&(k!=='llm'||built('llm')));
const GEO=gs=>{const p=[],n=[],c=[];gs.forEach(([g,k])=>{g=g.index?g.toNonIndexed():g;const q=new T.Color(k);p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)c.push(q.r,q.g,q.b)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g};
const bx=(w,h,d,x=0,y=0,z=0)=>new T.BoxGeometry(w,h,d).translate(x,y,z),cyl=(r,R2,h,x=0,y=0,z=0,ax)=>{const g=new T.CylinderGeometry(r,R2,h,16);if(ax==='z')g.rotateX(Math.PI/2);return g.translate(x,y,z)},sph=(r,x=0,y=0,z=0,s=[1,1,1])=>new T.SphereGeometry(r,16,12).scale(...s).translate(x,y,z);
const MV=(g,n,tint)=>{const m=new T.InstancedMesh(g,plain({vertexColors:true,roughness:.45}),n);m.frustumCulled=false;m.castShadow=false;scene.add(m);for(let i=0;i<n;i++)m.setColorAt(i,new T.Color('#fff'));return m};
const SF='#f8af02',IK='#2e3031',WT='#f7f3ea';
let carpB,carpH,bead,sub,tug,raft,log,ferry,birdM,paths={};
const at3=(m,i,x,y,z,a,s=1,rx=0,rz=0)=>{O.position.set(x,y,z);O.rotation.set(rx,a,rz,'YXZ');O.scale.setScalar(s||.0001);O.updateMatrix();O.rotation.order='XYZ';m.setMatrixAt(i,O.matrix)};
const carps=[],subs=[],tugs=[],flock=[],foxes=[];
const PCOL={'OpenAI':'#7fd6b5','Anthropic':'#d9774f','Mistral AI':'#e8743b','Gemini':'#4a7fe0','Hugging Face':'#ffcf4a','Scaleway':'#8a63d2','OVHcloud':'#2457d6','Ollama, en local':'#3a3d40'};
function lifeInit(){
 for(const q of isles){const s=tag(q.n,'r');s.position.set(...q.c);const bm=new T.MeshBasicMaterial({color:'#ff5a1f',toneMapped:false}),l=new T.Mesh(new T.SphereGeometry(1.3,16,12),bm);l.position.set(...q.p);l.visible=false;scene.add(l);isl.push({...q,s,l,cut:0,o:new T.Vector3(q.c[0],0,q.c[2])})}
 for(const{k,n,p:[x,y,z]}of LY.FAM){const s=tag(n,'r');s.position.set(x,y,z);fam.push({k,s})}
 for(const[n,x,y,z]of[['Entrée mobile',-86,20,100],['Entrée partenaires',86,20,100],['Load balancer',0,9,124]]){const s=tag(n,'r');s.position.set(x,y,z);ent.push(s)}
 /* carpes volantes : un corps en cinq anneaux */
 carpB=MV(GEO([[cyl(.92,1,1.5,0,0,0,'z'),'#ffffff'],[bx(.16,.9,1,0,1.05,0),WT]]),50);carpH=MV(GEO([[sph(1.12,0,0,0,[1,1,1.15]),'#ffffff'],[cyl(.62,.62,.3,0,0,1.15,'z'),IK],[sph(.3,.85,.4,.55),WT],[sph(.3,-.85,.4,.55),WT],[sph(.16,1.06,.44,.66),IK],[sph(.16,-1.06,.44,.66),IK],[bx(1.5,.14,.9,1.5,-.2,-.2),'#ffffff'],[bx(1.5,.14,.9,-1.5,-.2,-.2),'#ffffff']]),10);bead=MV(GEO([[sph(.6),'#ffffff']]),36);
 for(let i=0;i<10;i++)carps.push({i,t:Math.random(),q:null,d:1,w:i*.7});
 /* sous-marins */
 sub=MV(GEO([[sph(1.5,0,0,0,[1,1,2.5]),SF],[bx(1.1,1.5,1.7,0,1.7,.2),SF],[cyl(.13,.13,2.3,0,3.3,.3),IK],[bx(.3,.3,.8,0,4.4,.55),IK],[cyl(.5,.5,.2,1.42,.25,.6,'z').rotateY(0),WT],[sph(.42,1.22,.3,1.3),'#a9dcea'],[sph(.42,-1.22,.3,1.3),'#a9dcea'],[sph(.42,1.35,.3,-.2),'#a9dcea'],[sph(.42,-1.35,.3,-.2),'#a9dcea'],[bx(3.2,.2,1,0,0,-3.2),IK],[bx(.2,2.2,1,0,0,-3.2),IK],[bx(1.5,.9,1.2,0,1.6,-1.7),IK],[bx(.4,.4,.1,0,1.7,-2.32),SF]]),2);
 subs.push({s:0,w:0,d:1},{s:0,w:9,d:1});
 paths.db=meas(LY.PATHS.db.map(([x,z])=>new T.Vector3(x,0,z)));
 /* remorqueurs et trains de rondins */
 tug=MV(GEO([[bx(2.6,1.3,4.6,0,.3,0),'#1d5f66'],[cyl(1.3,1.3,1.3,0,.3,2.3),'#1d5f66'],[bx(2.8,.3,4.8,0,1,0),WT],[bx(1.7,1.6,1.8,0,1.9,-.2),WT],[bx(1.9,.25,2,0,2.8,-.2),IK],[cyl(.35,.4,1.4,0,3.4,-.6),SF],[bx(1.3,.6,.1,0,2.1,.72),'#a9dcea']]),4);raft=MV(GEO([[bx(3,.4,3.6,0,0,0),'#8a5430']]),9);log=MV(GEO([[cyl(.42,.42,3.2,0,0,0,'z'),'#c98a4a'],[cyl(.3,.3,3.26,0,0,0,'z'),'#f0d3a0']]),60);
 paths.exp=meas(LY.PATHS.exp.map(([x,z])=>new T.Vector3(x,0,z)));paths.prom=meas(LY.PATHS.prom.map(([x,z])=>new T.Vector3(x,0,z)));
 /* bacs à passagers */
 ferry=MV(GEO([[bx(4.6,.9,8.4,0,.2,0),WT],[bx(4.8,.3,8.6,0,-.2,0),IK],[bx(3.8,.1,7.4,0,.7,0),'#dcc79c'],[bx(.2,1,8,2.2,1.1,0),IK],[bx(.2,1,8,-2.2,1.1,0),IK],[bx(4.6,.25,2.4,0,4.6,0),SF],[cyl(.1,.1,3.8,2.1,2.7,1),IK],[cyl(.1,.1,3.8,-2.1,2.7,1),IK],[cyl(.1,.1,3.8,2.1,2.7,-1),IK],[cyl(.1,.1,3.8,-2.1,2.7,-1),IK]]),6);
 const Bq=isl.filter(q=>q.kind==='be');for(let i=0;i<6;i++)fer.push({i,h:Bq[i%5],q:Bq[i%5],t:i*.17,d:1,w:0,x:0,z:0,a:0,y:0,vis:0});
 /* oiseaux messagers */
 birdM=MV(GEO([[new T.ConeGeometry(.5,2.2,8).rotateX(Math.PI/2),'#ffffff'],[bx(3.6,.12,1,0,.1,-.2),'#ffffff'],[bx(.7,.5,.12,0,-.5,.5),SF]]),24);for(let i=0;i<24;i++)flock.push({f:i/6|0,i,st:0,t:0,w:(i/6|0)*2.4+i%6*.18,to:null});
}
const ROOF=LY.ROOF,RING=LY.RING,okR=k=>k==='g2'||built(k);
const V5=new T.Vector3(),V6=new T.Vector3(),bez=(A,M,B,t,o)=>o.set(0,0,0).addScaledVector(A,(1-t)**2).addScaledVector(M,2*t*(1-t)).addScaledVector(B,t*t),CT=new T.Color();
function life(dt){const sea=ss(.9,1,uB[0]);for(const q of isl)q.l.visible=q.cut>now&&Math.sin(now*9)>0;
 /* IA */{const L=alive('llm'),A=new T.Vector3(...LY.LLM_A),on1=built('llm');let nb=0;for(const c of carps){if(!on1||!L.length){c.q=null;for(let k=0;k<5;k++)at3(carpB,c.i*5+k,0,-50,0,0,0);at3(carpH,c.i,0,-50,0,0,0);continue}
   const roof=q=>new T.Vector3(q.o.x,q.c[1]-4,q.o.z);if(!c.q){c.q=L[c.i%L.length];c.d=1;c.t=c.ini?0:Math.random()*.9;c.ini=1;c.A=A.clone();c.B=roof(c.q)}
   if(c.d===1&&c.q.cut>now){bez(c.A,c.M,c.B,c.t,V5);c.q=pickOf(L);c.A=V5.clone();c.B=roof(c.q);c.t=0;c.M=null}
   if(!c.M){c.M=c.A.clone().lerp(c.B,.5);c.M.y+=9;c.M.z+=(c.i%2?1:-1)*8}const Ln=c.A.distanceTo(c.B)+6;c.t+=dt*8.5/Ln;if(c.t>=1){if(c.d===1){c.d=-1;c.A=c.B;c.B=A.clone()}else{c.q=pickOf(L);c.d=1;c.A=A.clone();c.B=roof(c.q)}c.t=0;c.M=null;c.M=c.A.clone().lerp(c.B,.5);c.M.y+=9;c.M.z+=(c.i%2?1:-1)*8}
   CT.set(PCOL[c.q.n]??'#fff');const sz=ss(0,.08,c.t)*(1-ss(.94,1,c.t))*1.15;for(let k=0;k<6;k++){const t=c.t-(k*1.45)/Ln;bez(c.A,c.M,c.B,cl(t),V5);bez(c.A,c.M,c.B,cl(t+.01),V6);const ay=Math.atan2(V6.x-V5.x,V6.z-V5.z),w=Math.sin(now*4.5-k*.85+c.i)*(.12+k*.13);V5.x+=Math.cos(ay)*w;V5.z-=Math.sin(ay)*w;const rx=-Math.atan2(V6.y-V5.y,Math.hypot(V6.x-V5.x,V6.z-V5.z))*.8;if(!k){at3(carpH,c.i,V5.x,V5.y,V5.z,ay+w*.25,sz,rx);carpH.setColorAt(c.i,CT)}else{at3(carpB,c.i*5+k-1,V5.x,V5.y,V5.z,ay+w*.3,t<0?0:sz*(1-k*.1),rx);carpB.setColorAt(c.i*5+k-1,CT)}}
   for(let k=0;k<3;k++){const t=c.t+(c.d===1?(k?-9:2.6/Ln):-(9.5+k*2)/Ln);if(t<0||t>1){at3(bead,nb++,0,-50,0,0,0);continue}bez(c.A,c.M,c.B,t,V5);at3(bead,nb,V5.x,V5.y+Math.sin(now*5+k)*.3,V5.z,0,(c.d===1?1.1:.85)*sz);bead.setColorAt(nb++,c.d===1?CT.set('#ffffff'):CT.set(SF))}}
  for(let k=0;k<6;k++){const u=(now*.11+k/6)%1,d=u*TUBC[TUBC.length-1];let i=0;while(i<TUBC.length-2&&d>TUBC[i+1])i++;if(on1&&built('mcp')){const s=TUBC[i],e=TUBC[i+1];V5.lerpVectors(tube[i],tube[i+1],(d-s)/(e-s));at3(bead,30+k,V5.x,V5.y,V5.z,0,.95);bead.setColorAt(30+k,CT.set(k%2?SF:'#35cfe8'))}else at3(bead,30+k,0,-50,0,0,0)}}
 /* bases */{const ok1=alive('db').length;subs.forEach((s,i)=>{if(s.w>0)s.w-=dt;else s.s+=dt*5;if(s.s>paths.db.L){s.s=0;s.w=4}const a=along(paths.db,s.s,V5),e=Math.min(s.s,paths.db.L-s.s),dv=ss(7,15,e)*(1-ss(.82,.97,Math.sin(now*.35+i*2.4)));at3(sub,i,V5.x,1.15-dv*3+Math.sin(now*1.5+i)*.08,V5.z,a,ok1?sea:0);if(dv>.9&&Math.random()<dt*.6)splash(V5.x,V5.z)})}
 /* exporteurs : les remorqueurs sont remplacés par le collecteur (infra.js, setExporter) ; on les range une fois */{if(!tugs.parked){tugs.parked=1;for(let i=0;i<4;i++)at3(tug,i,0,-50,0,0,0);for(let i=0;i<12;i++)at3(raft,i,0,-50,0,0,0);for(let i=0;i<60;i++)at3(log,i,0,-50,0,0,0)}}
 /* backends */for(const f of fer){const D=/Commandes/.test(f.h.n)?LY.FERRY.Commandes:LY.FERRY.Paiement;if(!f.q||uB[f.q.id]<.95){f.vis=0;at3(ferry,f.i,0,-50,0,0,0);continue}f.vis=sea;
   if(f.w>0)f.w-=dt;else{const e=edge(f.q,D);f.A??=D;f.B??=e;const Ln=Math.hypot(f.B[0]-f.A[0],f.B[1]-f.A[1])||1;f.t+=dt*7/Ln;if(f.d===1&&f.q.cut>now){const tw=isl.find(a=>a!==f.q&&a.kind==='be'&&a.cut<now&&a.n.slice(0,-1)===f.q.n.slice(0,-1));f.A=[f.x,f.z];f.t=0;if(tw){f.q=tw;f.B=edge(tw,f.A)}else{f.d=-1;f.B=D}}if(f.t>=1){f.t=0;f.w=1.6;if(f.d===1){f.d=-1;f.A=f.B;f.B=D}else{f.d=1;const al=isl.filter(a=>a.kind==='be'&&a.cut<now);f.q=al.find(a=>a!==f.q&&/\d$/.test(a.n)&&a.n.slice(0,-1)===f.q.n.slice(0,-1))??(f.h.cut<now?f.h:pickOf(al)??f.q);f.A=D;f.B=edge(f.q,D)}}
    const tt=f.t<0?0:f.t;f.x=f.A[0]+(f.B[0]-f.A[0])*tt;f.z=f.A[1]+(f.B[1]-f.A[1])*tt;const ta=Math.atan2(f.B[0]-f.A[0],f.B[1]-f.A[1]);let da=ta-f.a;while(da>Math.PI)da-=6.2832;while(da<-Math.PI)da+=6.2832;f.a+=da*Math.min(1,dt*2.2)}f.y=Math.sin(now*1.5+f.i)*.08;at3(ferry,f.i,f.x,1.15+f.y,f.z,f.a,sea)}
 /* événements */{const on1=built('events'),H=LY.EVH,RT=RING.filter(k=>k!=='events'&&k!=='g2'&&built(k)).map(k=>ROOF[k]);for(const b of flock){if(!on1||!RT.length){at3(birdM,b.i,0,-50,0,0,0);b.st=0;b.w=b.f*2.4+b.i%6*.18;continue}b.w-=dt;
   const per=[H[0]+Math.cos(b.i*.26)*6.2,39.4+(b.f%3)*4.8,H[2]+Math.sin(b.i*1.05+b.f)*[6,4.5,3][b.f%3]];if(b.st===0){if(b.w<0){b.st=1;b.t=0;b.to=RT[(b.i%6*2+(now/9|0)+b.f)%RT.length];if(b.i%6===0)b.ring=1}at3(birdM,b.i,per[0],per[1]+.7,per[2],b.i,1.05)}
   else if(b.st===2){const p=b.to;at3(birdM,b.i,p[0]+(b.i%3-1)*1.6,p[1]+.9,p[2],b.i*.7,1.05);if(b.w<0){b.st=3;b.t=0}}
   else{const A=b.st===1?per:b.to,B=b.st===1?b.to:per,D=Math.hypot(A[0]-B[0],A[2]-B[2])+8;b.t+=dt*15/D;const t=E(cl(b.t));V5.set(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t+Math.sin(t*Math.PI)*(5+b.i%3*2),A[2]+(B[2]-A[2])*t);at3(birdM,b.i,V5.x,V5.y+Math.sin(now*9+b.i)*.35,V5.z,Math.atan2(B[0]-A[0],B[2]-A[2]),1.05,0,Math.sin(now*13+b.i)*.45);if(b.t>=1){if(b.st===1){b.st=2;b.w=2.5}else{b.st=0;b.w=3.5+b.f*.8+b.i%6*.15}}}}}
 for(const m of[carpB,carpH,birdM,bead])m.visible=!(foc&&foc!=='porte');for(const m of[carpB,carpH,bead,sub,tug,raft,log,ferry,birdM]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 /* réglage à chaud : un bâtiment se rénove pendant que la ville vit */
 hot-=dt;if(hot<0){hot=32;if(mode==='free'&&!foc&&!fol&&!peek){const k=pickOf(['cles','pki','git','wasm','flow','apim'].filter(built));if(k){uB[gi[k]]=.62;spd[gi[k]]=.16;say('Réglage à chaud',INFO[k][0]+' change de configuration. Personne ne s’arrête.','k')}}}}
let hot=24,surgeT=0;const gsv={};small.forEach(s=>gsv[s.n.toLowerCase()]=s.id);const infraBuilt=k=>k==='coll'?uB[infra.groups.coll]:/^hw:/.test(k)?uB[infra.groups[k.slice(3)]]:k in gi?uB[gi[k]]:gsv[String(k).toLowerCase()]!==undefined?uB[gsv[String(k).toLowerCase()]]:1;let IL={hw:true,metro:true,pipes:true,labels:true};const edge=(q,D)=>{const a=Math.atan2(D[0]-q.o.x,D[1]-q.o.z);return[q.o.x+Math.sin(a)*11.5,q.o.z+Math.cos(a)*11.5]};
/* ---------- poste de commande ---------- */
const EXT={llm:['LLM Extension','Les îles des fournisseurs d’IA sont reliées à la ville.','Sans elle, plus de gateway d’IA : les îles des fournisseurs sont coupées.'],waf:['Threat Protection','Le contenu est inspecté. Les suspects vont en prison.','Otoroshi vérifie toujours clés et certificats, mais injections et bots passent.'],biscuit:['Biscuit Studio','Des jetons aux droits restreints, vérifiés aux portes.','Plus de jetons Biscuit. Clés d’API, JWT et OAuth2 restent disponibles.'],events:['Event Brokers','Kafka, MQTT et les autres passent par vos routes.','Les brokers ne sont plus exposés par vos routes. Les oiseaux s’arrêtent.'],apim:['API Management','Le portail ouvre vos API aux développeurs.','Plus de portail ni de plans. Les routes continuent de fonctionner.'],wasm:['Plugins communautaires','Webhook Validator, Mailer, Moesif et modules JS.','Il vous reste les plus de 200 plugins intégrés.']};
retext(INFO,EXT);
/* ---------- interface : sidebar (ui.js, ui.css). Aucun bouton n'est plus dans index.html ---------- */
let UI=null,TAGS=1,SPD=1,QP=2;const sync=()=>UI?.refresh();
const seeExt=k=>{fol=peek=null;clearTimeout(sync.t);setG(1.1);see(k,1);say(EXT[k][0],EXT[k][1],'s')};
const toggleExt=k=>{on[k]=on[k]?0:1;setG(.7);sync();adT=0;adI=0;say((on[k]?'Installée : ':'Retirée : ')+EXT[k][0],on[k]?EXT[k][1]:EXT[k][2],on[k]?'g':'k');fol=peek=null;see(k,1);clearTimeout(sync.t);sync.t=setTimeout(()=>{if(mode==='free'&&!fol&&!peek&&!hands&&!foc)aim(wide(),2)},9000)};
const agents=()=>1+XG.nodes(),hire=()=>{const sl=XG.addNode();if(!sl){say('Cluster complet','Tous les emplacements de nœuds sont occupés.','k');return}const w=folk.find(w=>w.t==='pat'&&w.off);if(!w)return;w.off=0;w.hide=0;w.nodeW=1;seat(w,[sl.node,sl.hx*.62]);BASE=Math.min(NP,84+XG.nodes()*3);return w},fire=()=>{const w=folk.filter(w=>w.t==='pat'&&w.nodeW&&!w.off).pop();if(!w||!XG.removeNode())return;w.nodeW=0;w.off=1;w.hide=1;BASE=Math.min(NP,84+XG.nodes()*3);return w};
const loose=k=>{if(!XG.can(k)){say(BAD[k][0],'L’extension qui le contrôle n’est pas installée.','k');return}const w=folk.find(w=>w.t==='bad'&&w.kind===k&&(w.hide||w.idle))??folk.find(w=>w.t==='bad'&&w.kind===k&&w.st==='roam');if(!w)return;w.auto=w.i<0;w.hide=0;newBad(w,k);w.auto=false;trip(w,pickOf(LY.START),DN[pickOf(okD())]);XG.route(w);w.s=1;w.v=5;w.idle=0;clearTimeout(sync.t);peek=null;setG(1.1);fol=w;tS=now;k2();w.pos=V3('p1');say(BAD[k][0],sees(k)?'Un suspect vient d’entrer en ville.':'Aucune extension ne sait repérer cette attaque.','r')};const k2=()=>{k=1;uAz=uEl=0;zoom=1};
const surge=()=>{surgeT=now+7;folk.filter(w=>w.t==='cit'&&w.off&&w.hide).forEach(w=>{w.surge=1;w.hide=0;newCit(w)});say('Pic de trafic','Quota atteint : les requêtes en trop repartent.','k')};
const cutOne=(kd,f)=>{const L=isl.filter(q=>q.kind===kd&&q.cut<now&&(kd==='llm'||/\d$/.test(q.n)));if(L.length<2)return;const q=pickOf(L);q.cut=now+16;const o=kd==='llm'?pickOf(L.filter(a=>a!==q)):isl.find(a=>a!==q&&a.n.slice(0,-1)===q.n.slice(0,-1));f(q,o);fol=peek=null;if(asp>=1){aim({t:new T.Vector3(...(kd==='llm'?LY.VIEW.llmCut:LY.VIEW.beCut).t),az:kd==='llm'?.35:.6,el:.55,d:(kd==='llm'?LY.VIEW.llmCut:LY.VIEW.beCut).d,v:0},1.4);clearTimeout(sync.t);sync.t=setTimeout(()=>{if(mode==='free'&&!fol&&!peek&&!hands)aim(wide(),2)},7000)}};
const QL=[[2,4096],[1.4,2048],[1,0]],pickF=f=>pickOf(folk.filter(f)),fp=w=>w.pos&&w.spc>.5&&!w.hide;
/* tycoon : crochets minces (voir tycoon-app.js et NOTES.md) */
const shortestTrip=w=>{
 const lengths=okD().map(k=>{
  trip(w,'p0',DN[k]);

  return{ns:w.ns,r:w.r,to:w.to};
 });

 Object.assign(w,lengths.reduce((best,candidate)=>candidate.r.L<best.r.L?candidate:best));
};
const gameSpawn=(id,o)=>{const k=TH.findIndex(t=>t.id===id);if(k<0||!XG.can(k))return null;const w=folk.find(w=>w.t==='bad'&&w.kind===k&&w.hide&&!w.xs&&w.st!=='check'&&w.st!=='exit');if(!w)return null;w.auto=false;newBad(w,k);if(w.hide)return null;w.v=o.v??R0(3,4);if(o.runUp)shortestTrip(w);XG.route(w);w.s=o.runUp?Math.max(0,w.cpS-o.runUp):-R0(0,.5);w.idle=0;
 if(o.follow&&mode==='free'&&!foc&&!fol){clearTimeout(sync.t);peek=null;setG(1.1);fol=w;tS=now;k2();w.pos=V3('p1')}
 return{w,eta:Math.max(1,((w.cp?w.cpS:w.r.L)-w.s)/w.v+(calm?.35:.55)+1.3)}};
const gameEngine=on=>{folk.forEach(w=>{if(w.t!=='bad')return;if(on){if(w.auto0===undefined)w.auto0=w.auto;w.auto=false;if(w.st==='roam'&&!w.xs){w.hide=1}w.idle=1}else if(w.auto0!==undefined){w.auto=w.auto0;w.auto0=undefined;w.idle=!w.auto}})};
const extSet=(k,v)=>{if(!!on[k]!==v){on[k]=v?1:0;setG(.7);sync()}};
const TY=createTycoon({say:(a,b,s)=>say(a,b,s),spawn:gameSpawn,surge:()=>surge(),extOn:k=>!!on[k],extSet,engine:gameEngine,leaveLesson:()=>LS.stop(),ready:()=>mode==='free',hire:()=>hire(),fire:()=>fire(),nodes:()=>XG.nodes(),maxNodes:1+XG_MAX});
const host={layout:uiLayout(LY),repo:'https://github.com/MAIF/otoroshi',
 view:()=>({x:C.t.x,z:C.t.z,az:view.az,el:view.el,d:view.d,tan}),
 goTo:(x,z,m)=>{if(foc||mode!=='free')return;fol=peek=null;touched();x=cl(x,...LY.PAN.x);z=cl(z,...LY.PAN.z);if(m==='pan'){C.t.x=x;C.t.z=z;k=1;clearTimeout(sync.t)}else{Object.assign(C,{az:view.az,el:view.el,d:view.d});aim({t:new T.Vector3(x,C.t.y,z),az:view.az,el:view.el,d:view.d,v:0},.6)}},
 flyTo:(x,z,d)=>{if(foc||mode!=='free')return;fol=peek=null;touched();x=cl(x,...LY.PAN.x);z=cl(z,...LY.PAN.z);Object.assign(C,{az:view.az,el:view.el,d:view.d});aim({t:new T.Vector3(x,4,z),az:view.az,el:cl(view.el,.4,.9),d:d??view.d,v:0},.8+Math.hypot(x-C.t.x,z-C.t.z)/300)},
 home:()=>{fol=peek=null;hands=false;const w=wide();aim(w,.8+Math.hypot(w.t.x-C.t.x,w.t.z-C.t.z)/300)},
 nav:a=>{touched();if(a==='left')spin=.8;else if(a==='right')spin=-.8;else if(a==='in')zt=.72;else zt=1.38},
 live:()=>{const o={cit:[],bad:[],veh:[],rame:[]};for(const w of folk)if(fp(w)){if(w.t==='cit')o.cit.push([w.pos.x,w.pos.z]);else if(w.t==='bad')o.bad.push([w.pos.x,w.pos.z])}o.veh=infra.positions('veh');o.rame=infra.positions('rame');return o},
 stats:()=>({ok:ST.ok,ref:ST.ref,miss:ST.miss,jail:jailed}),
 ext:{list:()=>Object.keys(EXT).map(k=>({k,name:EXT[k][0],on:!!on[k],desc:EXT[k][1],off:EXT[k][2]})),toggle:k=>TY.toggle(k)||toggleExt(k),see:seeExt},
 followables:{cit:()=>pickF(w=>w.t==='cit'&&fp(w)&&w.st==='go'&&w.s>3),bad:()=>pickF(w=>w.t==='bad'&&fp(w)),veh:()=>infra.followable('veh'),rame:()=>infra.followable('rame')},
 follow:w=>{peek=null;setG(1.1);fol=w;tS=now;k2()},stop:()=>{fol=null;aim(wide(),1.4)},fol:()=>fol,
 nameOf:n=>{const q=DK.find(q=>DN[q]===n);return q?INFO[q][0]:n},badName:i=>BAD[i][0],
 threats:()=>BAD.map(([,],i)=>({k:i,name:SHORTNAME(i),ok:XG.can(i)})),loose,
 incidents:()=>[{id:'surge',ok:true},{id:'llm',ok:!!on.llm},{id:'be',ok:true}],
 incident:id=>({surge,llm:()=>cutOne('llm',(q,o)=>say('Panne simulée',q.n+' ne répond plus. Bascule vers '+o.n+'.','r')),be:()=>cutOne('be',(q,o)=>say('Coupe-circuit ouvert',q.n+' est en panne simulée. Le trafic va sur '+o.n+'.','r'))}[id]()),
 agents:{get:agents,min:1,max:1+XG_MAX,set:n=>{if(TY.agents(n))return;while(agents()<n&&hire());while(agents()>n&&fire());}},
 setSpeed:v=>{SPD=v},setQuality:i=>{const[p,s]=QL[i];QP=p;R.setPixelRatio(Math.min(devicePixelRatio,p));R.setSize(innerWidth,innerHeight,false);key.castShadow=s>0;if(s){key.shadow.mapSize.set(s,s);key.shadow.map?.dispose();key.shadow.map=null}shad=2},
 replay:()=>startIntro(),
 layers:{etiquettes:v=>{TAGS=v;IL.labels=!!v},autoroutes:v=>{IL.hw=!!v},metro:v=>{IL.metro=!!v},tuyaux:v=>{IL.pipes=!!v}},
 collector:{coverage:()=>infra.panel()?.coverage??0,counters:()=>infra.panel()?.counters??{},exporters:()=>infra.panel()?.exporters??[],toggle:k=>{const e=infra.panel()?.exporters.find(q=>q.k===k);if(e){infra.setExporter(k,!e.on);const n=e.name;say(e.on?'Exporter débranché':'Exporter rebranché',e.on?n+' ne reçoit plus rien. Son tapis se bloque et le tampon se remplit.':n+' est rebranché. Le tampon se vide.',e.on?'r':'g')}},view:()=>{const p=infra.panel()?.view;if(p)host.flyTo(p[0],p[1],260)}}};
/* ---------- leçons (lessons.js) ---------- */
let LS=null,extBefore=null;
const LESSON_SPEED=12,LESSON_RUNUP=40;

const restoreExt=()=>{
 for(const name in extBefore)extSet(name,extBefore[name]);
};

const followNearArrival=()=>{
 const walking=folk.filter(w=>w.t==='cit'&&fp(w)&&w.st==='go'&&w.s>3&&w.to!=='p0'&&w.to!=='g'&&!w.surge);
 const remaining=w=>(w.r.L-w.s)/w.v;
 const w=walking.filter(w=>remaining(w)>5).sort((a,b)=>remaining(a)-remaining(b))[0];

 if(w)host.follow(w);

 return w??null;
};

LS=createLessons({
 ready:()=>mode==='free',
 begin:()=>{
  if(TY.active)TY.stop();

  extBefore={...on};
  gameEngine(true);
 },
 reset:()=>restoreExt(),
 end:()=>{
  restoreExt();
  gameEngine(false);

  if(mode==='free')host.home();
 },
 setExt:ext=>{
  for(const name in ext)extSet(name,ext[name]);
 },
 look:building=>{
  clearTimeout(sync.t);
  fol=peek=null;
  Object.assign(C,{az:view.az,el:view.el,d:view.d});
  aim(near(building),1.6);
 },
 send:id=>{
  fol=null;

  return gameSpawn(id,{follow:true,v:LESSON_SPEED,runUp:LESSON_RUNUP})?.w??null;
 },
 follow:followNearArrival,
 arrived:w=>w.st==='in'||Boolean(w.hide),
 surge:()=>surge(),
 outage:kind=>host.incident(kind),
 changed:()=>{
  lessonCard?.render();
  sync();
 },
},{threats:TH,store:localStorage});

const lessonCard=createLessonCard(LS);
/* ---------- une pièce en détail ---------- */
const OPT={c:'Au centre, le poste contrôle chaque élément. Ceux qui sont refusés tombent dans le bac.',t:'Au centre, le poste transforme chaque élément avant de le laisser repartir.',s:'Au centre, le poste répartit ce qui arrive vers plusieurs destinations.',q:'Au centre, le poste laisse passer au rythme prévu. Le surplus est écarté.'};
const openRoom=i=>{if(!foc)return;const D=DET[foc][i],I=INFO[foc][5][i],n=INFO[foc][5].length;room=i;hf=i;$('lst').hidden=true;$('det').hidden=false;$('dt').textContent=I[0];$('dd').textContent=D[1];$('dx').innerHTML='';D[2].forEach(l=>{const e=document.createElement('li');e.className={'+':'ok','-':'no','=':'in'}[l[0]];e.textContent=l.slice(2);$('dx').append(e)});$('do').textContent=rooms[foc]?OPT[D[0]]:'';$('dn').textContent='Suivant : '+INFO[foc][5][(i+1)%n][0];$('pb').scrollTop=0;
 const r=rooms[foc]?.[i];if(r){const pw=asp<1?1:.5,ph=asp<1?.46:1,d=Math.max(5.3/(2*tan*ph),(r.w*1.02)/(2*tan*asp*pw));aim({t:new T.Vector3(r.cx,r.y+2.35,(r.z0+r.z1)/2),az:.1,el:.115,d:d+(r.z1-r.z0)*.28,v:1},1.1)}};
const closeRoom=()=>{room=-1;hf=-1;$('lst').hidden=false;$('det').hidden=true;if(foc)aim(inside(foc),1)};
$('db').onclick=closeRoom;$('dn').onclick=()=>openRoom((room+1)%INFO[foc][5].length);
/* écrans muraux et chaîne animée */
const scr={},CHN=170;let tur=0,turT=0,IT={};
const ITG=()=>{const b=(w,h,d,x=0,y=0,z=0)=>new T.BoxGeometry(w,h,d).translate(x,y,z),W='#ffffff',I='#2e3031',P=GEO([[b(1,.8,.9),W],[b(1.03,.83,.2),'#f8af02'],[b(.3,.02,.3,.25,.41,.2),I]]);const o={def:P};
 o.cles=GEO([[new T.TorusGeometry(.34,.12,8,18).translate(-.35,0,0),W],[b(.9,.16,.16,.35,0,0),W],[b(.14,.3,.16,.6,-.2,0),W],[b(.14,.22,.16,.35,-.16,0),W]]);o.pki=GEO([[b(.85,1.1,.14),W],[new T.TorusGeometry(.2,.04,6,16).translate(0,.12,.09),'#f8af02'],[b(.5,.06,.03,0,-.28,.08),I],[b(.35,.06,.03,0,-.4,.08),I]]);
 o.llm=GEO([[b(1.3,.8,.3),W],[new T.BoxGeometry(.3,.3,.28).rotateZ(.78).translate(-.3,-.42,0),W],...[-.35,0,.35].map(x=>[new T.SphereGeometry(.1,8,6).translate(x,0,.18),I])]);o.biscuit=GEO([[new T.CylinderGeometry(.55,.55,.2,18).rotateX(1.5708),W],...[[.2,.15],[-.2,.2],[0,-.25]].map(([x,y])=>[new T.SphereGeometry(.09,8,6).translate(x,y,.1),'#5a3218'])]);
 o.events=GEO([[b(1.2,.78,.12),W],[new T.BoxGeometry(.68,.05,.04).rotateZ(-.5).translate(-.28,.14,.08),I],[new T.BoxGeometry(.68,.05,.04).rotateZ(.5).translate(.28,.14,.08),I],[new T.SphereGeometry(.12,10,8).translate(0,-.05,.1),'#f8af02']]);
 o.mcp=GEO([[b(.8,.7,.6),W],[b(.12,.5,.12,-.2,.55,0),I],[b(.12,.5,.12,.2,.55,0),I],[b(.4,.08,.03,0,0,.32),'#f8af02']]);return o};
const show=key=>{for(const k in scr)scr[k].forEach(s=>s.m.visible=false);if(!rooms[key])return;scr[key]??=rooms[key].map((r,i)=>{const c=document.createElement('canvas');c.width=1120;c.height=392;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const F=r.fx,w=Math.min(F.W*.72,9.8)*F.s,m=new T.Mesh(new T.PlaneGeometry(w,w*.35),new T.MeshBasicMaterial({map:t,toneMapped:false})),b=new T.Mesh(new T.BoxGeometry(w+.2,w*.35+.2,.12),plain({color:'#1b1d1e'}));m.position.set(F.x-(F.W>13?1:.5)*F.s,F.y+5.55*F.s,F.z+.55*F.s);b.position.copy(m.position);b.position.z-=.08;const g=new T.Group();g.add(b,m);scene.add(g);return{m:g,c,t,x:c.getContext('2d'),r,i,k:key,t0:now-i*1.3}});scr[key].forEach(s=>{s.m.visible=true;drawS(s)})};
const drawS=s=>{const{x,r,i,k}=s,D=DET[k][i],u=((now-s.t0)%9.5);x.fillStyle='#17202b';x.fillRect(0,0,1120,392);x.strokeStyle='#22303f';x.lineWidth=2;for(let q=0;q<1120;q+=56){x.beginPath();x.moveTo(q,0);x.lineTo(q,392);x.stroke()}x.fillStyle='#f8af02';x.fillRect(0,0,1120,74);x.fillStyle='#2e3031';x.font='42px Dela';x.textAlign='left';x.fillText(INFO[k][5][i][0],28,52);x.beginPath();x.arc(1080,37,12,0,7);x.fillStyle=Math.sin(now*5)>0?'#2e3031':'#b87f00';x.fill();
 D[2].forEach((l,n)=>{const v=cl((u-.5-n*1.5)/.9);if(v<=0)return;const y=140+n*92,cc={'+':'#7fd6b5','-':'#ff8a70','=':'#a9dcea'}[l[0]],tx=l.slice(2);x.fillStyle=cc;x.beginPath();x.arc(52,y-14,21,0,7);x.fill();x.strokeStyle='#17202b';x.lineWidth=7;x.lineCap='round';x.beginPath();if(l[0]==='+'){x.moveTo(42,y-14);x.lineTo(50,y-6);x.lineTo(63,y-23)}else if(l[0]==='-'){x.moveTo(44,y-22);x.lineTo(60,y-6);x.moveTo(60,y-22);x.lineTo(44,y-6)}else{x.moveTo(43,y-19);x.lineTo(61,y-19);x.moveTo(43,y-9);x.lineTo(61,y-9)}x.stroke();x.fillStyle='#f7f3ea';x.font='700 50px Zen';const m=tx.slice(0,Math.ceil(tx.length*v));let f=50;while(x.measureText(tx).width>990&&f>30){f-=2;x.font='700 '+f+'px Zen'}x.fillText(m,96,y)});s.t.needsUpdate=true};
const cW=new T.Color('#f7f3ea'),cR=new T.Color('#e5533a'),cG=new T.Color('#7fd6b5');
function fineRun(dt){const key=foc||(peek?'prison':null),on1=key&&rooms[key]&&uC[gi[key]]>.3;turT-=dt;if(on1&&scr[key])scr[key].forEach(s=>s.m.visible=true);if(on1&&scr[key]&&turT<0){turT=.07;const L=room>=0?[scr[key][room]]:scr[key];drawS(L[tur++%L.length])}if(!on1)for(const k in scr)if(uC[gi[k]]<.2)scr[k].forEach(s=>s.m.visible=false);
 if(!IT.def){const G=ITG();for(const k in G)IT[k]=MV(G[k],CHN)}const M=on1?IT[key]??IT.def:null;for(const k in IT)IT[k].visible=IT[k]===M;if(!M)return;let n=0;const sc0=ss(.4,.9,uC[gi[key]]),put=(F,x,y,z,s,c,rz=0,ry=0)=>{if(n>=CHN)return;at3(M,n,F.x+x*F.s,F.y+y*F.s,F.z+z*F.s,ry,s*F.s*1.1*sc0,0,rz);M.setColorAt(n++,c)};
 for(const r of rooms[key]){const F=r.fx,Z=9.4,a=-F.W/2+.6,b=F.W/2-.6,A=col({cles:'saf',pki:'menthe',llm:'violet',biscuit:'bisc',events:'teal'}[key]??'saf');for(let i=0;i<7;i++){const q=now*(r.op==='q'?.055:.08)+i/7+r.i*.13,cy=Math.floor(q);let u=q-cy;if(r.op==='q'){const s7=u*7,f=Math.floor(s7),e=s7-f;u=(f+ss(.55,1,e))/7}const bad=(r.op==='c'||r.op==='q')&&(cy*3+i*2+r.i)%3===0,x=a+(b-a)*u,y=1.85;
   if(bad&&u>.56){const w=cl((u-.56)/.14);if(w<1)put(F,x*(1-w)+3.1*w,y+Math.sin(w*3.14)*2.1-w*.5,Z+3*w,1-.3*w,cR,w*5)}else if(r.op==='s'&&u>.55){const w=ss(.55,.75,u);for(const k of[-1,0,1])put(F,x,y,Z+k*1.5*w,.78,k?A:cW)}else{const pop=1+.35*Math.max(0,1-Math.abs(u-.55)*22);put(F,x,y,Z,(r.op==='t'&&u>.55?pop:1),u<.55?cW:r.op==='t'?A:cG,0,r.op==='t'&&u>.5&&u<.6?(u-.5)*60:0)}}}
 while(n<CHN)at3(M,n++,0,-50,0,0,0);M.instanceMatrix.needsUpdate=M.instanceColor.needsUpdate=true}
/* ---------- ce que les extensions ajoutent dans les rues ---------- */
const EX={},CY='#35cfe8',SVC=LY.SVC,TOW=LY.TOW,HORN=LY.HORN;
let dron,dcone,cams,horn,wave,cart,kio,puzz,scans=[],board,bctx,btex,hist=[],thr=[],hT=0;const addT={};
const coneM=()=>new T.MeshBasicMaterial({color:CY,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide,toneMapped:false});
function extrasInit(){
 for(const[x,y,z,w,h]of[...LY.GATES_SCAN]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:U.t,o:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t,o;void main(){float s=abs(fract(t*.45)*2.-1.);float l=exp(-pow((u.y-s)*26.,2.));float v=smoothstep(.96,1.,abs(u.x*2.-1.))+smoothstep(.97,1.,abs(u.y*2.-1.));float g=step(.94,fract(u.y*26.))*.35;gl_FragColor=vec4(.21,.81,.91,o*(.07+l*.75+v*.8+g*.35));}'}));m.position.set(x,y,z);scene.add(m);scans.push(m)}
 dron=MV(GEO([[bx(1.5,.6,1.5),IK],[bx(1.1,.3,1.1,0,.4,0),SF],[sph(.36,0,-.3,.55),CY],...[[1,1],[1,-1],[-1,1],[-1,-1]].flatMap(([x,z])=>[[new T.BoxGeometry(1.5,.14,.2).rotateY(x*z>0?-.78:.78).translate(x*.9,.1,z*.9),IK],[cyl(.75,.75,.08,x*1.4,.35,z*1.4),'#c9c5bb'],[cyl(.1,.1,.4,x*1.4,.2,z*1.4),IK]])]),7);
 dcone=new T.InstancedMesh(new T.CylinderGeometry(.25,2.9,9.5,24,1,true).translate(0,-5,0),coneM(),7);dcone.frustumCulled=false;scene.add(dcone);
 cams=MV(GEO([[cyl(.14,.14,1.6,0,.8,0),IK],[bx(1,.9,1.9,0,1.9,.3),WT],[cyl(.36,.36,.4,0,1.9,1.4,'z'),IK],[sph(.24,0,1.9,1.6),CY],[bx(1.2,.14,2.3,0,2.45,.4),SF]]),8);
 horn=MV(GEO([[cyl(.14,.14,6,0,3,0),IK],[cyl(.5,.6,.4,0,.2,0),IK],[cyl(.75,.2,1.3,0,6.2,.7,'z'),SF],[cyl(.75,.2,1.3,0,6.2,-.7,'z').rotateY(0),SF],[bx(.5,.8,.6,0,6.2,0),IK],[bx(1.3,.9,.14,0,4.4,.2),'#2d8c8c']]),8);wave=new T.InstancedMesh(new T.TorusGeometry(1,.07,6,28),new T.MeshBasicMaterial({color:SF,transparent:true,opacity:.75,toneMapped:false}),16);wave.frustumCulled=false;scene.add(wave);
 cart=MV(GEO([[bx(3.6,1.6,2,0,1.5,0),WT],[bx(3.8,.2,2.2,0,2.35,0),'#d9964a'],[cyl(.55,.55,.2,-1.2,.55,1.1,'z'),IK],[cyl(.55,.55,.2,1.2,.55,1.1,'z'),IK],[bx(.14,2.8,.14,-1.7,3.6,-.8),IK],[bx(.14,2.8,.14,1.7,3.6,-.8),IK],...[0,1,2,3].map(i=>[bx(.95,.18,2.6,-1.42+i*.95,5,.1),i%2?WT:SF]),[cyl(1.15,1.15,.35,0,6.4,.2,'z'),'#d9964a'],...[[.4,.3],[-.4,.4],[0,-.45],[.5,-.3]].map(([x,y])=>[sph(.17,x,6.4+y,.4),'#5a3218']),[bx(.9,.5,.6,-.9,2.7,.3),'#d9964a'],[bx(.7,.9,.1,1,2.9,.4),'#17202b']]),3);
 kio=MV(GEO([[bx(3,.4,3,0,.2,0),IK],[bx(2.2,4.6,.5,0,2.7,0),WT],[bx(1.8,2.6,.1,0,3.5,.28),'#17202b'],[bx(1.5,.35,.06,0,4.4,.35),'#ff8a70'],...[0,1,2].map(i=>[bx(1.3,.2,.06,0,3.75-i*.42,.35),i?'#a9dcea':'#7fd6b5']),[bx(2,.2,1,0,1.6,.6),'#ff8a70'],[bx(.5,.12,.4,-.4,1.76,.7),SF],[bx(3.2,.35,2.2,0,5.2,.3),'#ff8a70'],[bx(1.6,1.1,.2,0,6.1,.2),IK],[bx(1.2,.2,.06,0,6.25,.32),SF],[bx(.8,.2,.06,-.2,5.9,.32),WT]]),4);
 {const g=[];const p=[[bx(1.7,1.7,.6),'#ffffff'],[cyl(.42,.42,.6,0,1.1,0,'z'),'#ffffff'],[cyl(.42,.42,.62,1.05,0,0,'z'),'#ffffff'],[cyl(.3,.3,.64,-.6,0,0,'z'),IK]];puzz=MV(GEO(p),15)}
 /* tableau de bord géant */
 const c=document.createElement('canvas');c.width=1536;c.height=720;bctx=c.getContext('2d');btex=new T.CanvasTexture(c);btex.colorSpace=T.SRGBColorSpace;btex.anisotropy=8;board=new T.Group();const f=new T.Mesh(new T.BoxGeometry(49.5,24,1.4),plain({color:IK})),s=new T.Mesh(new T.PlaneGeometry(48,22.5),new T.MeshBasicMaterial({map:btex,toneMapped:false}));s.position.z=.75;board.add(f,s);for(const x of[-17,17]){const p=new T.Mesh(new T.BoxGeometry(2,42,2),plain({color:IK}));p.position.set(x,-30,-1.2);board.add(p)}const tp=new T.Mesh(new T.BoxGeometry(49.5,.9,1.7),plain({color:SF}));tp.position.y=12.4;board.add(tp);board.position.set(...LY.BOARD);board.rotation.y=.3;scene.add(board);board.traverse(o=>o.castShadow=o!==s);
 const pc=k=>GR[gi[k]],cx=k=>pc(k).x+pc(k).w/2,cz=k=>pc(k).z+pc(k).d/2,cps=LY.SVCS.findIndex(s=>s.id==='Comptes'),P={waf:[[0,20,LY.PORTE.z+1.5],'dron',[TOW[7][0],16,TOW[7][1]],[SVC[0][0]+4.5,21,SVC[0][1]+.5],[cx('prison'),35,cz('prison')]],llm:[LY.FAM[0].p,'ai','bub',[cx('mcp'),38,cz('mcp')]],biscuit:[[LY.CARTS[0][0],11.5,LY.CARTS[0][1]-.1],'bisc'],events:[[HORN[0][0],11,HORN[0][1]],LY.EVH],apim:[[KIO[2][0],10.5,KIO[2][1]],[KIO[0][0],10.5,KIO[0][1]],[LY.BOARD[0]-2,60,LY.BOARD[2]]],wasm:[[SVC[cps][0],20,SVC[cps][1]]]};for(const k in ADDS)addT[k]=ADDS[k].map((n,i)=>{const s=tag(n,'r'),p=P[k][i];if(Array.isArray(p))s.position.set(...p);else s.dyn=p;return s})}
let spot=null,spT=0,tok=0,msg=0,abo=12;const DR=[];
const see=(k,cam1)=>{spot=k;spT=now+10;if(cam1&&asp>=1&&k!=='ban'){const v=LY.VIEW.see[k];aim({t:new T.Vector3(...v.t),az:.36,el:.5,d:v.d,v:0},1.5)}};
function extras(dt){const w=built('waf')?1:0,hid=foc&&foc!=='porte'||peek?0:1,S0=(k,v=1)=>ss(.93,1,uB[gi[k]])*v;U.waf.value+=(w-U.waf.value)*Math.min(1,dt*2);scans.forEach(m=>{m.visible=w&&hid&&uB[gi.porte]>.95});
 const run=folk.filter(q=>q.t==='bad'&&!q.hide&&q.pos&&(q.st==='check'||q.st==='exit'));for(let i=0;i<7;i++){const d=DR[i]??=(()=>{const a=pickOf([...LY.HUBS,'waf']);return{at:a,p:new T.Vector3(ND[a][0],13,ND[a][1]),a:0,q:null}})();const T9=i<run.length&&i<4?run[i].pos:null;if(T9)tmp.set(T9.x,T9.y+9.5,T9.z);else{if(!d.q||d.s>d.q.L){const to=pickOf(NK.filter(k=>!OUT.includes(k)&&k!==d.at));d.q=meas(poly(route(d.at,to)));d.at=to;d.s=0}d.s+=dt*6;along(d.q,d.s,tmp);tmp.y=12.5+i%3*1.6}const dx=tmp.x-d.p.x,dz=tmp.z-d.p.z;if(Math.hypot(dx,dz)>.3){const ta=Math.atan2(dx,dz);let q=ta-d.a;while(q>3.142)q-=6.283;while(q<-3.142)q+=6.283;d.a+=q*Math.min(1,dt*3)}d.p.lerp(tmp,Math.min(1,dt*(T9?3.2:1.6)));const s=S0('waf',hid)*1.05;at3(dron,i,d.p.x,d.p.y+Math.sin(now*3+i)*.25,d.p.z,d.a,s,Math.min(.25,Math.hypot(dx,dz)*.05));at3(dcone,i,d.p.x,d.p.y-.4,d.p.z,0,s)}
 TOW.forEach(([x,z],i)=>at3(cams,i,x,10.9,z,Math.atan2(-x,-z)+Math.sin(now*.6+i)*.9,S0('waf',hid)*1.15));HORN.forEach(([x,z],i)=>{const s=S0('events',hid);at3(horn,i,x,2.4,z,.4+i,s);const u=(now*.45+i*.13)%1;for(const q of[0,1]){const v=(u+q*.5)%1;at3(wave,i*2+q,x,8.6,z,0,s*(.6+v*2.8)*(v<.95?1:0),Math.PI/2)}});
 LY.CARTS.forEach(([x,z],i)=>at3(cart,i,x,2.4,z,.1,S0('biscuit',hid)*.95));KIO.forEach(([x,z],i)=>at3(kio,i,x,2.4,z,.12,S0('apim',hid)));SVC.forEach(([x,z],i)=>{for(let k=0;k<3;k++){const a=now*.5+k*2.094+i;at3(puzz,i*3+k,x+Math.cos(a)*4.4,17.4+Math.sin(now*1.4+k*2)*.5,z+Math.sin(a)*4.4,a*-1+1.57,S0('wasm',hid)*.95);puzz.setColorAt(i*3+k,CT.set(['#7b61ff','#ff8a70','#35cfe8'][k]))}});
 for(const m of[dron,dcone,cams,horn,wave,cart,kio,puzz]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 board.visible=uB[gi.obs]>.95&&!(foc&&foc!=='porte')&&!peek;hT-=dt;if(hT<0&&board.visible){hT=.45;const n=folk.filter(q=>q.t==='cit'&&!q.hide&&q.st!=='in'&&q.s>0).length;hist.push(n);thr.push(run.length);if(hist.length>70){hist.shift();thr.shift()}if(built('llm'))tok+=90+(Math.random()*260|0);if(built('events'))msg+=1+(Math.random()*3|0);if(built('apim')&&Math.random()<.04)abo++;drawB()}}
const drawB=()=>{const x=bctx,W=1536,H=720;x.fillStyle='#141c26';x.fillRect(0,0,W,H);x.textAlign='left';x.fillStyle='#f8af02';x.font='46px Dela';x.fillText('La ville en direct',36,74);x.fillStyle='#8fa3b5';x.font='700 28px Zen';x.fillText('données de la simulation',36,112);x.textAlign='right';x.fillStyle='#f7f3ea';x.font='46px Dela';x.fillText(ST.ok+' servies',920,74);x.textAlign='left';
 const gx=36,gy=140,gw=884,gh=544;x.fillStyle='#1b2633';x.fillRect(gx,gy,gw,gh);x.strokeStyle='#2a394a';x.lineWidth=2;for(let i=1;i<5;i++){x.beginPath();x.moveTo(gx,gy+gh*i/5);x.lineTo(gx+gw,gy+gh*i/5);x.stroke()}const mx=Math.max(20,...hist)*1.15,X=i=>gx+gw*(i/69),Y=v=>gy+gh-gh*v/mx;if(hist.length>1){x.beginPath();hist.forEach((v,i)=>i?x.lineTo(X(i),Y(v)):x.moveTo(X(0),Y(v)));x.strokeStyle='#f8af02';x.lineWidth=8;x.lineJoin='round';x.stroke();x.lineTo(X(hist.length-1),gy+gh);x.lineTo(gx,gy+gh);x.globalAlpha=.25;x.fillStyle='#f8af02';x.fill();x.globalAlpha=1;if(on.waf)thr.forEach((v,i)=>{if(v){x.fillStyle='#35cfe8';x.fillRect(X(i)-5,gy+gh-v*46,10,v*46)}})}x.font='700 32px Zen';x.fillStyle='#f8af02';x.fillText('Requêtes dans les rues',gx+20,gy+44);if(on.waf){x.fillStyle='#35cfe8';x.fillText('Contrôles en cours',gx+20,gy+86)}
 const M=(i,k,t,f)=>{const a=956+(i%2)*274,b=36+(i/2|0)*330,w=250,h=306,o=on[k];x.fillStyle=o?'#1b2633':'#141c26';x.fillRect(a,b,w,h);if(!o){x.setLineDash([12,10]);x.strokeStyle='#3c4c5d';x.lineWidth=4;x.strokeRect(a+3,b+3,w-6,h-6);x.setLineDash([]);x.fillStyle='#5f7386';x.font='700 30px Zen';x.fillText(t,a+18,b+46);x.font='700 27px Zen';x.fillText('Extension',a+18,b+150);x.fillText('retirée',a+18,b+184);return}x.fillStyle='#f7f3ea';x.font='700 30px Zen';x.fillText(t,a+18,b+46);f(a,b,w,h)};
 M(0,'waf','Menaces',(a,b)=>{const V=[caught[2],caught[4],caught[0]+caught[1],caught[3]],m=Math.max(3,...V);['SQL','Bots','Faux','IA'].forEach((n,i)=>{const h=150*V[i]/m;x.fillStyle=['#35cfe8','#7b61ff','#f8af02','#ff8a70'][i];x.fillRect(a+20+i*56,b+250-h,42,Math.max(6,h));x.fillStyle='#8fa3b5';x.font='700 22px Zen';x.fillText(n,a+18+i*56,b+284)})});
 M(1,'llm','Tokens d’IA',(a,b)=>{const p=(tok%24000)/24000;x.lineWidth=26;x.strokeStyle='#2a394a';x.beginPath();x.arc(a+125,b+190,78,Math.PI,0);x.stroke();x.strokeStyle=p>.8?'#ff8a70':'#7b61ff';x.beginPath();x.arc(a+125,b+190,78,Math.PI,Math.PI*(1+p));x.stroke();x.fillStyle='#f7f3ea';x.textAlign='center';x.font='42px Dela';x.fillText(Math.round(p*100)+' %',a+125,b+194);x.font='700 25px Zen';x.fillStyle='#8fa3b5';x.fillText('du budget',a+125,b+246);x.textAlign='left'});
 M(2,'events','Événements',(a,b)=>{x.fillStyle='#f8af02';x.font='62px Dela';x.fillText(String(msg),a+18,b+140);for(let i=0;i<12;i++){const h=18+60*Math.abs(Math.sin(i*1.7+now*1.3));x.fillRect(a+18+i*18,b+270-h,12,h)}});
 M(3,'apim','Abonnés',(a,b)=>{x.fillStyle='#ff8a70';x.font='62px Dela';x.fillText(String(abo),a+18,b+140);['Découverte','Standard','Partenaire'].forEach((n,i)=>{x.fillStyle=['#7fd6b5','#f8af02','#ff8a70'][i];x.fillRect(a+18,b+172+i*40,[190,130,70][i],16);x.fillStyle='#8fa3b5';x.font='700 20px Zen';x.fillText(n,a+18,b+208+i*40-2)})});btex.needsUpdate=true};
/* ---------- boucle ---------- */
const size=()=>{const w=innerWidth,h=innerHeight;asp=w/h;R.setPixelRatio(Math.min(devicePixelRatio,QP,w*h>1.6e6?1.4:2));R.setSize(w,h,false);cam.aspect=asp;if(k>=1&&folk.length){const w=foc?inside(foc):mode==='intro'&&step>=0&&step<ORDER.length?near(ORDER[step]):wide();Object.assign(C,{az:w.az,el:w.el,d:w.d,v:w.v});C.t.copy(w.t)}};
const DAY=new T.Color('#f8b62b'),NUIT=new T.Color('#1c2a4a'),SOIR=new T.Color('#d8634f'),c1=new T.Color('#fff0d8'),c2=new T.Color('#7f9cff');
function frame(rt){const dt=rt*SPD;now+=dt;U.t.value=now;if(mode==='intro')intro(dt);let mv=0;
 for(let i=0;i<NG;i++){const d=goal[i]-uB[i];if(d){uB[i]+=Math.sign(d)*Math.min(Math.abs(d),rt*spd[i]);mv=1}const g=(foc&&i===gi[foc]&&foc!=='porte'&&k>.25)||(peek&&i===gi.prison&&k>.2)?1:0,e=g-uC[i];if(e){uC[i]+=Math.sign(e)*Math.min(Math.abs(e),rt*1.5);mv=1}}
 for(let i=0;i<NG;i++){gD[i*4]=uB[i];gD[i*4+1]=uC[i]}gT.needsUpdate=true;studM.visible=view.d<450;U.al.value=uB.slice(0,NG).reduce((a,b)=>a+b,0)/NG;if(!foc&&!peek&&Math.max(...uC)===0)U.f.value=-1;if(mv)shad=2;if(shad>0){R.shadowMap.needsUpdate=true;shad--}
 for(const i in fineM)fineM[i].forEach(m=>m.visible=uC[i]>.02);crowd(dt);ambient(dt);fineRun(dt);extras(dt);moveCam(rt);
 signs.forEach(o=>{const{k:q,s,f}=o.userData,b=ss(.93,1,uB[typeof q==='number'?q:gi[q]]);let m=b;o.scale.setScalar(Math.max(.0001,s*m));const D=o.userData,P0=D.p,X=D.o;
  if(f==='dot'){const v=Math.sin(now*3.4-X.i*.9);o.scale.multiplyScalar(1+.2*v);o.position.y=P0[1]+Math.max(0,v)*.6}else if(f==='plug')o.position.x=P0[0]-X.a*1.5*ss(.1,.5,Math.sin(now*.9-X.i*1.05));else if(f==='scan')o.position.y=P0[1]+X.h*(.5-.5*Math.cos(now*.8));else if(f==='lock')o.position.y=P0[1]+1.7*ss(.55,.85,Math.sin(now*.7));else if(f==='beam')o.position.y=P0[1]+8*Math.sin(now*.9+P0[2]);else if(f==='wave')o.scale.multiplyScalar(1+.13*Math.max(0,Math.sin(now*2.6-X.i*1.1)));else if(f==='clip'){const u=(now*.14)%1,e=ss(0,.18,u)*(1-ss(.5,.7,u));o.position.y=P0[1]+e*4.4;o.rotation.z=-Math.PI/2*ss(.2,.45,u)*(u<.95?1:0)*(u>.5?1-ss(.5,.7,u):1)}else if(f==='drift')o.position.x=P0[0]+3*ss(.2,.7,Math.sin(now*.5));else if(f==='eye'){o.rotation.y=.35+Math.sin(now*.4)*.75;o.rotation.x=.18+Math.sin(now*.63)*.14;const bl=Math.sin(now*.83)>.985?.15:1;o.scale.y*=bl}else if(f==='term'){o.rotation.y=.4+Math.sin(now*.2)*.5;o.children.forEach(e=>{if(e.userData.cur)e.visible=Math.sin(now*6)>-.2})}else if(f==='flow'){const u=(now*.3)%1,pp=[[0,0],[4.6,0],[4.6,5],[8.6,6],[8.6,11]],n=Math.min(3,u*4|0),v=u*4-n;o.position.x=P0[0]+pp[n][0]+(pp[n+1][0]-pp[n][0])*v;o.position.y=P0[1]+(pp[n][1]+(pp[n+1][1]-pp[n][1])*v)*BH}else if(f==='dome')o.scale.multiplyScalar(1+.012*Math.sin(now*1.5+P0[0]))});
 const nt=mode==='free'?ss(.1,.5,Math.sin(now*.075-1.4)):0;night+=(nt-night)*Math.min(1,dt*1.2);if(window.__day)night=0;const n=night;U.night.value=n;n<.5?bg.lerpColors(DAY,SOIR,n*2):bg.lerpColors(SOIR,NUIT,n*2-1);key.intensity=2.55*(1-n)+.75*n;key.color.lerpColors(c1,c2,n);scene.environmentIntensity=.62*(1-n)+.2*n;pls.forEach(l=>l.intensity=n*190);
 const fk=foc||(peek&&'prison');if(fk){const b=GR[gi[fk]];inL.position.set(b.x+b.w/2,(b.lid??20)*BH*.55,b.z+b.d+9);inL.intensity=uC[gi[fk]]*130}else inL.intensity=0;
 if(k<1){k=Math.min(1,k+rt/dur);const e=E(k);C.t.lerpVectors(F0.t,T1.t,e);for(const q of['az','el','d','v'])C[q]=F0[q]+(T1[q]-F0[q])*e;C.d*=1+.1*Math.sin(e*Math.PI)}
 if(fol?.pos&&k>=1){const q=Math.min(1,rt*2.6);C.t.lerp(fol.pos,q);C.d+=(120-C.d)*Math.min(1,rt*1.8);C.el+=(.8-C.el)*q}if(peek&&now>peek){peek=null;setG(1.1);aim(wide(),2)}panel(dt);life(dt);infra.update(dt,{built:infraBuilt,ext:on,hidden:!!(foc&&foc!=='porte'||peek),events:[],surge:now<surgeT,cam:cam.position,layers:IL});
 const tt=now-tS,dr=calm||fol||peek?0:mode==='free'?(hands?0:Math.sin(tt*.05)*.35):mode==='intro'?tt*.045:Math.sin(tt*.35)*.04,az=C.az+dr+uAz,el=cl(C.el+uEl,.08,TILT_MAX),d=C.d*zoom;lastDr=dr;view.az=az;view.el=el;view.d=d;cam.position.set(C.t.x+Math.sin(az)*Math.cos(el)*d,C.t.y+Math.sin(el)*d,C.t.z+Math.cos(az)*Math.cos(el)*d);cam.lookAt(C.t);
 const w=innerWidth,h=innerHeight;const sbw=UI?UI.sb:0,bo=w<760,lsw=lessonCard.tick(rt)*(foc?0:1),ox=(asp<1?0:w*.25*C.v)-(bo?0:170*sbw)+(bo?0:208*lsw),oy=(asp<1?h*.25*C.v:0)+(bo?h*.23*Math.max(sbw,lsw):0);navbar.update(az);if(ox||oy)cam.setViewOffset(w,h,ox,oy,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix();
 const px=2*tan/Math.max(540,h)*.5,put=(s,o,m)=>{const q=s.material;q.opacity+=(o-q.opacity)*Math.min(1,rt*8);s.visible=q.opacity>.02;s.scale.set(s.userData.w*px*m,s.userData.h*px*m,1)},sm=asp<1?.62:1;
 {const T9=[];names.forEach((s,i)=>T9.push([s,mode==='free'&&!peek&&!fol&&uB[gi[ORDER[i]]]>.98&&k>.5,(hov===ORDER[i]?.4:.28)*sm,hov===ORDER[i]?-1:ORDER[i]==='porte'?0:1]));const far=C.d*zoom>400&&asp>=1;fam.forEach(f=>T9.push([f.s,mode==='free'&&far&&!foc&&!peek&&!fol&&isl.some(q=>q.kind===f.k&&uB[q.id]>.98),.3*sm,0]));svcT.forEach(s=>T9.push([s,mode==='free'&&!far&&!foc&&!peek&&!fol,.2*sm,2]));isl.forEach(q=>T9.push([q.s,(!far||q.cut>now)&&uB[q.id]>.98&&!foc&&!peek&&!fol,(q.cut>now?.28:.22)*sm,q.cut>now?0:2]));ent.forEach(s=>T9.push([s,mode==='free'&&!peek&&!fol,.22*sm,2]));if(spot&&(now>spT||foc||fol))spot=null;for(const k in addT)addT[k].forEach((s,i)=>{if(s.dyn){const w2=s.dyn==='dron'?{pos:DR[4]?.p}:s.dyn==='ai'?folk.find(w=>w.t==='ai'&&w.pos):folk.find(w=>w.t==='cit'&&!w.hide&&w.st==='go'&&w.s>6&&(s.dyn==='bub'?w.i%6===0:w.i%5===2));if(w2?.pos)s.position.lerp(tmp.copy(w2.pos).setY(w2.pos.y+(s.dyn==='dron'?2.5:6)),.2)}T9.push([s,spot===k&&on[k]&&!foc&&!peek,.34*sm,-2])});T9.sort((a,b)=>a[3]-b[3]);const K=[];cam.updateMatrixWorld();for(const q of T9){const[s,on1,m]=q;let v=on1&&TAGS;if(v){tmp.copy(s.position).project(cam);const x=tmp.x*w/2,y=-tmp.y*h/2,W2=s.userData.w*m*.24*Math.max(1,h/540)*(540/Math.max(540,h))*(h/540)/2+2,H2=s.userData.h*m*.24*(h/540)+2;v=!K.some(r=>Math.abs(r[0]-x)<r[2]+W2&&y>r[1]-r[3]&&y-H2<r[1]);if(v)K.push([x,y,W2,H2])}put(s,v?1:0,m)}}for(const q in rtags)rtags[q].forEach((s,i)=>put(s,foc===q&&room<0&&uC[gi[q]]>.9?(hf<0||hf===i?1:.25):0,(hf===i?.37:.29)*(asp<1?.72:1)));
 tagsB.forEach(s=>{const b=s.on&&!foc&&(!fol||s.own===fol);put(s,b?1:0,(mode==='free'?.27:.3)*sm)});UI?.tick(rt);TY.tick(dt);LS.tick(dt);XG.update(dt);R.render(scene,cam)}
/* ---------- gestes ---------- */
const pan=(dx,dy)=>{const f=2*tan*view.d/innerHeight,s=Math.sin(view.az),c=Math.cos(view.az),k2=1/Math.max(.35,Math.sin(view.el));C.t.x=cl(C.t.x-dx*c*f-dy*s*f*k2,...LY.PAN.x);C.t.z=cl(C.t.z+dx*s*f-dy*c*f*k2,...LY.PAN.z);k=1;clearTimeout(sync.t)};
const roomAt=e=>{if(!rooms[foc])return-1;m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m2,cam);let b=-1,bd=1e9;rooms[foc].forEach((r,i)=>{const p=ray.ray.intersectBox(new T.Box3(new T.Vector3(r.x0,r.y,r.z0),new T.Vector3(r.x1,r.y+4.8,r.z1)),tmp);if(p){const d=p.distanceTo(cam.position);if(d<bd){bd=d;b=i}}});return b};
const ray=new T.Raycaster(),m2=new T.Vector2(),hit=[];ORDER.forEach(q=>{const b=GR[gi[q]];hit.push([new T.Box3(new T.Vector3(b.x,0,b.z),new T.Vector3(b.x+b.w,TP[q]-4,b.z+b.d)),q])});small.forEach((s,i)=>0&&hit.push([new T.Box3(new T.Vector3(s.b.x,0,s.b.z),new T.Vector3(s.b.x+s.b.w,s.p[1],s.b.z+s.b.d)),'s'+i]));
const pick=e=>{m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m2,cam);let b='',bd=1e9;for(const[x,i]of hit){const p=ray.ray.intersectBox(x,tmp);if(p&&(i[0]==='s'&&!INFO[i]||(base(gi[i])))){const d=p.distanceTo(cam.position);if(d<bd){bd=d;b=i}}}return b};
const TILT_MIN=.1,TILT_MAX=1.5;

const turnView=(dx,dy)=>{
 touched();
 const limit=foc?.6:Infinity,tiltMin=foc?-.4:TILT_MIN-C.el,tiltMax=foc?.8:TILT_MAX-C.el;

 uAz=cl(uAz-dx*.005,-limit,limit);
 uEl=cl(uEl+dy*.004,tiltMin,tiltMax);
};

const zoomView=(factor,x,y)=>{
 const before=zoom;

 touched();
 zt=0;
 zoom=limitZoom(zoom*factor);

 if(foc||fol||mode!=='free'||k<1)return;

 m2.set(x/innerWidth*2-1,1-y/innerHeight*2);
 ray.setFromCamera(m2,cam);
 const distance=(4-ray.ray.origin.y)/ray.ray.direction.y;

 if(distance<=0)return;

 const point=ray.ray.at(distance,tmp),share=1-zoom/before;

 C.t.x=cl(C.t.x+(point.x-C.t.x)*share,...LY.PAN.x);
 C.t.z=cl(C.t.z+(point.z-C.t.z)*share,...LY.PAN.z);
};

const clickView=event=>{
 if(foc){
  const i=roomAt(event);

  if(i>=0)openRoom(i);

  return;
 }

 const i=pick(event);

 if((i&&i[0]!=='s')||INFO[i])open(i);
 else hov=i;
};

createControls(cv,{
 canPan:()=>mode==='free'&&!foc&&!peek,
 pan:(dx,dy)=>{
  touched();
  fol=null;
  pan(dx,dy);
 },
 turn:turnView,
 twist:angle=>{
  if(foc)return;

  touched();
  uAz+=angle;
 },
 zoom:zoomView,
 hover:event=>{
  hov=mode==='free'?pick(event):'';

  return Boolean(hov);
 },
 click:clickView,
});

const reorient=orientation=>{
 touched();
 fol=null;
 Object.assign(C,{az:view.az,el:view.el,d:view.d});
 aim({t:C.t.clone(),az:view.az,el:view.el,d:view.d,v:0,...orientation},.6);
};

const navbar=createNavbar({
 left:()=>host.nav('left'),
 right:()=>host.nav('right'),
 in:()=>host.nav('in'),
 out:()=>host.nav('out'),
 north:()=>reorient({az:0}),
 top:()=>reorient({el:TILT_MAX}),
 home:()=>host.home(),
});

const KD=new Set(),KM={KeyW:1,KeyA:1,KeyS:1,KeyD:1,KeyQ:1,KeyE:1,ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1};addEventListener('keyup',e=>e.key==='Meta'?KD.clear():KD.delete(e.code));addEventListener('blur',()=>KD.clear());addEventListener('keydown',e=>{if(mode==='free'&&!foc&&KM[e.code]&&!e.ctrlKey&&!e.metaKey){KD.add(e.code);e.preventDefault();return}if(e.key==='Escape')room>=0?closeRoom():foc?closeP():mode==='intro'&&endIntro();if(foc&&e.key==='ArrowRight')turn(1);if(foc&&e.key==='ArrowLeft')turn(-1);if(mode==='intro'&&e.key==='ArrowRight')next()});addEventListener('resize',size);
let prev=0,ac=0,fc=0,lq=0;function loop(t){const raw=(t-prev)/1000||.016,dt=Math.min(.05,raw);prev=t;if(raw<.5){ac+=raw;if(++fc===60){if(ac/fc>1/36&&lq<3){lq++;R.setPixelRatio(Math.min(devicePixelRatio,[1.2,1,.75][lq-1]));R.setSize(innerWidth,innerHeight,false)}ac=fc=0}}frame(dt);requestAnimationFrame(loop)}
(async()=>{for(const f of[new FontFace('Dela',f1),new FontFace('Zen',f2,{weight:'700'}),new FontFace('Zen',f3,{weight:'500'})]){await f.load();document.fonts.add(f)}await props();names=ORDER.map(q=>{const b=GR[gi[q]],s=tag(INFO[q][0],'n');s.position.set(b.x+b.w/2,TP[q],b.z+b.d/2);return s});svcT=small.map(s=>{const t=tag(s.n,'r');t.position.set(...s.p);return t}).concat(LY.ADMIN_GATES.map(([x,z])=>{const t=tag('Accès administrateurs','r');t.position.set(x,15,z);return t}));for(let i=0;i<NB;i++){const s=tag(BAD[i%TH.length][0],'b');s.kind=i%TH.length;tagsB.push(s)}
 size();R.shadowMap.autoUpdate=false;lifeInit();infra.init(scene,INFRA_L,{plain,splash});extrasInit();people();sync();UI=initUI(host);UI.scenarios(()=>[...LS.provider(),...TY.provider()]);startIntro();frame(.016);cv.style.opacity=1;document.body.classList.add('ok');
 if(window.__hold){window.__frame=frame;window.__infra=infra;window.__api={ty:TY,xtest(k){folk.forEach(w=>{if(w.t==='cit'||w.t==='bad'||w.t==='ai'){w.hide=1;w.idle=1;w.off=1}});const w=folk.find(w=>w.t==='bad'&&w.kind===k);w.off=0;w.auto=0;w.hide=0;w.idle=1;w.xs=null;w.st='roam';w.o=0;w.v=0;w.unban=0;w.to='f0';w.ns=route('g','f0');w.r=meas(poly(w.ns));XG.route(w);w.s=.3;fol=null;hot=1e9;return TH[k].exit},xst(){const q=folk.find(w=>w.t==='bad'&&!w.hide);return{st:q?.st??'x',t:q?.xs?.plan?+(q.xs.t-q.xs.rt0).toFixed(3):0,dur:q?.xs?.plan?.dur??0,ref:ST.ref,fx:XG.EX.stats(),invalid:XG.EX.stats().invalid}},pos:()=>[C.t.x,C.t.z,view.az,view.d].map(v=>+v.toFixed(1)).join(' '),room:i=>openRoom(i),see:k=>$('z-'+k).click(),loose,hire,pk:()=>!!peek,cut:()=>$('b-prov').click(),tog:k=>$('x-'+k).click(),fol:()=>fol&&fol.st,cam:(x,y,z,d,az,el)=>{C.t.set(x,y,z);C.d=d;C.az=az;C.el=el;k=1;tS=now},day(){window.__day=1},open,closeP,endIntro,next,full(){endIntro();uB.fill(1);goal.fill(1)},run(n,d=.05){for(let i=0;i<n;i++){const r=R.render;R.render=()=>{};R.shadowMap.needsUpdate=false;frame(d);R.render=r}shad=2;frame(.016)},st:()=>({folk:folk.filter(w=>w.t==='bad').map(w=>w.st+(w.hide?'h':'')).join(),jailed,tris:R.info.render.triangles,calls:R.info.render.calls})}}else requestAnimationFrame(t=>{prev=t;loop(t)})})();
