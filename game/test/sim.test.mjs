import test from 'node:test'
import assert from 'node:assert/strict'
import { createSim, sim as singleton } from '../sim.js'
import { loadContent, bot } from './helpers.mjs'

const content = loadContent()
const fresh = (id) => { const s = createSim(); s.load(content); if (id) s.start(id); return s }

test('Visite libre par défaut : tout débloqué, budget infini, rien ne peut échouer', () => {
  const s = fresh()
  assert.equal(s.state.scenario, 'visite-libre'); assert.equal(s.state.status, 'free'); assert.equal(s.state.infinite, true)
  assert.deepEqual([...s.state.unlocked].sort(), ['cles', 'waf'])
  assert.equal(s.install('waf').ok, true)
  s.spawn('injection-sql', 5, 4)
  s.tick(200)
  assert.equal(s.state.status, 'free')
  assert.ok(s.state.bilans.length >= 3)
})

test('le singleton exporte la même API', () => { singleton.load(content); assert.equal(typeof singleton.tick, 'function'); assert.equal(singleton.state.status, 'free') })

test('déblocage par incident : Threat Protection verrouillée avant la première injection', () => {
  const s = fresh('tutoriel')
  assert.deepEqual(s.install('waf'), { ok: false, reason: 'locked', hint: 'Il se débloque après un incident.' })
  const seen = []; s.on('unlock', e => seen.push(e)); s.on('breach', e => seen.push(e))
  s.tick(90)
  assert.ok(s.state.unlocked.includes('waf'))
  assert.ok(seen.some(e => e.type === 'unlock' && e.building === 'waf' && e.threat === 'injection-sql'))
})

test('WAF installé en dry_run : la menace passe, un fantôme apparaît, il faut armer', () => {
  const s = fresh('tutoriel')
  const ev = []; s.on('*', e => ev.push(e))
  s.tick(84); const before = s.state.budget; assert.equal(s.install('waf').ok, true)
  assert.equal(s.state.modes['waf.owasp'], 'observe')
  assert.equal(s.state.budget, before - 40)
  s.tick(40)
  const ghost = ev.find(e => e.type === 'ghost')
  assert.ok(ghost, 'fantôme émis'); assert.equal(ghost.exit, 'ghost-vacuum'); assert.equal(ghost.at, 'gate')
  assert.equal(ghost.wire.status, null); assert.equal(ghost.verified, true)
  assert.equal(s.state.counts.passed + s.state.totals.passed >= 2, true)
  assert.deepEqual(s.setMode('waf.owasp', 'block'), { ok: true })
  assert.equal(s.setMode('waf.owasp', 'chaos').ok, false)
  assert.equal(s.setMode('cles.apikey', 'observe').ok, false)
})

test('setMode refusé si le bâtiment n\'est pas installé', () => { const s = fresh('tutoriel'); assert.equal(s.setMode('waf.owasp', 'block').reason, 'not-installed') })

test('budget insuffisant', () => { const s = fresh('tutoriel'); s.state.unlocked.push('waf'); s.state.budget = 10; assert.equal(s.install('waf').reason, 'budget') })

test('tutoriel : le bot gagne, avec les trois sorties et les codes affichés', () => {
  const s = fresh('tutoriel'); const b = bot(s); b.run(400)
  assert.equal(s.state.status, 'won'); assert.equal(s.state.t, 180)
  assert.ok(s.state.trust >= 55)
  const exits = b.log.filter(e => e.type === 'exit')
  const by = id => exits.filter(e => e.exit === id)
  assert.ok(by('confetti-pschitt').length >= 1 && by('confetti-pschitt')[0].wire.status === 401)
  assert.ok(by('toboggan').length >= 1 && by('toboggan')[0].wire.status === 429 && by('toboggan')[0].retry_in === 3)
  assert.ok(by('vacuum').length >= 1 && by('vacuum')[0].wire.status === 403)
  assert.equal(s.state.bilans.length, 3)
  assert.equal(s.state.postmortem, null)
  const end = b.log.find(e => e.type === 'end'); assert.deepEqual(end.unlocks, ['scenario:black-friday'])
})

test('tutoriel : ne rien faire fait perdre, avec un post-mortem sans blâme', () => {
  const s = fresh('tutoriel'); let end
  s.on('end', e => end = e)
  for (let i = 0; i < 400; i++) s.tick(0.5)
  assert.equal(s.state.status, 'lost'); assert.ok(end)
  const pm = s.state.postmortem
  assert.match(pm.title, /sans blâme/); assert.equal(pm.retry, true)
  assert.ok(pm.chain.length >= 2); assert.ok(pm.chain.some(c => c.cause === 'breach')); assert.ok(pm.chain.some(c => c.cause === 'overflow'))
  assert.ok(pm.hint.length > 10)
  assert.ok(s.state.bilans.every(b => typeof b.cause === 'string' && b.cause))
  assert.ok(!/coupable|votre faute/i.test(JSON.stringify(pm)))
})

test('le jeu est déterministe (même graine, même partie)', () => {
  const run = () => { const s = fresh('tutoriel'); const b = bot(s); b.run(400); return JSON.stringify([s.state.trust, s.state.exposure, s.state.totals]) }
  assert.equal(run(), run())
})

test('le guide du tutoriel avance avec le joueur', () => {
  const s = fresh('tutoriel'); const seen = []; s.on('guide', e => seen.push(e.guide && e.guide.index))
  const b = bot(s); b.run(400)
  assert.equal(s.state.guide.index, 4)
  assert.ok(seen.includes(1) && seen.includes(2) && seen.includes(3) && seen.includes(4))
  assert.equal(fresh('tutoriel').state.guide.index, 0)
})

test('bilan de vague : servies, refusées à tort, attaques passées, latence, cause, échelle honnête', () => {
  const s = fresh('tutoriel'); s.tick(60)
  const b = s.state.bilans[0]
  for (const k of ['served', 'refused_wrong', 'passed', 'latency', 'cause', 'trust', 'exposure', 'budget']) assert.ok(k in b, k)
  assert.equal(b.inhabitants_per_request, 0.1)
  assert.ok(b.latency >= 40)
})

test('Exposition à 100 fait échouer sur le champ', () => {
  const s = fresh('tutoriel'); s.start('tutoriel'); s.state.exposure = 95; s.spawn('injection-sql', 2, 0); s.tick(10)
  assert.equal(s.state.status, 'lost')
})

test('Black Friday : le bot qui ajoute des nœuds gagne et décroche les étoiles, l\'inaction perd', () => {
  const s = fresh('black-friday'); const b = bot(s, { nodes: 4 }); b.run(600)
  assert.equal(s.state.status, 'won'); assert.deepEqual(s.state.stars, [true, true])
  const idle = fresh('black-friday'); for (let i = 0; i < 1100; i++) idle.tick(0.5)
  assert.equal(idle.state.status, 'lost')
})

test('aucune coordonnée dans les événements : ids de nœuds et points de contrôle seulement', () => {
  const s = fresh('tutoriel'); const ev = []; s.on('*', e => ev.push(e)); s.tick(100)
  const sp = ev.find(e => e.type === 'spawn' && e.kind === 'threat')
  assert.deepEqual(sp.entry, ['p0', 'lb'])
  for (const e of ev) assert.ok(!('x' in e) && !('z' in e))
})
