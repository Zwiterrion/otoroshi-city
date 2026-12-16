// sim.js : simulation du tycoon Otoroshi. Sans three.js, sans DOM, testable sous Node.
// Toutes les valeurs chiffrées viennent de content/ et sont des valeurs de jeu, jamais des mesures d'Otoroshi.
// Aucune coordonnée ici : la simulation parle en ids de nœuds (entry) et en types de point de contrôle (gate, bridge, dock).
// API : sim.load(content), sim.tick(dt), sim.on(event, fn), sim.install(ext), sim.setMode(ctrl, mode), sim.state.
// Extras : sim.start(id), sim.spawnThreat(id, n, over), sim.addNode(), sim.off(event, fn).

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const fr = l => (l && l.fr) || ''

export function evalCond(c, S) {
  const v = S[c.stat]
  if (c.lt !== undefined && !(v < c.lt)) return false
  if (c.lte !== undefined && !(v <= c.lte)) return false
  if (c.gt !== undefined && !(v > c.gt)) return false
  if (c.gte !== undefined && !(v >= c.gte)) return false
  return true
}

export function createSim() {
  const listeners = {}
  let C = null, B = null, S = null, rng = null
  let ctrlIndex = {}, entities = [], timers = [], mods = [], acc = 0, nextId = 1, lowTrust = []

  const emit = (name, payload = {}) => { for (const fn of listeners[name] || []) fn({ type: name, t: S ? S.t : 0, ...payload }); for (const fn of listeners['*'] || []) fn({ type: name, t: S ? S.t : 0, ...payload }) }
  const on = (name, fn) => { (listeners[name] ||= []).push(fn); return () => off(name, fn) }
  const off = (name, fn) => { listeners[name] = (listeners[name] || []).filter(f => f !== fn) }

  const zeroCounts = () => ({ served: 0, refused_wrong: 0, throttled: 0, failed: 0, blocked: 0, passed: 0, ghosts: 0, ghost_false: 0 })

  function load(content) {
    if (!content || !content.balance || !content.balance.game) throw new Error('sim.load : content.balance absent')
    C = content; B = content.balance.game
    ctrlIndex = {}
    for (const b of Object.values(C.buildings || {})) for (const c of b.controls) ctrlIndex[c.id] = { def: c, building: b.id }
    S = null
    if (C.scenarios && C.scenarios['visite-libre']) start('visite-libre')
    return api
  }

  function start(id) {
    const sc = C.scenarios[id]
    if (!sc) throw new Error('scénario inconnu ' + id)
    const g = sc.game
    rng = mulberry32(B.seed)
    entities = []; timers = []; mods = []; acc = 0; nextId = 1; lowTrust = g.lose.map(() => 0)
    const free = sc.mode === 'free'
    S = {
      scenario: id, mode: sc.mode, status: free ? 'free' : 'running', tick: 0, t: 0, wave: 0, waves: g.waves.length,
      trust: g.start.trust, exposure: g.start.exposure, budget: free ? 0 : g.start.budget, infinite: free, latency: 0,
      nodes: g.start.nodes, nodes_start: g.start.nodes, capacity: 0, tokens: 0,
      installed: {}, unlocked: [], modes: {}, counts: zeroCounts(), totals: zeroCounts(),
      breaches: {}, observed: {}, bilans: [], postmortem: null, stars: [], unlocks: [], guide: null, pending: 0,
    }
    for (const b of Object.values(C.buildings)) if (free || b.unlock.by === 'start') S.unlocked.push(b.id)
    for (const id2 of g.start.built) { if (!S.unlocked.includes(id2)) S.unlocked.push(id2); doInstall(C.buildings[id2], true) }
    S.capacity = capacityNow(); S.tokens = S.capacity * B.burst_seconds
    recompute()
    scheduleWave(0)
    emit('start', { scenario: id, mode: sc.mode })
    updateGuide()
    return S
  }

  // ---------- état dérivé ----------
  function capacityNow() { let c = S.nodes * B.capacity_per_node; for (const m of mods) if (m.stat === 'capacity') c = m.op === 'mul' ? c * m.v : c + m.v; return c }
  function recompute() {
    let l = B.latency_base
    for (const [cid, m] of Object.entries(S.modes)) if (m !== 'off') l += ctrlIndex[cid].def.game.latency
    S.latency = l
    S.capacity = capacityNow()
  }
  function upkeep() { let u = Math.max(0, S.nodes - S.nodes_start) * B.node_upkeep; for (const id of Object.keys(S.installed)) u += C.buildings[id].game.upkeep; return u }
  const setStat = (k, v) => { const n = k === 'budget' ? Math.max(0, v) : clamp(v, 0, 100); if (n !== S[k]) { const from = S[k]; S[k] = n; emit('stat', { stat: k, value: n, from }) } }

  // ---------- actions du joueur ----------
  function doInstall(b, free) {
    S.installed[b.id] = 1
    for (const c of b.controls) { S.modes[c.id] = c.default_mode; S.observed[c.id] ||= { would: 0, false_would: 0 } }
    if (!free && !S.infinite) setStat('budget', S.budget - b.game.install)
    recompute()
  }
  function findBuilding(ext) { return C.buildings[ext] || Object.values(C.buildings).find(b => b.ext === ext) }
  function install(ext) {
    if (!S) return { ok: false, reason: 'no-game' }
    const b = findBuilding(ext)
    if (!b) return { ok: false, reason: 'unknown' }
    if (S.installed[b.id]) return { ok: false, reason: 'already' }
    if (!S.unlocked.includes(b.id)) return { ok: false, reason: 'locked', hint: b.unlock.by === 'incident' ? 'Il se débloque après un incident.' : '' }
    if (!S.infinite && S.budget < b.game.install) return { ok: false, reason: 'budget', need: b.game.install }
    if (S.status === 'won' || S.status === 'lost') return { ok: false, reason: 'ended' }
    doInstall(b, false)
    emit('install', { building: b.id, node: b.node, controls: b.controls.map(c => ({ id: c.id, at: c.at, mode: S.modes[c.id] })) })
    updateGuide()
    return { ok: true }
  }
  function setMode(ctrl, mode) {
    if (!S) return { ok: false, reason: 'no-game' }
    const ci = ctrlIndex[ctrl]
    if (!ci) return { ok: false, reason: 'unknown' }
    if (!S.installed[ci.building]) return { ok: false, reason: 'not-installed' }
    if (mode !== 'off' && !ci.def.modes.includes(mode)) return { ok: false, reason: 'bad-mode' }
    if (S.status === 'won' || S.status === 'lost') return { ok: false, reason: 'ended' }
    const from = S.modes[ctrl]
    if (from === mode) return { ok: true, unchanged: true }
    S.modes[ctrl] = mode
    recompute()
    emit('mode', { control: ctrl, mode, from, at: ci.def.at, armed: from === 'observe' && mode === 'block' })
    updateGuide()
    return { ok: true }
  }
  function remove(ext) {
    if (!S) return { ok: false, reason: 'no-game' }
    const b = findBuilding(ext)
    if (!b || !S.installed[b.id]) return { ok: false, reason: 'not-installed' }
    if (S.status === 'won' || S.status === 'lost') return { ok: false, reason: 'ended' }
    delete S.installed[b.id]
    for (const c of b.controls) S.modes[c.id] = 'off'
    const refund = S.infinite || S.mode === 'free' ? 0 : Math.floor(b.game.install / 2)
    if (refund) setStat('budget', S.budget + refund)
    recompute()
    emit('remove', { building: b.id, node: b.node, refund })
    updateGuide()
    return { ok: true, refund }
  }
  // l'afficheur fixe l'heure d'arrivée d'une menace selon la marche réelle du suspect
  function setEta(id, secs) { const e = entities.find(x => x.id === id); if (e && S) { e.t_resolve = S.t + Math.max(0.5, secs); return true } return false }
  function addNode() {
    if (!S || S.status === 'won' || S.status === 'lost') return { ok: false, reason: 'ended' }
    if (!S.infinite && S.budget < B.node_cost) return { ok: false, reason: 'budget', need: B.node_cost }
    if (!S.infinite) setStat('budget', S.budget - B.node_cost)
    S.nodes++; recompute()
    emit('node', { nodes: S.nodes, capacity: S.capacity })
    return { ok: true }
  }

  // ---------- planification ----------
  function pickRequest(mix) {
    const ks = Object.keys(mix); if (!ks.length) return null
    let tot = 0; for (const k of ks) tot += mix[k]
    let r = rng() * tot
    for (const k of ks) { r -= mix[k]; if (r <= 0) return k }
    return ks[ks.length - 1]
  }
  function entityFor(kind, ref, at, mix, extra = {}) {
    const e = { id: 'e' + nextId++, kind, ref, request: kind === 'legit' ? pickRequest(mix || {}) : null, t_spawn: at, t_resolve: at + B.travel_seconds, spawned: false, attempts: 0, ...extra }
    entities.push(e); return e
  }
  function spawnThreat(id, n = 1, over = 0, at = S.t, mix = null) {
    const th = C.threats[id]
    if (!th) throw new Error('menace inconnue ' + id)
    for (let i = 0; i < n; i++) {
      const t = at + (n > 1 ? (over * i) / (n - 1) : 0)
      if (th.nature === 'legit-overflow') entityFor('legit', id, t, mix || currentMix(), { pic: true })
      else entityFor('threat', id, t, null)
    }
  }
  const currentMix = () => { const w = C.scenarios[S.scenario].game.waves[Math.min(S.wave, S.waves - 1)]; return (w && w.mix) || { commande: 1 } }
  function scheduleWave(i) {
    const w = C.scenarios[S.scenario].game.waves[i]
    if (!w) return
    const t0 = i * B.wave_seconds
    for (let k = 0; k < w.legit; k++) entityFor('legit', null, Math.max(S.t, t0 + (k * B.wave_seconds) / w.legit), w.mix)
    for (const sp of w.spawns) spawnThreat(sp.threat, sp.n, sp.over, t0 + sp.at, w.mix)
    for (const ev of w.events || []) timers.push({ t: t0 + ev.at, fn: () => fireEvent(ev.id, w.mix) })
  }
  function fireEvent(id, mix) {
    const ev = C.events[id]
    emit('event', { id, name: fr(ev.name), text: fr(ev.text) })
    for (const a of ev.game.apply) {
      if (a.spawn) spawnThreat(a.spawn.threat, a.spawn.n, a.spawn.over, S.t, mix)
      if (a.mod) { mods.push({ stat: a.mod.stat, op: a.mod.op, v: a.mod.v, until: S.t + a.mod.for }); recompute() }
    }
  }
  // Atelier de chaos / Visite libre : le joueur lâche un suspect, la simulation le résout comme les autres.
  function spawn(id, n = 1, over = 0) { if (S) spawnThreat(id, n, over, S.t, currentMix()) }

  // ---------- résolution aux points de contrôle ----------
  const hasBlock = (c) => S.modes[c] === 'block'
  function modeFor(th) {
    let best = null
    for (const a of th.answers) {
      const m = S.modes[a.control]
      if (m === 'block') return { a, mode: 'block' }
      if (m === 'observe' && !best) best = { a, mode: 'observe' }
    }
    return best
  }
  function wireOf(a, observe) { const w = observe && a.observe ? a.observe : a; return { wire: w.wire, verified: w.verified } }
  function breach(e, th, reason, a) {
    S.counts.passed++; S.totals.passed++
    S.breaches[th.id] = (S.breaches[th.id] || 0) + 1
    setStat('exposure', S.exposure + th.game.damage.exposure)
    setStat('trust', S.trust - th.game.damage.trust)
    emit('breach', { id: e.id, threat: th.id, reason, entry: th.entry, hint: fr(th.hint), exposure: S.exposure })
    if (reason === 'uncovered') {
      for (const b of Object.values(C.buildings)) if (b.unlock.by === 'incident' && b.unlock.threat === th.id && !S.unlocked.includes(b.id)) {
        S.unlocked.push(b.id); emit('unlock', { building: b.id, by: 'incident', threat: th.id, text: `Cela se traite avec ${fr(b.name)}.` })
      }
    }
    checkLose(false)
  }
  function resolveThreat(e) {
    const th = C.threats[e.ref]
    const m = modeFor(th)
    if (!m) return breach(e, th, 'uncovered')
    const def = ctrlIndex[m.a.control].def
    if (m.mode === 'observe') {
      S.counts.ghosts++; S.totals.ghosts++; S.observed[m.a.control].would++
      emit('ghost', { id: e.id, threat: th.id, control: m.a.control, at: def.at, exit: m.a.ghost, ...wireOf(m.a, true), text: 'aurait été bloquée' })
      return breach(e, th, 'unarmed', m.a)
    }
    if (rng() < def.game.efficacy) {
      S.counts.blocked++; S.totals.blocked++
      emit('exit', { id: e.id, threat: th.id, control: m.a.control, at: def.at, exit: m.a.exit, entry: th.entry, ...wireOf(m.a, false) })
    } else breach(e, th, 'missed', m.a)
  }
  function resolveLegit(e) {
    // faux positifs des contrôles qui lisent le contenu, une seule fois par requête
    if (e.attempts === 0) for (const [cid, mode] of Object.entries(S.modes)) {
      const d = ctrlIndex[cid].def
      if (mode === 'off' || d.game.false_positive <= 0) continue
      if (rng() < d.game.false_positive) {
        if (mode === 'block') {
          S.counts.refused_wrong++; S.totals.refused_wrong++; setStat('trust', S.trust - B.trust_false_positive)
          emit('false-positive', { id: e.id, control: cid, at: d.at }); return
        }
        S.observed[cid].false_would++; S.counts.ghost_false++; S.totals.ghost_false++
      }
    }
    if (S.tokens >= 1) {
      S.tokens -= 1; S.counts.served++; S.totals.served++
      setStat('trust', S.trust + B.trust_per_served)
      emit('served', { id: e.id, request: e.request, pic: !!e.pic })
      return
    }
    // débordement : le quota répond 429 et l'appelant revient, sinon la requête échoue
    const th = Object.values(C.threats).find(t => t.nature === 'legit-overflow')
    const a = th && th.answers.find(x => hasBlock(x.control))
    if (a && e.attempts < B.max_retries) {
      const def = ctrlIndex[a.control].def
      e.attempts++; e.t_resolve = S.t + B.retry_after
      S.counts.throttled++; S.totals.throttled++
      emit('exit', { id: e.id, threat: th.id, control: a.control, at: def.at, exit: a.exit, entry: th.entry, retry_in: B.retry_after, ...wireOf(a, false) })
      return 'retry'
    }
    S.counts.failed++; S.totals.failed++
    const d = th ? th.game.damage.trust : 0.5
    setStat('trust', S.trust - (a ? B.trust_abandon : d))
    emit('overflow', { id: e.id, abandoned: !!a, hint: th ? fr(th.hint) : '' })
  }
  function resolve(e) {
    if (!e.spawned) { e.spawned = true; announce(e) }
    if (e.kind === 'threat') resolveThreat(e)
    else if (resolveLegit(e) === 'retry') return false
    return true
  }
  function announce(e) {
    if (e.kind === 'threat') { const th = C.threats[e.ref]; emit('spawn', { id: e.id, kind: 'threat', threat: th.id, entry: th.entry, look: th.look, resolve_in: Math.max(0, e.t_resolve - S.t) }) }
    else { const rq = C.requests[e.request]; emit('spawn', { id: e.id, kind: 'legit', request: e.request, pic: !!e.pic, entry: rq ? rq.from : [], to: rq ? rq.to : null, resolve_in: Math.max(0, e.t_resolve - S.t) }) }
  }

  // ---------- vagues, fin de partie ----------
  function bilanCause() {
    const c = S.counts, pm = C.postmortem
    if (c.failed > 0) return fr(pm.overflow.wave)
    if (c.refused_wrong > 0) return fr(pm['false-positive'].wave)
    if (c.ghosts > 0) return fr(pm.unarmed.wave)
    if (c.passed > 0) return fr(pm.breach.wave)
    return fr(pm.intro.wave)
  }
  function closeWave() {
    const income = Math.floor(S.counts.served / 10) * B.income_per_10_served, rent = upkeep()
    const before = S.budget
    if (!S.infinite) setStat('budget', S.budget + income - rent)
    setStat('exposure', S.exposure * (1 - B.exposure_decay_per_wave))
    const bilan = { wave: S.wave, ...S.counts, income, rent, latency: S.latency, trust: S.trust, exposure: S.exposure, budget: S.budget, budget_before: before, cause: bilanCause(), inhabitants_per_request: 1 / B.requests_per_inhabitant }
    S.bilans.push(bilan); S.counts = zeroCounts()
    emit('wave', { bilan })
    return bilan
  }
  function checkLose(atWaveEnd) {
    if (S.status !== 'running') return
    const lose = C.scenarios[S.scenario].game.lose
    lose.forEach((c, i) => {
      if (S.status !== 'running') return
      const holds = evalCond(c, S)
      if (c.for) { if (!atWaveEnd) return; lowTrust[i] = holds ? lowTrust[i] + 1 : 0; if (lowTrust[i] >= c.for) finish('lost', `${c.stat}`) }
      else if (holds) finish('lost', `${c.stat}`)
    })
  }
  function finish(status, why) {
    if (S.status !== 'running') return
    const sc = C.scenarios[S.scenario]
    S.status = status
    if (status === 'won') { S.stars = sc.game.stars.map(c => evalCond(c, S)); S.unlocks = sc.unlocks.slice() }
    else S.postmortem = buildPostmortem(why)
    entities = []; timers = []
    emit('end', { status, why, stars: S.stars, unlocks: S.unlocks, postmortem: S.postmortem })
  }
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')
  function buildPostmortem(why) {
    const pm = C.postmortem, T = S.totals, chain = []
    const add = (cause, text, impact) => chain.push({ cause, text, impact, hint: fr(pm[cause].hint) })
    if (T.failed) add('overflow', fill(fr(pm.overflow.text), { n: T.failed }), T.failed * 0.5)
    for (const [id, n] of Object.entries(S.breaches)) {
      const th = C.threats[id]
      add('breach', fill(fr(pm.breach.text), { n, threat: fr(th.name).toLowerCase() }) + ' ' + fr(th.hint), n * (th.game.damage.exposure + th.game.damage.trust))
    }
    if (T.ghosts) add('unarmed', fill(fr(pm.unarmed.text), { n: T.ghosts }), T.ghosts * 8)
    if (T.refused_wrong) add('false-positive', fill(fr(pm['false-positive'].text), { n: T.refused_wrong }), T.refused_wrong * B.trust_false_positive)
    chain.sort((a, b) => b.impact - a.impact)
    if (!chain.length) add('objective', fill(fr(pm.objective.text), { n: Math.round(S.trust) }), 0)
    return { title: fr(pm.intro.text), reason: why, chain, hint: chain[0].hint, retry: true }
  }
  function updateGuide() {
    const g = C.scenarios[S.scenario].game.guide
    let cur = null
    g.forEach((x, i) => { if (gcond(x.when) && !gcond(x.until)) cur = { index: i, text: fr(x.text) } })
    const prev = S.guide
    S.guide = cur
    if ((cur && (!prev || prev.index !== cur.index)) || (!cur && prev)) emit('guide', { guide: cur })
  }
  function gcond(c) {
    if (c.time !== undefined && !(S.t >= c.time)) return false
    if (c.wave !== undefined && !(S.wave >= c.wave)) return false
    if (c.unlocked && !S.unlocked.includes(c.unlocked)) return false
    if (c.installed && !S.installed[c.installed]) return false
    if (c.mode && S.modes[c.mode[0]] !== c.mode[1]) return false
    return true
  }

  // ---------- boucle ----------
  function step() {
    S.tick++; S.t = S.tick * B.step
    mods = mods.filter(m => m.until > S.t); recompute()
    S.tokens = Math.min(S.capacity * B.burst_seconds, S.tokens + S.capacity * B.step)
    const due = timers.filter(x => x.t <= S.t + 1e-9); timers = timers.filter(x => x.t > S.t + 1e-9); due.forEach(x => x.fn())
    // les entités sont traitées dans l'ordre de leur arrivée
    const keep = []
    const ready = entities.filter(e => e.t_resolve <= S.t + 1e-9).sort((a, b) => a.t_resolve - b.t_resolve || (a.id < b.id ? -1 : 1))
    for (const e of entities) if (!e.spawned && e.t_spawn <= S.t + 1e-9 && e.t_resolve > S.t + 1e-9) { e.spawned = true; announce(e) }
    const done = new Set()
    for (const e of ready) { if (S.status === 'lost' || S.status === 'won') break; if (resolve(e)) done.add(e) }
    for (const e of entities) if (!done.has(e)) keep.push(e)
    entities = S.status === 'running' || S.status === 'free' ? keep : []
    S.pending = entities.length
    if (S.status !== 'running' && S.status !== 'free') return
    updateGuide()
    if (S.t + 1e-9 >= (S.wave + 1) * B.wave_seconds) {
      closeWave()
      checkLose(true)
      if (S.status === 'running') {
        if (S.wave + 1 >= S.waves) { const win = C.scenarios[S.scenario].game.win; finish(win.every(c => evalCond(c, S)) ? 'won' : 'lost', 'objective') }
        else { S.wave++; scheduleWave(S.wave) }
      } else S.wave++
    }
  }
  function tick(dt) {
    if (!S || (S.status !== 'running' && S.status !== 'free')) return S
    acc += dt
    while (acc >= B.step - 1e-9 && (S.status === 'running' || S.status === 'free')) { acc -= B.step; step() }
    return S
  }

  const api = {
    load, start, tick, on, off, install, remove, setMode, addNode, spawn, setEta,
    get state() { return S },
    get content() { return C },
  }
  return api
}

export const sim = createSim()
export default sim
