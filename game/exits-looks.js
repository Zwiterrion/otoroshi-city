/* Objets portés par les suspects ajoutés par ce module (loupe, cartes, jeton). Les cinq premiers (key pass bomb mask bot) existent déjà dans app.js. */
export function lookGeos(T){
 const bx=(w,h,d,x=0,y=0,z=0)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
 const merge=gs=>{const p=[],n=[];gs.forEach(g=>{g=g.index?g.toNonIndexed():g;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g};
 return{
  lens:[merge([new T.TorusGeometry(.5,.12,8,18).translate(0,.5,0),new T.CylinderGeometry(.09,.09,.9,8).rotateZ(.6).translate(-.62,-.15,0),new T.CircleGeometry(.4,16).translate(0,.5,.02)]),'#2d8c8c',4],
  cards:[merge([bx(1.1,.7,.08,0,0,0).rotateZ(.12),bx(1.1,.7,.08,.12,.1,.1).rotateZ(-.08),bx(1.1,.7,.08,-.1,.18,.2).rotateZ(.2),bx(.6,.1,.04,0,.18,.26)]),'#ff8a70',4],
  card:[merge([bx(1.5,.95,.1),bx(1.5,.22,.12,0,.2,0),bx(.4,.14,.12,-.4,-.25,0)]),'#eda394',4],
  token:[merge([new T.CylinderGeometry(.7,.7,.2,18).rotateX(Math.PI/2),new T.SphereGeometry(.12,8,6).translate(.2,.15,.12),new T.SphereGeometry(.12,8,6).translate(-.25,-.1,.12),bx(.1,.9,.24,.05,0,0).rotateZ(.5)]),'#8a5430',4]}}
