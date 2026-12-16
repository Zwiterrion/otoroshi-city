/* Schéma et validateur des recettes de disparition. Aucune dépendance : utilisé par exits.js et par tools/validate-exits.mjs.
   Une recette est une donnée : verbes fermés, 2,0 s au plus, 10 étapes au plus, 40 particules par burst, calm obligatoire. */
export const VERBS=['scale','rise','spin','move','prop','burst','flash','shake','hide','lob','stamp','clone','attach'];
/* verbes autorisés dans la variante calm (prefers-reduced-motion) : pas de mouvement brusque, pas de particules */
export const CALM_VERBS=['scale','hide','stamp','flash','prop'];
export const LIMITS={duration:2.0,steps:10,burst:40,burstTotal:120,calmDuration:0.9,calmSteps:5,parts:12,clones:12};
export const PALETTE={saf:'#f8af02',ink:'#2e3031',wt:'#f7f3ea',cyan:'#35cfe8',violet:'#7b61ff',red:'#e2371c',menthe:'#7fd6b5',coral:'#ff8a70',honey:'#e8a317',brown:'#8a5430',sky:'#a9dcea',pink:'#eda394',teal:'#2d8c8c',steel:'#b9b7b0',skin:'#f2c39a'};
export const ANCHORS=['@actor','@ciel','@controle','@devant','@derriere','@cote','@sol'];
export const BURSTS=['confetti','honey','keys','crumb','spark','coin','pixel'];
export const SHAPES=['box','cyl','sph','tor'];
export const EASES=['lin','in','out','inout','back'];
export const LAYOUTS=['pins','row','ring'];
const DASH=/[\u2013\u2014\u2015]/; /* tirets longs interdits dans tout texte (échappés pour que ce fichier n'en contienne pas) */
const isNum=x=>typeof x==='number'&&Number.isFinite(x),isVec=v=>Array.isArray(v)&&v.length===3&&v.every(isNum);
const isCol=c=>typeof c==='string'&&(c in PALETTE||/^#[0-9a-fA-F]{6}$/.test(c));
const isPos=p=>isVec(p)||(typeof p==='string'&&ANCHORS.includes(p));
const KEYS={
 scale:['to','ease'],rise:['h','ease'],spin:['turns','axis','ease'],move:['to','by','ease','scatter'],lob:['to','by','h','ease','scatter'],shake:['amp','hz'],hide:[],
 prop:['id','parts','at','attach','scale','grow'],clone:['id','n','layout','gap','at','parts'],attach:['to','at','rigid'],
 burst:['kind','n','at','speed','spread','up','area','colors','size','life'],flash:['color','at','size'],stamp:['text','at','color','size','rise']};
const ANIM=['scale','rise','spin','move','lob','shake']; /* ces verbes exigent t1 > t0 */
export function validateExit(r,{strictCalm=true}={}){
 const e=[],id=r?.id??'?',bad=m=>e.push(id+' : '+m);
 if(!r||typeof r!=='object')return['recette absente'];
 if(r.kind!=='exit')bad('kind doit valoir "exit"');
 if(typeof r.id!=='string'||!/^[a-z0-9-]+$/.test(r.id))bad('id en kebab-case requis');
 if(!r.name||typeof r.name.fr!=='string')bad('name.fr requis');
 if(!isNum(r.duration)||r.duration<=0||r.duration>LIMITS.duration)bad('duration doit être dans ]0, '+LIMITS.duration+'] s');
 if(!Array.isArray(r.steps)||!r.steps.length)bad('steps requis');
 else if(r.steps.length>LIMITS.steps)bad('plus de '+LIMITS.steps+' étapes ('+r.steps.length+')');
 let total=0;
 const steps=(L,dur,allowed,tag)=>{const ids=new Set(['actor']);L.forEach((s,i)=>{const w=tag+' étape '+i+' ('+s?.do+')';
  if(!s||!VERBS.includes(s.do)){bad(w+' : verbe inconnu');return}
  if(!allowed.includes(s.do))bad(w+' : verbe interdit ici');
  for(const k of Object.keys(s))if(!['do','t0','t1','target',...KEYS[s.do]].includes(k))bad(w+' : paramètre inconnu "'+k+'"');
  if(!isNum(s.t0)||s.t0<0||s.t0>dur)bad(w+' : t0 hors de [0, duration]');
  if(s.t1!==undefined&&(!isNum(s.t1)||s.t1<s.t0||s.t1>dur+1e-9))bad(w+' : t1 hors de [t0, duration]');
  if(ANIM.includes(s.do)&&!(isNum(s.t1)&&s.t1>s.t0))bad(w+' : t1 > t0 requis');
  if(s.target!==undefined&&typeof s.target!=='string')bad(w+' : target doit être un id');
  if(s.ease!==undefined&&!EASES.includes(s.ease))bad(w+' : ease inconnu');
  const pos=(k,v)=>{if(v!==undefined&&!isPos(v))bad(w+' : '+k+' doit être [x,y,z] ou une ancre '+ANCHORS.join(' '))};
  switch(s.do){
   case'scale':if(!(isNum(s.to)||isVec(s.to)))bad(w+' : to numérique ou [x,y,z]');break;
   case'rise':if(!isNum(s.h))bad(w+' : h numérique');break;
   case'spin':if(!isNum(s.turns))bad(w+' : turns numérique');if(s.axis!==undefined&&!['x','y','z'].includes(s.axis))bad(w+' : axis x, y ou z');break;
   case'move':case'lob':pos('to',s.to);if(s.by!==undefined&&!isVec(s.by))bad(w+' : by [x,y,z]');if(s.to===undefined&&s.by===undefined)bad(w+' : to ou by requis');if(s.do==='lob'&&!isNum(s.h))bad(w+' : h (hauteur de l’arc) requis');break;
   case'shake':if(!isNum(s.amp)||s.amp<0||s.amp>2)bad(w+' : amp dans [0, 2]');break;
   case'prop':case'clone':{
    if(typeof s.id!=='string')bad(w+' : id requis');else if(ids.has(s.id))bad(w+' : id déjà utilisé');else ids.add(s.id);
    pos('at',s.at);
    if(s.do==='prop'||s.parts){if(!Array.isArray(s.parts)||!s.parts.length||s.parts.length>LIMITS.parts)bad(w+' : parts entre 1 et '+LIMITS.parts);else s.parts.forEach((p,j)=>{if(!SHAPES.includes(p.shape)||!Array.isArray(p.size)||!p.size.every(isNum)||!isVec(p.at)||!isCol(p.color)||(p.rot&&!isVec(p.rot))||(p.alpha!==undefined&&!(isNum(p.alpha)&&p.alpha>0&&p.alpha<=1)))bad(w+' : part '+j+' invalide (shape, size, at, color, rot?, alpha?, glow?)')})}
    if(s.do==='clone'){if(!Number.isInteger(s.n)||s.n<1||s.n>LIMITS.clones)bad(w+' : n entre 1 et '+LIMITS.clones);if(!LAYOUTS.includes(s.layout))bad(w+' : layout '+LAYOUTS.join(' '))}
    if(s.attach!==undefined&&s.attach!=='actor')bad(w+' : attach vaut "actor"');break}
   case'attach':if(!s.target)bad(w+' : target requis');if(s.to!=='actor')bad(w+' : to vaut "actor"');if(!isVec(s.at))bad(w+' : at [x,y,z]');break;
   case'burst':if(!BURSTS.includes(s.kind))bad(w+' : kind '+BURSTS.join(' '));if(!Number.isInteger(s.n)||s.n<1||s.n>LIMITS.burst)bad(w+' : n entre 1 et '+LIMITS.burst);else total+=s.n;pos('at',s.at);if(s.colors&&!(Array.isArray(s.colors)&&s.colors.every(isCol)))bad(w+' : colors');break;
   case'flash':if(!isCol(s.color))bad(w+' : color');pos('at',s.at);break;
   case'stamp':if(typeof s.text!=='string'||!s.text||s.text.length>28)bad(w+' : text de 1 à 28 caractères (peut contenir {code})');pos('at',s.at);if(s.color&&!isCol(s.color))bad(w+' : color');break}
  if(s.target&&s.target!=='actor'&&!ids.has(s.target)&&!['prop','clone'].includes(s.do))bad(w+' : cible "'+s.target+'" non créée avant');
 })};
 if(Array.isArray(r.steps)&&isNum(r.duration)){steps(r.steps,r.duration,VERBS,'steps');if(total>LIMITS.burstTotal)bad('somme des bursts '+total+' > '+LIMITS.burstTotal)}
 const c=r.calm;
 if(!c||typeof c!=='object')bad('calm obligatoire (variante prefers-reduced-motion)');
 else{if(!isNum(c.duration)||c.duration<=0||c.duration>LIMITS.calmDuration)bad('calm.duration dans ]0, '+LIMITS.calmDuration+'] s');
  if(!Array.isArray(c.steps)||!c.steps.length||c.steps.length>LIMITS.calmSteps)bad('calm.steps entre 1 et '+LIMITS.calmSteps);
  else if(isNum(c.duration)){steps(c.steps,c.duration,CALM_VERBS,'calm');if(strictCalm&&!c.steps.some(s=>s.do==='hide'||(s.do==='scale'&&s.to===0)))bad('calm doit faire disparaître l’acteur (hide ou scale 0)')}}
 (function walk(o){if(typeof o==='string'){if(DASH.test(o))bad('tiret long interdit : "'+o+'"')}else if(o&&typeof o==='object')for(const k in o)walk(o[k])})(r);
 return e}
/* threats.json : chaque menace pointe une recette et un contrôle, avec le vrai code de réponse */
export function validateThreats(L,exitIds){const e=[],seen=new Set();
 for(const t of L){const w=(t?.id??'?')+' : ';
  if(seen.has(t.id))e.push(w+'id en double');seen.add(t.id);
  if(!exitIds.includes(t.exit))e.push(w+'exit "'+t.exit+'" inconnu');
  if(!['core','waf','llm','biscuit'].includes(t.need))e.push(w+'need core|waf|llm|biscuit');
  if(!['gate','bridge'].includes(t.at))e.push(w+'at gate|bridge');
  if(!t.wire||typeof t.wire.code!=='string'||typeof t.wire.verified!=='boolean')e.push(w+'wire.code et wire.verified requis');
  if(!t.control?.id||!isCol(t.control.color))e.push(w+'control.id et control.color requis');
  if(!Array.isArray(t.source)||!t.source.length)e.push(w+'source obligatoire');
  if(!t.tip?.fr)e.push(w+'tip.fr requis');
  (function walk(o){if(typeof o==='string'){if(DASH.test(o))e.push(w+'tiret long interdit')}else if(o&&typeof o==='object')for(const k in o)walk(o[k])})(t)}
 return e}
