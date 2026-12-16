/* Adaptateur : layout.js (monde) vers la forme lue par la mini-carte (ui-map.js). */
export const uiLayout=LY=>({world:LY.WORLD,quartiers:LY.QUARTIERS,blocs:LY.BLOCS,quai:LY.QUAI,ports:LY.PORTS,causeway:LY.CAUSEWAY,
 bat:Object.entries(LY.BAT).filter(([,b])=>typeof b.x==='number').map(([id,b])=>({id,q:b.q,x:b.x,z:b.z,w:b.w,d:b.d})),
 svc:LY.SVCS.map(s=>({id:s.id,x:s.x,z:s.z,w:s.w,d:s.d})),
 iles:Object.fromEntries(Object.entries(LY.ILES).map(([k,L])=>[k,L.map(([n,x,z])=>[n,x,z])])),
 rues:[...LY.STREETS.map(([a,b,c,d,w])=>[a,b,c,d,w>=16?'a':'r']),...LY.BRIDGES.map(q=>[q.a[0],q.a[1],q.b[0],q.b[1],'p'])]});
