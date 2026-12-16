import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { LESSONS } from '../lessons-data.js'
import { createLessons, environmentAt } from '../lessons.js'
import { DASH } from '../tools/validate.mjs'

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const threats = JSON.parse(read('xdata/threats.json'))

function city() {
  const calls = []
  const log = name => (...args) => { calls.push([name, ...args]) }

  return {
    calls,
    suspect: null,
    ready: () => true,
    begin: log('begin'),
    reset: log('reset'),
    end: log('end'),
    setExt: log('setExt'),
    look: log('look'),
    surge: log('surge'),
    outage: log('outage'),
    changed: () => {},
    send(id) {
      this.suspect = { id }
      return this.suspect
    },
    follow: () => ({ citizen: true }),
    arrived: () => true,
  }
}

const playStep = (lessons, H) => {
  const { step } = lessons.view()

  if (step.type === 'question')
    lessons.choose(step.bonne)

  if (step.type === 'action') {
    lessons.act()
    lessons.tick(0.1)

    if (step.faire.envoyer)
      lessons.resolved(H.suspect)
    else
      lessons.tick(10)
  }
}

test('contenu : chaque étape est complète et chaque menace existe', () => {
  for (const lesson of LESSONS) {
    assert.ok(lesson.source.length, lesson.id)

    for (const step of lesson.etapes) {
      const where = `${lesson.id} / ${step.titre}`

      if (step.type === 'question') {
        assert.ok(step.choix[step.bonne], where)
        assert.ok(step.explication, where)
      }

      if (step.type === 'action') {
        assert.ok(step.bouton && step.retenir, where)
        assert.ok(step.attendu || step.resultat, where)
      }

      if (step.faire?.envoyer)
        assert.ok(threats.some(threat => threat.id === step.faire.envoyer), where)
    }
  }
})

test('le résultat annoncé correspond à l’état du contrôle qui traite la menace', () => {
  for (const lesson of LESSONS) lesson.etapes.forEach((step, index) => {
    if (!step.faire?.envoyer)
      return

    const threat = threats.find(candidate => candidate.id === step.faire.envoyer)
    const { modes } = environmentAt(lesson, index + 1)
    const blocks = (modes[threat.control.id] ?? 'block') === 'block'

    assert.equal(step.attendu, blocks ? 'refuse' : 'passe', `${lesson.id} / ${step.titre}`)
  })
})

test('toutes les leçons se jouent du début à la fin, à la suite', () => {
  const H = city()
  const saved = new Map()
  const store = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) }
  const lessons = createLessons(H, { threats, store })
  const total = LESSONS.reduce((sum, lesson) => sum + lesson.etapes.length, 0)

  lessons.start(LESSONS[0].id)

  for (let i = 0; i < total; i++) {
    playStep(lessons, H)
    assert.equal(lessons.view().phase, 'done', lessons.view().step.titre)
    lessons.next()
  }

  assert.equal(lessons.active, false)
  assert.equal(H.calls.filter(([name]) => name === 'begin').length, 1)
  assert.equal(H.calls.filter(([name]) => name === 'end').length, 1)
  assert.equal(JSON.parse([...saved.values()][0]).length, LESSONS.length)
})

test('rien n’avance sans le joueur, et un autre suspect ne valide pas l’étape', () => {
  const H = city()
  const lessons = createLessons(H, { threats })

  lessons.start('waf')
  lessons.tick(1000)
  lessons.next()
  assert.equal(lessons.view().index, 0)

  lessons.act()
  lessons.tick(0.1)
  lessons.resolved({ id: 'autre' })
  assert.equal(lessons.view().phase, 'running')

  lessons.resolved(H.suspect)
  assert.equal(lessons.view().result.status, 'passe')
})

test('WAF : éteint, observe, bloque, et retour en arrière', () => {
  const H = city()
  const lessons = createLessons(H, { threats })
  const seen = []

  assert.equal(lessons.sees('waf.owasp'), undefined)
  lessons.start('waf')

  for (let i = 0; i < 6; i++) {
    playStep(lessons, H)
    seen.push(lessons.sees('waf.owasp'))

    if (i < 5)
      lessons.next()
  }

  assert.deepEqual(seen, [false, false, false, false, false, true])
  assert.match(lessons.view().result.text, /403/)

  lessons.previous()
  assert.equal(lessons.sees('waf.owasp'), false)
})

test('aucun tiret long dans les nouveaux modules', () => {
  for (const file of ['lessons-data.js', 'lessons.js', 'lessons-card.js', 'controls.js', 'navbar.js'])
    assert.ok(!DASH.test(read(file)), file)
})
