/* Carte de la leçon en cours : énoncé, choix, échange HTTP, explication. */
import css from './lessons.css'

const el = (tag, attributes, ...children) => {
  const node = document.createElement(tag)

  for (const [name, value] of Object.entries(attributes))
    node.setAttribute(name, value)

  node.append(...children.filter(Boolean))

  return node
}

const RESULT_LABEL = { passe: 'Passe', refuse: 'Refusée', info: 'Résultat' }

export function createLessonCard(lessons) {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)

  const card = el('section', { id: 'lesson', 'aria-label': 'Leçon en cours', hidden: '' })
  document.body.append(card)

  let shown = 0

  const button = (id, label, action, disabled = false) => {
    const node = el('button', { type: 'button', 'data-lesson': id }, label)
    node.disabled = disabled
    node.addEventListener('click', action)

    return node
  }

  const choiceButton = (view, label, position) => {
    const answered = view.phase === 'done'
    const node = button(`choix-${position}`, label, () => lessons.choose(position), answered)

    if (answered && position === view.step.bonne)
      node.className = 'good'
    else if (answered && position === view.answer)
      node.className = 'bad'

    return node
  }

  const question = view => {
    const { step } = view
    const choices = el('div', { class: 'ls-choices' }, ...step.choix.map((label, i) => choiceButton(view, label, i)))

    if (view.phase !== 'done')
      return [choices]

    const verdict = view.answer === step.bonne ? 'Exact. ' : 'Pas tout à fait. '

    return [choices, el('p', { class: 'ls-learn' }, el('b', {}, verdict), step.explication)]
  }

  const exchange = ({ step, result }) => {
    if (!step.requete && !result)
      return null

    return el('div', { class: 'ls-wire' },
      step.requete && el('pre', {}, step.requete),
      result && el('p', { class: `ls-result ${result.status}` }, el('b', {}, RESULT_LABEL[result.status]), result.text))
  }

  const action = view => {
    const { step, phase, result } = view
    const labels = { idle: step.bouton, running: 'Regardez la ville…', done: 'Recommencer' }
    const trigger = button('agir', labels[phase], lessons.act, phase === 'running')
    trigger.className = phase === 'done' ? '' : 'ls-main'

    return [
      exchange(view),
      result?.detail && el('p', {}, result.detail),
      phase === 'done' && el('p', { class: 'ls-learn' }, el('b', {}, 'À retenir. '), step.retenir),
      el('div', { class: 'ls-row' }, trigger),
    ]
  }

  const body = view => {
    if (view.step.type === 'question')
      return question(view)

    return view.step.type === 'action' ? action(view) : []
  }

  const nextLabel = view => {
    if (!view.isLast)
      return 'Continuer'

    return view.hasNextLesson ? 'Leçon suivante' : 'Terminer'
  }

  function render() {
    const view = lessons.view()

    card.hidden = !view
    document.body.classList.toggle('lesson-on', Boolean(view))

    if (!view)
      return

    const next = button('suite', nextLabel(view), lessons.next, view.phase !== 'done')
    next.className = 'ls-main'

    const content = el('div', { class: 'ls-body', 'aria-live': 'polite' },
      el('h2', { tabindex: '-1' }, view.step.titre),
      el('p', {}, view.step.texte),
      ...body(view))

    const hadFocus = card.contains(document.activeElement)

    card.replaceChildren(
      el('header', {},
        el('p', {}, el('b', {}, view.lesson), ` ${view.index + 1} / ${view.total}`),
        button('quitter', 'Quitter', lessons.stop)),
      content,
      el('footer', {}, button('retour', 'Retour', lessons.previous, view.index === 0), next))

    if (hadFocus)
      content.querySelector('h2').focus({ preventScroll: true })

    if (view.phase === 'done')
      content.scrollTop = content.scrollHeight
  }

  return {
    render,

    /* 0 à 1 : sert à décaler la vue pour que l'action reste visible à côté de la carte */
    tick(dt) {
      const target = lessons.active ? 1 : 0
      shown += (target - shown) * Math.min(1, dt * 6)

      return shown
    },
  }
}
