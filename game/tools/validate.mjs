#!/usr/bin/env node
// Validateur de contenu sans dépendance (pas d'Ajv, compatible CSP).
// Usage : node tools/validate.mjs [dossier content] [--eco /home/claude/eco] [--also fichier ...]
// Vérifie : schémas (sous-ensemble JSON Schema, données), références croisées,
// champ source (chemin existant par git ls-tree ou URL officielle), exit <= 2 s,
// absence de tiret long, valeurs chiffrées uniquement sous "game", lexique sans blâme.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const DASH = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x2015) + ']')
export const KIND_DIR = { building: 'buildings', threat: 'threats', exit: 'exits', request: 'requests', event: 'events', scenario: 'scenarios', postmortem: 'postmortem' }
const OFFICIAL = ['https://otoroshi.io/', 'https://www.otoroshi.io/', 'https://maif.github.io/otoroshi/', 'https://cloud-apim.github.io/', 'https://github.com/MAIF/', 'https://github.com/cloud-apim/', 'https://raw.githubusercontent.com/MAIF/', 'https://raw.githubusercontent.com/cloud-apim/', 'https://www.cloud-apim.com/', 'https://cloud-apim.com/']
const BLAME = [/coupable/i, /\bvotre faute\b/i, /\bta faute\b/i, /à cause de vous/i, /vous (avez|aviez|auriez) (oublié|négligé|raté|échoué)/i, /incomp[ée]tent/i, /\bnul\b/i]
const VERBS = ['scale', 'rise', 'spin', 'move', 'burst', 'flash', 'shake', 'hide', 'stamp', 'lob', 'clone', 'ghost', 'label', 'fade', 'prop']
const ANCHORS = ['@controle', '@ciel', '@boite', '@toboggan', '@porte']
const MAX_EXIT = 2

// ---------- sous-ensemble JSON Schema ----------
function typeOf(v) { return v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v }
function typeOk(v, t) { const k = typeOf(v); return t === k || (t === 'number' && k === 'integer') }
export function checkSchema(v, s, defs, p, errs) {
  if (s.$ref) { const n = s.$ref.replace('#/definitions/', ''); if (!defs[n]) { errs.push(`${p}: schéma inconnu ${n}`); return } return checkSchema(v, defs[n], defs, p, errs) }
  if (s.const !== undefined && v !== s.const) errs.push(`${p}: doit valoir ${JSON.stringify(s.const)}`)
  if (s.enum && !s.enum.includes(v)) errs.push(`${p}: valeur ${JSON.stringify(v)} hors de ${JSON.stringify(s.enum)}`)
  if (s.type) { const ts = [].concat(s.type); if (!ts.some(t => typeOk(v, t))) { errs.push(`${p}: type ${typeOf(v)} au lieu de ${ts.join('|')}`); return } }
  if (typeof v === 'string') {
    if (s.minLength && v.length < s.minLength) errs.push(`${p}: chaîne trop courte`)
    if (s.pattern && !new RegExp(s.pattern).test(v)) errs.push(`${p}: ${JSON.stringify(v)} ne respecte pas ${s.pattern}`)
  }
  if (typeof v === 'number') {
    if (s.minimum !== undefined && v < s.minimum) errs.push(`${p}: ${v} < ${s.minimum}`)
    if (s.maximum !== undefined && v > s.maximum) errs.push(`${p}: ${v} > ${s.maximum}`)
  }
  if (Array.isArray(v)) {
    if (s.minItems && v.length < s.minItems) errs.push(`${p}: au moins ${s.minItems} éléments`)
    if (s.items) v.forEach((x, i) => checkSchema(x, s.items, defs, `${p}[${i}]`, errs))
  }
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const r of s.required || []) if (!(r in v)) errs.push(`${p}: champ obligatoire absent "${r}"`)
    const props = s.properties || {}
    for (const k of Object.keys(v)) {
      if (props[k]) checkSchema(v[k], props[k], defs, `${p}.${k}`, errs)
      else if (s.additionalProperties === false) errs.push(`${p}: champ inconnu "${k}"`)
      else if (s.additionalProperties && typeof s.additionalProperties === 'object') checkSchema(v[k], s.additionalProperties, defs, `${p}.${k}`, errs)
    }
  }
}

// ---------- sources ----------
const lsCache = new Map()
function repoFiles(eco, repo) {
  const key = eco + '/' + repo
  if (lsCache.has(key)) return lsCache.get(key)
  let set = null
  try { set = new Set(execFileSync('git', ['-C', key, 'ls-tree', '-r', 'HEAD', '--name-only'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean)) } catch { set = null }
  lsCache.set(key, set)
  return set
}
export function checkRef(ref, eco) {
  if (/^https?:\/\//.test(ref)) return OFFICIAL.some(o => ref.startsWith(o)) ? null : `URL non officielle : ${ref}`
  if (!eco) return `chemin non vérifiable sans --eco : ${ref}`
  const i = ref.indexOf('/')
  if (i < 0) return `source illisible (dépôt/chemin attendu) : ${ref}`
  const repo = ref.slice(0, i), rel = ref.slice(i + 1)
  if (!fs.existsSync(path.join(eco, repo))) return `dépôt absent de ${eco} : ${repo}`
  const files = repoFiles(eco, repo)
  if (!files) return `git ls-tree impossible pour ${repo}`
  return files.has(rel) ? null : `chemin absent de git ls-tree HEAD (${repo}) : ${rel}`
}

// ---------- parcours ----------
function numbersOutsideGame(v, p, out, ok) {
  if (typeof v === 'number') { if (!ok(p)) out.push(p); return }
  if (Array.isArray(v)) return v.forEach((x, i) => numbersOutsideGame(x, `${p}[${i}]`, out, ok))
  if (v && typeof v === 'object') for (const k of Object.keys(v)) numbersOutsideGame(v[k], p ? `${p}.${k}` : k, out, ok)
}
// Un nombre est une valeur de jeu s'il vit sous "game", dans un exit (durées, étapes) ou dans wire.status.
const numOk = p => /(^|\.)game(\.|\[|$)/.test(p) || /(^|\.)(steps|calm)(\.|\[|$)/.test(p) || /(^|\.)duration$/.test(p) || /\.wire\.status$/.test(p)

export function loadSchemas(dir) {
  const sdir = path.join(dir, 'schema')
  const defs = JSON.parse(fs.readFileSync(path.join(sdir, 'defs.schema.json'), 'utf8')).definitions
  const out = {}
  for (const f of fs.readdirSync(sdir)) if (f.endsWith('.schema.json') && f !== 'defs.schema.json') out[f.replace('.schema.json', '')] = JSON.parse(fs.readFileSync(path.join(sdir, f), 'utf8'))
  return { defs, schemas: out }
}
export function readEntries(dir) {
  const entries = []
  const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(d, f.name)
    if (f.isDirectory()) { if (f.name !== 'schema') walk(full) } else if (f.name.endsWith('.json')) {
      const raw = fs.readFileSync(full, 'utf8')
      let data = null, parseError = null
      try { data = JSON.parse(raw) } catch (e) { parseError = e.message }
      entries.push({ file: path.relative(dir, full), raw, data, parseError })
    } } }
  walk(dir)
  return entries
}
export function groupContent(entries) {
  const c = { balance: null, buildings: {}, threats: {}, exits: {}, requests: {}, events: {}, scenarios: {}, postmortem: {} }
  for (const e of entries) {
    const d = e.data; if (!d || !d.kind || !d.id) continue
    if (d.kind === 'balance') c.balance = d
    else if (KIND_DIR[d.kind]) c[KIND_DIR[d.kind]][d.id] = d
  }
  return c
}

export function validateEntries(entries, opts = {}) {
  const errors = [], err = (f, m) => errors.push(`${f}: ${m}`)
  const { defs, schemas } = opts.schemas
  const seen = new Set()
  for (const e of entries) {
    if (e.parseError) { err(e.file, `JSON illisible (${e.parseError})`); continue }
    if (DASH.test(e.raw)) err(e.file, 'tiret long interdit')
    const d = e.data
    const sch = schemas[d.kind]
    if (!sch) { err(e.file, `kind inconnu "${d.kind}"`); continue }
    const local = []; checkSchema(d, sch, defs, '$', local); local.forEach(m => err(e.file, m))
    const key = d.kind + ':' + d.id
    if (seen.has(key)) err(e.file, `id en double ${key}`); seen.add(key)
    if (d.kind !== 'balance' && path.basename(e.file, '.json') !== d.id) err(e.file, `nom de fichier différent de l'id "${d.id}"`)
    // source obligatoire
    if (!Array.isArray(d.source)) err(e.file, 'source obligatoire')
    else if (d.source.length === 0 && d.product_claim !== false) err(e.file, 'source vide : ajouter une référence ou déclarer "product_claim": false')
    else if (d.source.length > 0 && d.product_claim === false) { /* autorisé : source facultative en plus */ }
    for (const s of d.source || []) { const m = s && s.ref ? checkRef(s.ref, opts.eco) : 'ref absente'; if (m) err(e.file, m) }
    // valeurs de jeu
    const loose = []; numbersOutsideGame(d, '', loose, numOk)
    for (const p of loose) err(e.file, `nombre hors "game" (valeur de jeu non étiquetée) : ${p}`)
    if (d.game && d.game.label !== 'valeur de jeu') err(e.file, 'game.label doit valoir "valeur de jeu"')
    // lexique sans blâme
    if (d.kind === 'postmortem') for (const l of ['text', 'hint', 'wave']) for (const re of BLAME) if (d[l] && re.test(d[l].fr || '')) err(e.file, `formulation de blâme (${re}) dans ${l}`)
  }
  if (errors.length && entries.some(e => e.parseError || !e.data)) return errors
  // références croisées
  const C = groupContent(entries)
  const ctrl = {}
  for (const b of Object.values(C.buildings)) {
    for (const c of b.controls || []) { if (ctrl[c.id]) errors.push(`buildings/${b.id}: contrôle en double ${c.id}`); ctrl[c.id] = { ...c, building: b.id } }
  }
  for (const b of Object.values(C.buildings)) {
    const f = `buildings/${b.id}.json`
    for (const l of b.levels || []) for (const c of l.controls || []) if (!ctrl[c] || ctrl[c].building !== b.id) err(f, `niveau ${l.id} : contrôle inconnu ${c}`)
    for (const c of b.controls || []) {
      if (c.default_mode !== 'off' && !c.modes.includes(c.default_mode)) err(f, `${c.id} : default_mode ${c.default_mode} absent de modes`)
      if (!c.id.startsWith(b.id + '.')) err(f, `${c.id} : l'id d'un contrôle commence par l'id du bâtiment (${b.id}.)`)
    }
    if (b.unlock.by === 'incident' && !C.threats[b.unlock.threat]) err(f, `menace d'unlock inconnue ${b.unlock.threat}`)
    if (b.unlock.by === 'scenario' && !C.scenarios[b.unlock.scenario]) err(f, `unlock.scenario inconnu ${b.unlock.scenario}`)
    if (opts.nodeIds && !opts.nodeIds.includes(b.node)) err(f, `nœud inconnu ${b.node}`)
  }
  for (const t of Object.values(C.threats)) {
    const f = `threats/${t.id}.json`
    for (const n of t.entry) if (opts.nodeIds && !opts.nodeIds.includes(n)) err(f, `nœud d'entrée inconnu ${n}`)
    for (const a of t.answers) {
      if (!ctrl[a.control]) err(f, `contrôle inconnu ${a.control}`)
      if (!C.exits[a.exit]) err(f, `exit inconnu ${a.exit}`)
      if (a.ghost && !C.exits[a.ghost]) err(f, `exit fantôme inconnu ${a.ghost}`)
      if (ctrl[a.control] && ctrl[a.control].modes.includes('observe') && !(a.ghost && a.observe)) err(f, `${a.control} a un mode observe : ghost et observe (wire, verified) obligatoires`)
      for (const w of [a, a.observe].filter(Boolean)) {
        const m = checkRef(w.wire.ref, opts.eco); if (m) err(f, `wire.ref : ${m}`)
        if (w.verified && !w.wire.ref) err(f, 'verified sans wire.ref')
      }
    }
  }
  for (const x of Object.values(C.exits)) {
    const f = `exits/${x.id}.json`
    if (x.duration > MAX_EXIT) err(f, `durée ${x.duration} s > ${MAX_EXIT} s`)
    for (const [i, s] of (x.steps || []).entries()) {
      if (!VERBS.includes(s.do)) err(f, `étape ${i} : verbe inconnu ${s.do}`)
      if (s.t0 > x.duration || (s.t1 !== undefined && (s.t1 > x.duration || s.t1 < s.t0))) err(f, `étape ${i} : temps hors de la durée`)
      for (const k of ['at', 'to']) if (typeof s[k] === 'string' && s[k].startsWith('@') && !ANCHORS.includes(s[k])) err(f, `étape ${i} : ancre inconnue ${s[k]}`)
    }
    if (x.calm && x.calm.t1 !== undefined && x.calm.t1 > x.duration) err(f, 'calm dépasse la durée')
  }
  for (const r of Object.values(C.requests)) {
    const f = `requests/${r.id}.json`
    for (const n of r.from) if (opts.nodeIds && !opts.nodeIds.includes(n)) err(f, `nœud inconnu ${n}`)
    if (opts.houseIds && r.to.kind === 'maison' && !opts.houseIds.includes(r.to.id)) err(f, `maison inconnue ${r.to.id}`)
  }
  for (const ev of Object.values(C.events)) for (const a of ev.game.apply) if (a.spawn && !C.threats[a.spawn.threat]) err(`events/${ev.id}.json`, `menace inconnue ${a.spawn.threat}`)
  for (const s of Object.values(C.scenarios)) {
    const f = `scenarios/${s.id}.json`
    for (const n of s.needs) if (!C.scenarios[n]) err(f, `scénario requis inconnu ${n}`)
    for (const u of s.unlocks) { const [k, id] = u.split(':'); if (!(k === 'scenario' ? C.scenarios : C.buildings)[id]) err(f, `unlocks inconnu ${u}`) }
    for (const b of s.game.start.built) if (!C.buildings[b]) err(f, `bâtiment de départ inconnu ${b}`)
    s.game.waves.forEach((w, i) => {
      for (const k of Object.keys(w.mix)) if (!C.requests[k]) err(f, `vague ${i} : requête inconnue ${k}`)
      for (const sp of w.spawns) if (!C.threats[sp.threat]) err(f, `vague ${i} : menace inconnue ${sp.threat}`)
      for (const e of w.events || []) if (!C.events[e.id]) err(f, `vague ${i} : événement inconnu ${e.id}`)
    })
    for (const g of s.game.guide) for (const c of [g.when, g.until]) {
      if (c.unlocked && !C.buildings[c.unlocked]) err(f, `guide : bâtiment inconnu ${c.unlocked}`)
      if (c.installed && !C.buildings[c.installed]) err(f, `guide : bâtiment inconnu ${c.installed}`)
      if (c.mode && !ctrl[c.mode[0]]) err(f, `guide : contrôle inconnu ${c.mode[0]}`)
    }
    if (s.mode === 'campaign' && s.game.waves.length === 0) err(f, 'campagne sans vague')
  }
  if (!C.balance) errors.push('balance.json absent')
  for (const k of ['intro', 'overflow', 'breach', 'unarmed', 'false-positive', 'objective']) if (!C.postmortem[k]) errors.push(`postmortem/${k}.json absent`)
  if (!Object.values(C.threats).some(t => t.nature === 'legit-overflow')) errors.push('aucune menace de nature legit-overflow (pic légitime)')
  return errors
}

export function validateDir(dir, opts = {}) {
  const entries = readEntries(dir)
  const extra = []
  for (const f of opts.also || []) { const raw = fs.readFileSync(f, 'utf8'); if (DASH.test(raw)) extra.push(`${f}: tiret long interdit`) }
  const errors = validateEntries(entries, { ...opts, schemas: loadSchemas(dir) })
  return { errors: [...errors, ...extra], entries, content: groupContent(entries) }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2)
  let dir = path.join(HERE, '..', 'content'), eco = process.env.ECO || '/home/claude/eco', also = []
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--eco') eco = a[++i]
    else if (a[i] === '--also') { while (a[i + 1] && !a[i + 1].startsWith('--')) also.push(a[++i]) }
    else dir = a[i]
  }
  const r = validateDir(dir, { eco, also })
  if (r.errors.length) { console.error(r.errors.map(e => 'ERREUR ' + e).join('\n')); console.error(`${r.errors.length} erreur(s)`); process.exit(1) }
  console.log(`contenu valide : ${r.entries.length} fichiers`)
}
