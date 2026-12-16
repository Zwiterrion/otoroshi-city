import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { validateDir, validateEntries, loadSchemas, checkRef, DASH } from '../tools/validate.mjs'
import { CONTENT, ECO, ROOT } from './helpers.mjs'

const haveEco = fs.existsSync(path.join(ECO, 'otoroshi'))
const schemas = loadSchemas(CONTENT)
const entry = (file, data) => ({ file, raw: JSON.stringify(data), data })
const base = () => validateDir(CONTENT, { eco: haveEco ? ECO : null })

test('le contenu livré est valide (références, sources, durées, tirets)', { skip: !haveEco && 'dépôts /eco absents' }, () => {
  const r = base()
  assert.deepEqual(r.errors, [])
  assert.ok(r.entries.length >= 20)
})

test('chaque réponse d\'une menace porte wire et verified', () => {
  const { content } = base()
  for (const t of Object.values(content.threats)) for (const a of t.answers) {
    assert.ok(a.wire && 'status' in a.wire, `${t.id}: wire`)
    assert.equal(typeof a.verified, 'boolean', `${t.id}: verified`)
    if (a.observe) { assert.ok(a.observe.wire); assert.equal(typeof a.observe.verified, 'boolean') }
  }
})

test('aucun tiret long dans les fichiers du dépôt de ce module', () => {
  const files = []
  const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', 'dist'].includes(f.name)) continue; const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(json|mjs|js|md)$/.test(f.name) && ['content', 'tools', 'test'].some(x => p.includes(path.sep + x + path.sep)) || ['sim.js', 'NOTES.md'].includes(f.name)) files.push(p) } }
  walk(ROOT)
  assert.ok(files.length > 20)
  for (const f of files) assert.ok(!DASH.test(fs.readFileSync(f, 'utf8')), f)
})

// ---- le validateur détecte bien les fautes
const clone = () => base().entries.map(e => ({ ...e, data: structuredClone(e.data), raw: e.raw }))
const run = es => validateEntries(es.map(e => ({ ...e, raw: JSON.stringify(e.data) })), { eco: haveEco ? ECO : null, schemas })
const find = (es, id) => es.find(e => e.data && e.data.id === id)

test('validateur : tiret long', () => { const es = clone(); const e = find(es, 'fausse-cle'); e.data.hint.fr += ' ' + String.fromCharCode(0x2014) + ' oups'; assert.ok(run(es).some(m => /tiret long/.test(m))) })
test('validateur : exit de plus de 2 s', () => { const es = clone(); find(es, 'vacuum').data.duration = 2.5; assert.ok(run(es).some(m => /2 s|durée/.test(m))) })
test('validateur : source absente ou vide', () => {
  let es = clone(); delete find(es, 'fausse-cle').data.source; assert.ok(run(es).some(m => /source/.test(m)))
  es = clone(); find(es, 'fausse-cle').data.source = []; assert.ok(run(es).some(m => /source vide/.test(m)))
})
test('validateur : source inexistante', { skip: !haveEco }, () => {
  const es = clone(); find(es, 'fausse-cle').data.source = [{ ref: 'otoroshi/nexiste/pas.md' }]; assert.ok(run(es).some(m => /ls-tree/.test(m)))
  assert.match(checkRef('https://exemple.com/x', ECO), /non officielle/)
  assert.equal(checkRef('https://cloud-apim.github.io/otoroshi-waf-extension/', ECO), null)
})
test('validateur : références croisées', () => {
  let es = clone(); find(es, 'fausse-cle').data.answers[0].exit = 'inconnu'; assert.ok(run(es).some(m => /exit inconnu/.test(m)))
  es = clone(); find(es, 'waf').data.unlock.threat = 'fantome'; assert.ok(run(es).some(m => /unlock inconnue/.test(m)))
  es = clone(); find(es, 'tutoriel').data.game.waves[0].spawns[0].threat = 'x-y'; assert.ok(run(es).some(m => /menace inconnue/.test(m)))
  es = clone(); find(es, 'injection-sql').data.answers[0].control = 'waf.zzz'; assert.ok(run(es).some(m => /contrôle inconnu/.test(m)))
})
test('validateur : nombre hors "game" et libellé de valeur de jeu', () => {
  let es = clone(); find(es, 'fausse-cle').data.weight = 3; assert.ok(run(es).some(m => /nombre hors|champ inconnu/.test(m)))
  es = clone(); find(es, 'waf').data.game.label = 'mesure'; assert.ok(run(es).some(m => /valeur de jeu/.test(m)))
})
test('validateur : verbe d\'exit inconnu et ancre inconnue', () => {
  let es = clone(); find(es, 'vacuum').data.steps.push({ do: 'explode', t0: 0 }); assert.ok(run(es).some(m => /verbe|hors de/.test(m)))
  es = clone(); find(es, 'vacuum').data.steps[0].at = '@lune'; assert.ok(run(es).some(m => /ancre/.test(m)))
})
test('validateur : post-mortem sans blâme', () => { const es = clone(); find(es, 'overflow').data.text.fr = 'Vous avez oublié le quota.'; assert.ok(run(es).some(m => /blâme/.test(m))) })
