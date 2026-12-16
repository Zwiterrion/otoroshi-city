/* Colle entre sim.js (simulation pure) et le moteur de la ville (app.js).
   Visite libre : rien ne change, la simulation n'est pas cadencée.
   Partie (Tutoriel, Black Friday) : la simulation décide, le moteur joue les images.
   Tout ce que le moteur sait faire est passé par l'objet H (voir les crochets dans app.js) ; aucune coordonnée ici.
   H : {say(a,b,st), spawn(threatId,{follow})->{eta}|null, surge(), kindOf(controlId)->ids, extOn(k), extSet(k,v),
        engine(on:boolean), ready()->boolean, hire(), fire(), nodes(), maxNodes} */
import sim from './sim.js';
import CONTENT from './content.gen.js';

const fr = l => (l && l.fr) || '';
const DONE = 'otoroshi-city:done';
const css = `#ty-end{position:fixed;inset:0;z-index:6;display:none;align-items:center;justify-content:center;background:rgba(46,48,49,.55);font:500 15px/1.4 Zen,system-ui,sans-serif}
#ty-end.on{display:flex}#ty-end .ty-card{background:#fffaf0;color:#2e3031;border:4px solid #2e3031;max-width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:18px 22px}
#ty-end h2{margin:0 0 6px;font:400 24px/1.1 Dela,"Arial Black",sans-serif}#ty-end ol{padding-left:20px;margin:8px 0}#ty-end li{margin:4px 0}
#ty-end .ty-hint{background:#f8af02;border:3px solid #2e3031;padding:6px 10px;margin:10px 0;font-weight:700}#ty-end .ty-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
#ty-end button{font:700 15px Zen,system-ui,sans-serif;padding:8px 14px;border:3px solid #2e3031;background:#fff;color:#2e3031;cursor:pointer}#ty-end button:first-of-type{background:#f8af02}`

export function createTycoon(H) {
  sim.load(CONTENT)
  const C = CONTENT
  let active = false, scenario = null, lastSurge = -99, lastToboggan = -99, followed = new Set(), prevOn = null, endData = null
  const done = (() => { try { return new Set(JSON.parse(localStorage.getItem(DONE) || '[]')) } catch { return new Set() } })()
  const mark = id => { done.add(id); try { localStorage.setItem(DONE, JSON.stringify([...done])) } catch {} }
  const S = () => sim.state
  const st = document.createElement('style'); st.textContent = css; document.head.append(st)
  const ov = document.createElement('div'); ov.id = 'ty-end'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'ty-end-t'); document.body.append(ov)
  const el = (t, a, ...k) => { const e = document.createElement(t); for (const x in a) { if (x.startsWith('on')) e.addEventListener(x.slice(2), a[x]); else e.setAttribute(x, a[x]) } for (const c of k.flat()) if (c != null) e.append(c); return e }

  const ctrlOf = id => { for (const b of Object.values(C.buildings)) for (const c of b.controls) if (c.id === id) return { c, b } }
  const locked = id => { const sc = C.scenarios[id]; return sc.needs.some(n => !done.has(n)) }

  /* le moteur demande : ce contrôle voit-il cette menace ? undefined = comportement d'origine */
  function sees(controlId) {
    if (!active || S().status !== 'running') return undefined
    if (!ctrlOf(controlId)) return undefined
    return S().modes[controlId] === 'block'
  }

  function start(id) {
    if (!H.ready()) { H.say('Patience', 'Terminez ou passez l’introduction avant de lancer une partie.', 'k'); return false }
    hideEnd()
    if (!active) prevOn = { waf: H.extOn('waf') }
    sim.start(id); scenario = id; active = id !== 'visite-libre'; followed = new Set(); lastSurge = lastToboggan = -99
    H.engine(active)
    H.extSet('waf', !!S().installed.waf)
    if (active) H.say(fr(C.scenarios[id].name), fr(C.scenarios[id].brief), 'g')
    return true
  }
  function stop() {
    hideEnd()
    sim.start('visite-libre'); active = false; scenario = null
    H.engine(false)
    if (prevOn) H.extSet('waf', !!prevOn.waf)
    prevOn = null
  }

  /* ---- événements de la simulation vers le moteur ---- */
  sim.on('spawn', e => {
    if (!active) return
    if (e.kind === 'threat') {
      const r = H.spawn(e.threat, { follow: scenario === 'tutoriel' && !followed.has(e.threat) })
      followed.add(e.threat)
      if (r) sim.setEta(e.id, r.eta)
    } else if (e.pic && S().t - lastSurge > 20) { lastSurge = S().t; H.surge() }
  })
  sim.on('exit', e => {
    if (!active || e.exit !== 'toboggan' || S().t - lastToboggan < 5) return
    lastToboggan = S().t; H.spawn('pic-legitime', { follow: false })
  })
  sim.on('ghost', e => {
    if (!active) return
    const t = C.threats[e.threat]
    H.say('Observation : ' + fr(t.name), 'Le contrôle est en observation : cette attaque aurait été bloquée' + (e.wire.status ? ' (' + e.wire.status + ')' : '') + '. Armez-le pour qu’il agisse.', 'r')
  })
  sim.on('breach', e => {
    if (!active || e.reason !== 'missed') return
    H.say('Attaque passée', fr(C.threats[e.threat].name) + ' : aucun contrôle n’est parfait, c’est une valeur de jeu.', 'r')
  })
  sim.on('unlock', e => { if (active) H.say('Extension débloquée', e.text, 'g') })
  sim.on('event', e => { if (active) H.say(e.name, e.text, 'r') })
  sim.on('wave', e => { if (active) H.say('Bilan de la vague ' + (e.bilan.wave + 1), e.bilan.served + ' servies, ' + e.bilan.passed + ' attaque(s) passée(s), ' + e.bilan.refused_wrong + ' refusée(s) à tort. ' + e.bilan.cause, 's') })
  sim.on('end', e => { if (!active) return; if (e.status === 'won') mark(scenario); showEnd(e) })

  /* ---- écran de fin ---- */
  function hideEnd() { ov.classList.remove('on'); ov.replaceChildren(); endData = null }
  function showEnd(e) {
    endData = e
    const won = e.status === 'won', sc = C.scenarios[scenario], pm = e.postmortem
    const card = el('div', { class: 'ty-card' }, el('h2', { id: 'ty-end-t' }, won ? 'Victoire : la ville a tenu' : 'La vague a eu raison de la ville'))
    if (won) {
      card.append(el('p', {}, 'Confiance finale ' + Math.round(S().trust) + ', Exposition ' + Math.round(S().exposure) + ', Budget ' + S().budget + ' cr (valeurs de jeu).'))
      if (sc.game.stars.length) card.append(el('p', { id: 'ty-stars' }, 'Étoiles : ' + e.stars.map(x => x ? '★' : '☆').join(' ')))
      const un = e.unlocks.map(u => { const [k, id] = u.split(':'); return fr((k === 'scenario' ? C.scenarios : C.buildings)[id].name) }); if (un.length) card.append(el('p', {}, 'Débloqué : ' + un.join(', ')))
    } else {
      card.append(el('p', { id: 'ty-pm-title' }, pm.title), el('ol', { id: 'ty-pm-chain' }, pm.chain.map(c => el('li', {}, c.text))), el('p', { class: 'ty-hint', id: 'ty-pm-hint' }, 'Indice : ' + pm.hint))
    }
    const next = won ? sc.unlocks.find(u => u.startsWith('scenario:') && !locked(u.slice(9))) : null
    card.append(el('div', { class: 'ty-row' },
      next ? el('button', { type: 'button', 'data-ty': 'next', onclick: () => start(next.slice(9)) }, 'Scénario suivant : ' + fr(C.scenarios[next.slice(9)].name)) : null,
      el('button', { type: 'button', 'data-ty': 'retry', onclick: () => start(scenario) }, 'Réessayer'),
      el('button', { type: 'button', 'data-ty': 'free', onclick: () => stop() }, 'Visite libre')))
    ov.replaceChildren(card); ov.classList.add('on'); card.querySelector('button').focus()
  }

  /* ---- actions du joueur ---- */
  function toggle(k) {
    if (!active || S().status !== 'running' || !C.buildings[k]) return false
    const b = C.buildings[k]
    if (S().installed[k]) {
      const r = sim.remove(k); if (r.ok) { H.extSet(k, false); H.say('Retirée : ' + fr(b.name), 'Zone non protégée.' + (r.refund ? ' Remboursé : ' + r.refund + ' cr.' : ''), 'k') }
    } else {
      const r = sim.install(k)
      if (r.ok) { H.extSet(k, true); H.say('Installée : ' + fr(b.name), 'Elle démarre en observation (dry_run) : elle note ce qu’elle bloquerait, sans rien bloquer. Armez-la quand vous êtes prêt.', 'g') }
      else H.say(fr(b.name), r.reason === 'locked' ? 'Pas encore disponible : ' + (r.hint || 'terminez d’abord ce qui la débloque.') : r.reason === 'budget' ? 'Budget insuffisant : il faut ' + r.need + ' cr.' : 'Action impossible.', 'k')
    }
    return true
  }
  function arm(ctrl) { const r = sim.setMode(ctrl, 'block'); if (r.ok) H.say('Contrôle armé', 'Il bloque maintenant : les suspects disparaissent au point de contrôle.', 'g'); return r }
  function agents(n) {
    if (!active || S().status !== 'running') return false
    while (H.nodes() + 1 < n) { const r = sim.addNode(); if (!r.ok) { H.say('Cluster', r.reason === 'budget' ? 'Budget insuffisant : un nœud coûte ' + r.need + ' cr.' : 'Impossible.', 'k'); break } if (!H.hire()) break }
    while (H.nodes() + 1 > n) { if (!H.fire()) break; S().nodes = Math.max(1, S().nodes - 1) }
    return true
  }

  /* ---- panneau Scénarios ---- */
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
  function provider() {
    const out = [], run = active && S().status === 'running'
    out.push({ id: 'visite-libre', nom: fr(C.scenarios['visite-libre'].name), texte: fr(C.scenarios['visite-libre'].brief), actif: !active, etat: active ? '' : 'En cours : c’est le mode par défaut.', bouton: 'Revenir à la Visite libre', action: active ? () => stop() : null })
    for (const id of ['tutoriel', 'black-friday']) {
      const sc = C.scenarios[id], mine = active && scenario === id, lk = locked(id)
      const it = { id, nom: fr(sc.name), texte: fr(sc.brief), actif: mine }
      if (!mine) { it.etat = lk ? 'Terminez d’abord : ' + sc.needs.map(n => fr(C.scenarios[n].name)).join(', ') + '.' : done.has(id) ? 'Réussi.' : ''; if (!lk) { it.bouton = done.has(id) ? 'Rejouer' : 'Démarrer'; it.action = () => start(id) } }
      else {
        const s = S()
        it.etat = (s.status === 'running' ? 'Vague ' + Math.min(s.wave + 1, s.waves) + ' sur ' + s.waves + ', ' + fmt(s.t) + ' sur ' + fmt(s.waves * 60) : s.status === 'won' ? 'Victoire.' : 'Échec.')
        it.indic = [
          { id: 'trust', nom: 'Confiance', val: s.trust, max: 100, txt: Math.round(s.trust) + ' / 100', titre: 'valeur de jeu' },
          { id: 'exposure', nom: 'Exposition', val: s.exposure, max: 100, txt: Math.round(s.exposure) + ' / 100', titre: 'valeur de jeu' },
          { id: 'budget', nom: 'Budget', val: Math.min(s.budget, 150), max: 150, txt: s.budget + ' cr', titre: 'valeur de jeu' },
          { id: 'latency', nom: 'Latence', val: Math.min(s.latency, 150), max: 150, txt: Math.round(s.latency) + ' (objectif 100 au plus)', titre: 'valeur de jeu' }]
        it.note = 'Valeurs de jeu, pas des mesures d’Otoroshi.'
        if (s.guide) it.guide = s.guide.text
        const w = C.buildings.waf, can = s.unlocked.includes('waf')
        it.actions = []
        if (run) {
          if (!s.installed.waf) it.actions.push({ id: 'install-waf', bouton: 'Installer Threat Protection (' + w.game.install + ' cr)', off: !can || s.budget < w.game.install, action: () => toggle('waf') })
          else if (s.modes['waf.owasp'] === 'observe') it.actions.push({ id: 'arm-waf', bouton: 'Armer le WAF', action: () => arm('waf.owasp') })
          if (!s.modes['cles.quota'] || s.modes['cles.quota'] === 'off') it.actions.push({ id: 'arm-quota', bouton: 'Armer le quota', action: () => arm('cles.quota') })
          it.actions.push({ id: 'add-node', bouton: 'Ajouter un nœud (8 cr)', off: H.nodes() + 1 >= H.maxNodes, action: () => agents(H.nodes() + 2) })
        }
        it.actions.push({ id: 'stop', bouton: 'Arrêter', action: () => stop() })
      }
      out.push(it)
    }
    return out
  }

  function tick(dt) { if (active) sim.tick(dt) }
  return { provider, tick, sees, toggle, agents, start, stop, arm, get active() { return active }, get scenario() { return scenario }, sim, done }
}
