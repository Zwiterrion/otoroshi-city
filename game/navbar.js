/* Barre de vue, en bas à droite : boussole, rotation, zoom, vue du dessus, vue d'ensemble et aide des gestes. */
import css from './navbar.css'
import { modifierName } from './controls.js'

const el = (tag, attributes, ...children) => {
  const node = document.createElement(tag)

  for (const [name, value] of Object.entries(attributes))
    node.setAttribute(name, value)

  node.append(...children)

  return node
}

const gestures = modifier => [
  ['Glisser', 'se déplacer'],
  [`${modifier} + glisser`, 'tourner et incliner'],
  [`${modifier} + molette`, 'tourner sur place'],
  ['Molette ou pincement', 'zoomer vers le curseur'],
  ['Clic droit + glisser', 'tourner aussi'],
  ['Flèches ou ZQSD', 'se déplacer'],
  ['A et E', 'tourner'],
  ['0 à 6', 'aller à un quartier'],
  ['Clic sur un bâtiment', 'l’ouvrir'],
]

/* actions : {left(), right(), in(), out(), north(), top(), home()} */
export function createNavbar(actions) {
  const modifier = modifierName()

  const button = (id, label, content, action) => {
    const node = el('button', { type: 'button', id: `nav-${id}`, 'aria-label': label, title: label }, content)
    node.addEventListener('click', action)

    return node
  }

  const needle = el('span', { class: 'nav-needle', 'aria-hidden': 'true' })

  const help = el('dl', { id: 'nav-help', hidden: '' })

  for (const [gesture, effect] of gestures(modifier))
    help.append(el('dt', {}, gesture), el('dd', {}, effect))

  const helpButton = button('aide', 'Aide : gestes et raccourcis', '?', () => {
    help.hidden = !help.hidden
    helpButton.setAttribute('aria-expanded', String(!help.hidden))
  })
  helpButton.setAttribute('aria-expanded', 'false')
  helpButton.setAttribute('aria-controls', 'nav-help')

  const bar = el('div', { id: 'nav', role: 'toolbar', 'aria-label': 'Vue' },
    button('north', 'Remettre le nord en haut', needle, actions.north),
    button('left', 'Tourner à gauche', '↺', actions.left),
    button('right', 'Tourner à droite', '↻', actions.right),
    button('out', 'Dézoomer', '−', actions.out),
    button('in', 'Zoomer', '+', actions.in),
    button('top', 'Vue du dessus', 'Dessus', actions.top),
    button('home', 'Vue d’ensemble', 'Tout voir', actions.home),
    helpButton)

  const tip = el('p', { id: 'nav-tip' }, `Glisser : se déplacer. ${modifier} + glisser : tourner. Molette : zoomer.`)

  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  document.body.append(tip, help, bar)

  return {
    update(azimuth) {
      needle.style.transform = `rotate(${azimuth}rad)`
    },
  }
}
