/* Sidebar unique de commandes. Remplace #bar, #nums, #ext, #nav et #tip.
   app.js appelle  const UI=initUI(host)  une fois, puis  UI.tick(dt)  à chaque image,
   et lit UI.sb (0 à 1) pour décaler le centre de la vue (170 px sur ordinateur, 23 % de la hauteur sur mobile).

   Contrat de `host` (tout est optionnel sauf view, goTo, flyTo, home) :
     layout            objet layout.json (voir ui-map.js) ; sinon legacy:{...} sert à en fabriquer un (layout-v7.js)
     view()            {x,z,az,el,d,tan}  cible et orbite de la caméra
     goTo(x,z,mode)    'fly' (vol court) ou 'pan' (immédiat, pour le glisser)
     flyTo(x,z,d)      voyage rapide (vol de 0,8 s + distance/300)
     home()            vue d'ensemble ;  nav('left'|'right'|'in'|'out')
     live()            {cit:[[x,z]],bad:[],veh:[],rame:[]}
     stats()           {ok,ref,miss,jail}
     ext{list(),toggle(k),see(k)}   list : [{k,name,on,desc,off}]
     followables{cit,bad,veh,rame}  chacun ()=>objet suivable (avec .pos) ou null ;  follow(o), stop(), fol()
     nameOf(noeud), badName(kind)   pour la fiche d'une ligne ; un objet peut aussi porter .fiche (texte ou fonction)
     threats()         [{k,name,ok}] ; loose(k)
     incidents()       [{id:'surge'|'llm'|'be',ok}] ; incident(id)
     agents{get(),min,max,set(n)} ; setSpeed(v) ; setQuality(i) ; replay() ; lang(l)
     layers{rues,autoroutes,metro,tuyaux,etiquettes}  fonctions (on)=>void ; absentes = interrupteur grisé
     collector{coverage(),counters(),exporters(),toggle(k)}  sinon la section dit que le collecteur n'est pas branché
   API renvoyée : {sb, tick(dt), refresh(), setLayout(L), scenarios(provider), shut(bool)}
   Scénarios : provider = ()=>[{id,nom,texte,etat,bouton,action}] fourni par le module tycoon. */
import css from './ui.css';
import {EN} from './ui-i18n.js';
import {SIZE,fit,toWorld,drawStatic,drawLive} from './ui-map.js';
import {legacyLayout} from './layout-v7.js';
const REPO='https://github.com/MAIF/otoroshi';/* à remplacer par l'adresse du repo public de la ville */
const SPEEDS=[[0,'Pause'],[.5,'×0,5'],[1,'×1'],[2,'×2'],[4,'×4']],QUAL=['Haute','Moyenne','Basse'],LAYERS=[['rues','Rues'],['autoroutes','Autoroutes'],['metro','Métro'],['tuyaux','Tuyaux'],['etiquettes','Étiquettes']];
const h=(tag,a={},...kids)=>{const e=document.createElement(tag);for(const k in a){const v=a[k];if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}for(const c of kids.flat(2))if(c!=null&&c!==false)e.append(c);return e};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
export function initUI(host){
 const st=document.createElement('style');st.textContent=css;document.head.append(st);
 let L=host.layout??legacyLayout(host.legacy),F=fit(L),lang='fr',tab='ville',shut=innerWidth<760,sb=0,sbT=0,acc=0,mapAcc=0,mapDirty=true,scen=null;
 const open=new Set(innerWidth<760?['carte']:['carte','quartiers']),lay={rues:1,autoroutes:1,metro:1,tuyaux:1,etiquettes:1},cfg={speed:2,quality:0},RF=[];
 const t=s=>lang==='en'?EN[s]??s:s,bottom=()=>innerWidth<760;
 const root=h('aside',{id:'sb','aria-label':'Commandes de la ville',role:'complementary'}),handle=h('button',{id:'sb-open',type:'button','aria-controls':'sb','aria-expanded':'false',onclick:()=>fold(false)}),live=h('p',{class:'sb-sr',role:'status','aria-live':'polite',id:'sb-live'});
 document.body.append(root,handle,live);
 const say=m=>{live.textContent='';setTimeout(()=>live.textContent=m,30)};
 const base=document.createElement('canvas'),bctx=base.getContext('2d');let cv,cx,dpr=1;
 /* ---- plie et déplie ---- */
 function fold(v){shut=v;root.classList.toggle('shut',v);root.inert=v;handle.setAttribute('aria-expanded',String(!v));handle.textContent=t('Commandes');const f=root.querySelector('.sb-fold');if(f){f.setAttribute('aria-expanded',String(!v))}(v?handle:f)?.focus({preventScroll:true})}
 /* ---- composants ---- */
 const seg=(id,label,items,get,set)=>{const g=h('div',{class:'sb-seg',role:'radiogroup','aria-label':t(label),id});const bs=items.map(([v,txt],i)=>h('button',{type:'button',role:'radio',id:id+'-'+i,'aria-checked':String(get()===v),tabindex:get()===v?0:-1,onclick:()=>pick(i),onkeydown:e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();pick((i+d+items.length)%items.length,1)}}},t(txt)));
  const pick=(i,f)=>{set(items[i][0],i);bs.forEach((b,j)=>{b.setAttribute('aria-checked',String(j===i));b.tabIndex=j===i?0:-1});if(f)bs[i].focus()};g.append(...bs);return g};
 const sw=(id,name,on,desc,fn,extra)=>{const i=h('i'),b=h('button',{type:'button',role:'switch',id,'aria-checked':String(!!on),onclick:fn},i,h('b',{},name)),d=h('div',{class:'sb-sw'+(on?'':' off')},b,extra,h('span',{},desc));return d};
 const sec=(id,title,body)=>{const o=open.has(id),hd=h('button',{type:'button',class:'sb-h',id:'sbh-'+id,'aria-expanded':String(o),'aria-controls':'sbp-'+id},t(title),h('span',{class:'sb-ch','aria-hidden':'true'})),pn=h('div',{class:'sb-in',id:'sbp-'+id,role:'region','aria-labelledby':'sbh-'+id,hidden:!o},body);
  hd.onclick=()=>{const v=hd.getAttribute('aria-expanded')!=='true';hd.setAttribute('aria-expanded',String(v));pn.hidden=!v;v?open.add(id):open.delete(id);if(id==='carte')mapDirty=true};return h('section',{class:'sb-sec'},h('h2',{},hd),pn)};
 /* ---- sections ---- */
 const Q=()=>Object.values(L.quartiers??{}).slice(0,6);
 const travel=i=>{const q=Q()[i];if(!q)return;host.flyTo(q.cam[0],q.cam[1],q.cam[2]);say(t('Quartier')+' : '+q.nom)};
 const overview=()=>{host.home();say(t('Vue d’ensemble'))};
 function sCarte(){
  cv=h('canvas',{id:'sb-map',width:SIZE[0]*(dpr=Math.min(2,devicePixelRatio||1)),height:SIZE[1]*dpr,tabindex:'0',role:'application','aria-roledescription':'mini-carte','aria-label':t('Mini-carte de la ville. Clic ou glisser pour y aller, flèches pour déplacer la caméra.')});cx=cv.getContext('2d');
  const go=(e,m)=>{const r=cv.getBoundingClientRect(),[x,z]=toWorld(F,(e.clientX-r.left)/r.width*SIZE[0],(e.clientY-r.top)/r.height*SIZE[1]);host.goTo(x,z,m)};let dn=0;
  cv.onpointerdown=e=>{if(e.button)return;dn=1;try{cv.setPointerCapture(e.pointerId)}catch{}go(e,'fly')};cv.onpointermove=e=>{if(dn&&e.buttons)go(e,'pan')};cv.onpointerup=cv.onpointercancel=()=>{dn=0};
  cv.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();const v=host.view(),s=L.world.GX*.05;host.goTo(v.x+d[0]*s,v.z+d[1]*s,'pan')};
  const lg=h('ul',{class:'sb-leg','aria-label':t('Légende')},...[['#2e3031','Habitants'],['#e2371c','Suspects'],['#f8af02','Véhicules'],['#35cfe8','Rames']].map(([c,n])=>h('li',{},h('i',{style:'background:'+c}),t(n))));
  const nb=[['v-l','Tourner à gauche','↺','left'],['v-r','Tourner à droite','↻','right'],['v-in','Zoomer','+','in'],['v-out','Dézoomer','−','out']].map(([id,l,g,a])=>h('button',{type:'button',id,'aria-label':t(l),title:t(l),onclick:()=>host.nav(a)},g));
  nb.push(h('button',{type:'button',id:'v-home',onclick:overview},t('Recentrer')));mapDirty=true;
  return[cv,lg,h('div',{class:'sb-row'},nb),h('p',{class:'sb-note'},t('Glisser : se déplacer. Clic droit : tourner. Molette : zoomer. Touches WASD et QE.'))]}
 function sQuart(){const qs=Q(),g=h('div',{class:'sb-grid'},...qs.map((q,i)=>h('button',{type:'button',id:'q-'+(i+1),onclick:()=>travel(i)},h('span',{class:'sb-k','aria-hidden':'true',style:'background:'+q.c+';color:#2e3031'},String(i+1)),q.nom)),h('button',{type:'button',id:'q-0',class:'sb-wide',onclick:overview},h('span',{class:'sb-k','aria-hidden':'true'},'0'),t('Vue d’ensemble')));
  g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-keyshortcuts',b.id.slice(2)));return[g,h('p',{class:'sb-note'},t('Les touches 1 à 6 et 0 font la même chose.'))]}
 function sExt(){const wrap=h('div'),E=host.ext.list();for(const e of E){const see=h('button',{type:'button',class:'sb-see',id:'z-'+e.k,'aria-label':t('Voir l’effet')+' : '+e.name,onclick:()=>host.ext.see(e.k)},t('Voir')),d=sw('x-'+e.k,e.name,e.on,e.on?'':e.off,()=>{host.ext.toggle(e.k);refresh()},see);wrap.append(d);
   RF.push(()=>{const c=host.ext.list().find(q=>q.k===e.k);if(!c)return;const b=d.querySelector('[role=switch]');b.setAttribute('aria-checked',String(!!c.on));d.classList.toggle('off',!c.on);d.querySelector('span').textContent=c.on?'':c.off;see.disabled=!c.on})}return wrap}
 let fiche,stopB,fb={};
 const describe=o=>{if(!o)return'';if(o.fiche)return typeof o.fiche==='function'?o.fiche():o.fiche;if(o.label)return o.label;
  if(o.t==='bad'){const n=host.badName?.(o.kind)??t('Suspect');return n+', '+({roam:t('cherche une faille'),check:t('au contrôle'),exit:t('il disparaît')}[o.st]??o.st)}
  if(o.t==='cit')return t('Requête')+' '+o.i+', '+(o.st==='in'?t('traitée chez')+' ':t('en route vers')+' ')+(host.nameOf?.(o.to)??o.to);
  if(o.t==='pat')return t('Garde au poste');if(o.t==='ai')return t('Agent IA, en tournée');return t('Suivi en cours')};
 const KINDS=[['cit','Un habitant','Aucun habitant à suivre pour le moment.'],['bad','Un suspect','Aucun suspect en ville. Lâchez-en un dans Menaces.'],['veh','Un véhicule','Aucun véhicule pour le moment.'],['rame','Une rame','Aucune rame pour le moment.']];
 function sHab(){fiche=h('p',{class:'sb-fiche',id:'sb-fiche','aria-live':'off',role:'group','aria-label':t('Fiche de l’élément suivi')},t('Rien de suivi.'));
  stopB=h('button',{type:'button',id:'sb-stop',hidden:true,onclick:()=>{host.stop();say(t('Suivi arrêté'));refresh()}},t('Arrêter (Échap)'));
  const bs=KINDS.map(([k,n,none])=>{const b=h('button',{type:'button',id:'f-'+k,onclick:()=>{const o=host.followables?.[k]?.();if(!o){fiche.textContent=t(none);fiche.title='';say(t(none));return}host.follow(o);say(t('Suivi')+' : '+describe(o));refresh()}},t(n));fb[k]=b;return b});
  RF.push(()=>{for(const[k]of KINDS){const no=!host.followables?.[k];fb[k].disabled=no;fb[k].title=no?t('Pas encore dans cette ville'):''}const o=host.fol?.(),was=fiche.classList.contains('on'),s=o?describe(o):was?t('Rien de suivi.'):null;if(s!==null&&fiche.textContent!==s){fiche.textContent=s;fiche.title=s}fiche.classList.toggle('on',!!o);stopB.hidden=!o});
  return[h('div',{class:'sb-grid'},bs),fiche,h('div',{class:'sb-row'},stopB)]}
 function sRes(){const w=h('div');for(const[k,n]of LAYERS){const ok=!!host.layers?.[k],b=sw('l-'+k,t(n),lay[k],'',()=>{lay[k]=lay[k]?0:1;host.layers[k](!!lay[k]);b.querySelector('[role=switch]').setAttribute('aria-checked',String(!!lay[k]));b.classList.toggle('off',!lay[k]);mapDirty=true;say(t(n)+' : '+t(lay[k]?'affiché':'masqué'))});const s=b.querySelector('[role=switch]');if(!ok){s.disabled=true;s.title=t('Pas encore dans cette ville')}w.append(b)}return w}
 function sCol(){const C=host.collector;if(!C)return h('p',{class:'sb-empty'},t('Le collecteur n’est pas encore branché à cette ville.'));
  const m=h('div',{class:'sb-meter',role:'progressbar','aria-label':t('Couverture'),'aria-valuemin':'0','aria-valuemax':'100'},h('b')),pc=h('span'),cn=h('dl',{class:'sb-cnt'}),ex=h('div');
  const nm=[['recus','Reçus'],['tries','Triés'],['tampon','En tampon'],['expedies','Expédiés']],dd={};for(const[k,n]of nm){const d=h('dd',{},'0');dd[k]=d;cn.append(h('div',{},h('dt',{},t(n)),d))}
  const exs=C.exporters();for(const e of exs){const d=sw('e-'+e.k,e.name,e.on,'',()=>{C.toggle(e.k);refresh()});ex.append(d);RF.push(()=>{const c=C.exporters().find(q=>q.k===e.k);if(c){d.querySelector('[role=switch]').setAttribute('aria-checked',String(!!c.on));d.classList.toggle('off',!c.on)}})}
  RF.push(()=>{const v=Math.round(C.coverage()*100);m.setAttribute('aria-valuenow',v);m.firstChild.style.width=v+'%';pc.textContent=t('Couverture')+' : '+v+' %';const c=C.counters();for(const[k]of nm)dd[k].textContent=c[k]??0});
  return[C.view?h('button',{type:'button',id:'c-go',class:'sb-wide',onclick:()=>{C.view();say(t('Voyage au collecteur'))}},t('Aller au collecteur')):null,h('p',{class:'sb-sub'},pc),m,cn,h('p',{class:'sb-sub'},t('Exporters')),ex]}
 function sInc(){const I=[['surge','b-surge','Pic de trafic'],['llm','b-prov','Panne d’IA'],['be','b-back','Panne backend']],bs=I.map(([id,bid,n])=>h('button',{type:'button',id:bid,onclick:()=>{host.incident(id);say(t(n))}},t(n)));
  RF.push(()=>{const s=host.incidents();I.forEach(([id],i)=>{const q=s.find(a=>a.id===id);bs[i].disabled=!q||!q.ok})});return[h('div',{class:'sb-grid'},bs),h('p',{class:'sb-note'},t('Observez comment la ville réagit.'))]}
 const TID=['b-key','b-pass','b-sql','b-prompt','b-bot'];
 function sMen(){const T=host.threats(),bs=T.map(q=>h('button',{type:'button',id:TID[q.k]??'b-t'+q.k,onclick:()=>{host.loose(q.k);say(q.name);refresh()}},q.name));
  RF.push(()=>{const s=host.threats();s.forEach((q,i)=>bs[i].disabled=!q.ok)});return[h('div',{class:'sb-grid'},bs),h('p',{class:'sb-note'},t('Chaque suspect est suivi par la caméra dès qu’il entre.'))]}
 function sSet(){const ag=host.agents,out=h('output',{id:'nag','aria-live':'polite'},String(ag?.get()??0)),
   mn=h('button',{type:'button',id:'ag-minus','aria-label':t('Un nœud de moins'),onclick:()=>{ag.set(Math.max(ag.min,ag.get()-1));refresh()}},'−'),pl=h('button',{type:'button',id:'ag-plus','aria-label':t('Un nœud de plus'),onclick:()=>{ag.set(Math.min(ag.max,ag.get()+1));refresh()}},'+');
  RF.push(()=>{if(!ag)return;const n=ag.get();out.textContent=n;mn.disabled=n<=ag.min;pl.disabled=n>=ag.max});
  const set=(l,c)=>h('div',{class:'sb-set'},h('span',{class:'sb-lab'},t(l)),c);
  return[set('Nœuds du cluster',h('div',{class:'sb-ag'},mn,out,pl)),
   set('Vitesse du temps',seg('sb-speed','Vitesse du temps',SPEEDS,()=>SPEEDS[cfg.speed][0],(v,i)=>{cfg.speed=i;host.setSpeed?.(v);say(t('Vitesse')+' '+SPEEDS[i][1])})),
   set('Qualité',seg('sb-qual','Qualité',QUAL.map((q,i)=>[i,q]),()=>cfg.quality,(v)=>{cfg.quality=v;host.setQuality?.(v)})),
   set('Langue',seg('sb-lang','Langue',[['fr','Français'],['en','English']],()=>lang,v=>setLang(v))),
   h('div',{class:'sb-row'},h('button',{type:'button',id:'again',onclick:()=>host.replay()},t('Rejouer la construction'))),
   h('a',{class:'a sb-link',id:'sb-contrib',href:host.repo??REPO,target:'_blank',rel:'noopener'},t('Contribuer sur GitHub'))]}
 /* ---- scénarios (liste fournie par un module externe) ---- */
 function sScen(){const p=h('div',{id:'sb-scen'});const upd=()=>{p.replaceChildren();const L2=scen?.()??[];if(!L2.length){p.append(h('p',{class:'sb-empty'},t('Aucun scénario pour l’instant. Le mode gestion apparaîtra ici.')));return}
   for(const s of L2)p.append(h('article',{class:'sb-sc'+(s.actif?' on':''),'data-sc':s.id},h('h3',{},s.nom),h('p',{},s.texte??''),s.etat?h('p',{class:'sb-note'},s.etat):null,s.indic?h('div',{class:'sb-ind',role:'group','aria-label':t('Indicateurs')},s.indic.map(q=>h('div',{class:'sb-i','data-i':q.id,title:q.titre??''},h('span',{},t(q.nom)+' : '+q.txt),h('div',{class:'sb-meter',role:'meter','aria-label':t(q.nom),'aria-valuemin':0,'aria-valuemax':q.max,'aria-valuenow':Math.round(q.val)},h('b',{style:'width:'+Math.max(0,Math.min(100,q.val/q.max*100))+'%'}))))):null,s.note?h('p',{class:'sb-note','data-note':1},s.note):null,s.guide?h('p',{class:'sb-guide',role:'status'},s.guide):null,s.actions?h('div',{class:'sb-row'},s.actions.map(a=>h('button',{type:'button','data-act':a.id,disabled:a.off,onclick:()=>{a.action();upd()}},a.bouton))):null,s.action?h('button',{type:'button',onclick:()=>{s.action();upd()}},s.bouton??t('Lancer')):null))};upd();RF.push(()=>{if(!p.contains(document.activeElement))upd()});return p}
 /* ---- assemblage ---- */
 function render(focusId){RF.length=0;const keep=root.querySelector('.sb-body')?.scrollTop??0;const sh=host.stats?.()??{ok:0,ref:0,miss:0};
  const stats=h('dl',{class:'sb-stats','aria-label':t('Compteurs')},...[['ok','Servies'],['ref','Refusées'],['miss','Attaques passées']].map(([k,n])=>h('div',{},h('dt',{},t(n)),h('dd',{id:'n-'+k},String(sh[k])))));
  const tabs=h('div',{class:'sb-tabs',role:'tablist','aria-label':t('Vues')},...[['ville','Ville'],['scenarios','Scénarios']].map(([id,n],i,A)=>h('button',{type:'button',class:'sb-tab',role:'tab',id:'sbt-'+id,'aria-selected':String(tab===id),'aria-controls':'sbv-'+id,tabindex:tab===id?0:-1,onclick:()=>setTab(id),onkeydown:e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();setTab(A[(i+d+A.length)%A.length][0],1)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();setTab(A[e.key==='Home'?0:A.length-1][0],1)}}},t(n))));
  const head=h('header',{class:'sb-head'},h('div',{class:'sb-top'},h('h2',{class:'sb-title'},t('Commandes')),h('button',{type:'button',class:'sb-fold',id:'sb-fold','aria-expanded':String(!shut),'aria-controls':'sb-body',onclick:()=>fold(true)},t('Replier'))),stats,tabs);
  const ville=h('div',{class:'sb-pane',id:'sbv-ville',role:'tabpanel','aria-labelledby':'sbt-ville',hidden:tab!=='ville'},sec('carte','Carte',sCarte()),sec('quartiers','Quartiers',sQuart()),sec('ext','Extensions',sExt()),sec('hab','Habitants',sHab()),sec('res','Réseaux',sRes()),sec('col','Collecteur',sCol()),sec('inc','Incidents',sInc()),sec('men','Menaces',sMen()),sec('set','Réglages',sSet()));
  const sc=h('div',{class:'sb-pane',id:'sbv-scenarios',role:'tabpanel','aria-labelledby':'sbt-scenarios',hidden:tab!=='scenarios'},h('div',{class:'sb-in'},sScen()));
  root.replaceChildren(head,h('div',{class:'sb-body',id:'sb-body'},ville,sc));root.classList.toggle('shut',shut);root.inert=shut;handle.textContent=t('Commandes');root.querySelector('.sb-body').scrollTop=keep;refresh();if(focusId)document.getElementById(focusId)?.focus({preventScroll:true})}
 function setTab(id,f){tab=id;root.querySelectorAll('.sb-tab').forEach(b=>{const o=b.id==='sbt-'+id;b.setAttribute('aria-selected',String(o));b.tabIndex=o?0:-1;if(o&&f)b.focus()});root.querySelector('#sbv-ville').hidden=id!=='ville';root.querySelector('#sbv-scenarios').hidden=id!=='scenarios';mapDirty=true}
 function setLang(l){lang=l;document.documentElement.lang=l;host.lang?.(l);render('sb-lang-'+(l==='en'?1:0))}
 function refresh(){const s=host.stats?.();if(s)for(const k of['ok','ref','miss']){const e=document.getElementById('n-'+k);if(e&&e.textContent!==String(s[k]))e.textContent=s[k]}for(const f of RF)f()}
 /* ---- clavier : 1 à 6 et 0 voyagent, Échap arrête le suivi ---- */
 addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(e.key==='Escape'&&host.fol?.()){host.stop();say(t('Suivi arrêté'));refresh();return}
  if(!document.body.classList.contains('play'))return;if(e.key>='0'&&e.key<='6'&&e.key.length===1){e.preventDefault();e.key==='0'?overview():travel(+e.key-1)}});
 /* ---- boucle ---- */
 function tick(dt){const on=document.body.classList.contains('play')&&!shut;sbT=on?1:0;sb=calm?sbT:sb+(sbT-sb)*Math.min(1,dt*7);if(Math.abs(sb-sbT)<.004)sb=sbT;document.body.classList.toggle('sb-on',sbT===1);api.sb=sb;
  if(sb<.02)return;acc+=dt;if(acc>.25){acc=0;refresh()}
  mapAcc+=dt;if(mapAcc>(calm?.25:.08)&&cx&&tab==='ville'&&open.has('carte')&&cv.isConnected){mapAcc=0;if(mapDirty){mapDirty=false;base.width=SIZE[0]*dpr;base.height=SIZE[1]*dpr;bctx.setTransform(dpr,0,0,dpr,0,0);drawStatic(bctx,L,lay,F)}
   cx.setTransform(dpr,0,0,dpr,0,0);const iw=innerWidth,ih=innerHeight,bo=bottom();drawLive(cx,base,L,F,host.live?.()??{},host.view(),(iw-(bo?0:340*sb))/ih,(ih*(bo?1-.46*sb:1))/ih)}}
 const api={sb:0,tick,refresh,shut:v=>fold(v),setLayout(n){L=n;F=fit(L);mapDirty=true;render()},scenarios(p){scen=p;render()}};
 document.documentElement.lang='fr';render();if(shut){root.classList.add('shut');root.inert=true}return api}
