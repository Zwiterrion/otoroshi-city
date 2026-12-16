/* Déroulé des leçons, sans DOM ni three.js. La ville joue les images (objet H), la carte affiche `view()`.
   Aucun chrono : rien n'avance tant que le joueur n'a pas agi. */
import { LESSONS } from './lessons-data.js'

const STORE_KEY = 'otoroshi-city:lessons'
const SHORT_WAIT = 4
const MAX_WAIT = 60

const readDone = store => {
  try {
    return new Set(JSON.parse(store?.getItem(STORE_KEY) ?? '[]'))
  } catch {
    return new Set()
  }
}

/* Extensions et contrôles tels qu'ils doivent être juste avant l'étape `index`. */
export function environmentAt(lesson, index) {
  const played = lesson.etapes.slice(0, index).map(step => step.faire ?? {})

  return {
    ext: Object.assign({}, lesson.ext, ...played.map(effect => effect.ext)),
    modes: Object.assign({}, lesson.modes, ...played.map(effect => effect.modes)),
  }
}

/* H : {ready(), begin(), reset(), end(), setExt(ext), look(bâtiment), send(menace)->suspect|null, follow()->habitant|null,
        arrived(habitant), surge(), outage(type), changed()} */
export function createLessons(H, { threats, store } = {}) {
  const done = readDone(store)
  let lesson = null
  let index = 0
  let phase = 'idle'
  let answer = null
  let modes = {}
  let actor = null
  let waited = 0

  const step = () => lesson.etapes[index]

  const markDone = id => {
    done.add(id)

    try {
      store?.setItem(STORE_KEY, JSON.stringify([...done]))
    } catch {
      /* stockage indisponible (navigation privée) : la progression ne dure que la visite */
    }
  }

  const applyEnvironment = position => {
    const environment = environmentAt(lesson, position)

    modes = environment.modes
    H.setExt(environment.ext)
  }

  function goTo(position) {
    index = position
    phase = step().type === 'lire' ? 'done' : 'idle'
    answer = null
    actor = null
    waited = 0
    applyEnvironment(index)

    if (step().vue)
      H.look(step().vue)

    H.changed()
  }

  function start(id) {
    if (!H.ready())
      return false

    if (lesson)
      H.reset()
    else
      H.begin()

    lesson = LESSONS.find(candidate => candidate.id === id)
    goTo(0)

    return true
  }

  function stop() {
    if (!lesson)
      return

    lesson = null
    actor = null
    modes = {}
    H.end()
    H.changed()
  }

  function next() {
    if (phase !== 'done')
      return

    if (index + 1 < lesson.etapes.length) {
      goTo(index + 1)
      return
    }

    const following = LESSONS[LESSONS.indexOf(lesson) + 1]
    markDone(lesson.id)

    if (following)
      start(following.id)
    else
      stop()
  }

  function previous() {
    if (index > 0)
      goTo(index - 1)
  }

  function choose(choice) {
    if (step().type !== 'question' || phase === 'done')
      return

    answer = choice
    phase = 'done'
    H.changed()
  }

  function act() {
    if (step().type !== 'action' || phase === 'running')
      return

    const effect = step().faire

    phase = 'running'
    waited = 0
    actor = null
    applyEnvironment(index + 1)

    if (effect.pic)
      H.surge()

    if (effect.panne)
      H.outage(effect.panne)

    H.changed()
  }

  function finishAction() {
    phase = 'done'
    H.changed()
  }

  function tick(dt) {
    if (!lesson || phase !== 'running')
      return

    const effect = step().faire
    waited += dt

    if (effect.envoyer)
      actor ??= H.send(effect.envoyer)

    if (effect.suivre)
      actor ??= H.follow()

    const hasActor = effect.envoyer || effect.suivre
    const arrived = effect.suivre && actor && H.arrived(actor)
    const limit = hasActor ? MAX_WAIT : SHORT_WAIT

    if (arrived || waited >= limit)
      finishAction()
  }

  /* appelé par le moteur quand un suspect disparaît ou atteint le service */
  function resolved(suspect) {
    if (lesson && phase === 'running' && suspect === actor)
      finishAction()
  }

  /* undefined laisse au moteur son comportement habituel */
  function sees(control) {
    const controlMode = lesson ? modes[control] : undefined

    return controlMode === undefined ? undefined : controlMode === 'block'
  }

  function result() {
    const current = step()

    if (current.type !== 'action' || phase !== 'done')
      return null

    if (current.attendu === 'passe')
      return { status: 'passe', text: 'Transmise au service' }

    if (current.attendu === 'refuse') {
      const threat = threats.find(candidate => candidate.id === current.faire.envoyer)

      return { status: 'refuse', text: `${threat.wire.code} : ${threat.wire.label}`, detail: threat.tip.fr }
    }

    return { status: 'info', text: current.resultat }
  }

  function view() {
    if (!lesson)
      return null

    return {
      lesson: lesson.nom,
      step: step(),
      index,
      total: lesson.etapes.length,
      phase,
      answer,
      result: result(),
      isLast: index + 1 === lesson.etapes.length,
      hasNextLesson: LESSONS.indexOf(lesson) + 1 < LESSONS.length,
    }
  }

  /* format attendu par l'onglet de la barre latérale (ui.js) */
  function provider() {
    return LESSONS.map((item, position) => {
      const isCurrent = item === lesson
      const isDone = done.has(item.id)
      const startLabel = isDone ? 'Refaire' : 'Commencer'
      const idleState = isDone ? 'Terminée.' : `${item.etapes.length} étapes`

      return {
        id: item.id,
        nom: `${position + 1}. ${item.nom}`,
        texte: item.brief,
        actif: isCurrent,
        etat: isCurrent ? `Étape ${index + 1} sur ${item.etapes.length}` : idleState,
        bouton: isCurrent ? 'Quitter la leçon' : startLabel,
        action: isCurrent ? stop : () => start(item.id),
      }
    })
  }

  return {
    start, stop, next, previous, choose, act, tick, resolved, sees, view, provider,
    get active() { return lesson !== null },
  }
}
