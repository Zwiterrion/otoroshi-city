/* Gestes de navigation : souris, pavé tactile, écran tactile.
   Glisser déplace, Cmd ou Ctrl + glisser tourne (clic droit, clic molette et Maj aussi), la molette zoome vers le curseur.
   Ne connaît ni three.js ni la ville : tout passe par l'objet `view`. */
const CLICK_SLOP = 6
const LINE_HEIGHT = 33
const WHEEL_LIMIT = 240

export const isMac = () => /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '')

export const modifierName = () => (isMac() ? 'Cmd' : 'Ctrl')

export function dragKind(event, canPan) {
  const turnButton = (event.buttons & 2) || (event.buttons & 4)
  const turnKey = event.metaKey || event.ctrlKey || event.shiftKey

  return !canPan || turnButton || turnKey ? 'turn' : 'pan'
}

/* Un pincement sur pavé tactile arrive comme une molette avec ctrlKey à true, sans que la touche soit enfoncée :
   `ctrlHeld` (suivi au clavier) permet de distinguer les deux. */
export function wheelKind(event, ctrlHeld) {
  if (event.metaKey || (event.ctrlKey && ctrlHeld))
    return 'turn'

  return event.ctrlKey ? 'pinch' : 'zoom'
}

export function wheelDelta(event) {
  const unit = event.deltaMode === 1 ? LINE_HEIGHT : 1
  const raw = (event.deltaY || event.deltaX) * unit

  return Math.max(-WHEEL_LIMIT, Math.min(WHEEL_LIMIT, raw))
}

export const zoomFactor = (delta, kind) => Math.exp(delta * (kind === 'pinch' ? 0.01 : 0.0012))

/* view : {canPan(), pan(dx,dy), turn(dx,dy), twist(angle), zoom(facteur,x,y), hover(event)->bool, click(event)} */
export function createControls(canvas, view) {
  const pointers = new Map()
  let travel = 0
  let pinch = null
  let ctrlHeld = false
  let modifierHeld = false

  const idleCursor = over => {
    if (modifierHeld)
      return 'move'

    return over ? 'pointer' : 'grab'
  }

  const setModifier = event => {
    const before = modifierHeld

    ctrlHeld = event.ctrlKey
    modifierHeld = event.ctrlKey || event.metaKey

    if (!pointers.size && before !== modifierHeld)
      canvas.style.cursor = idleCursor(false)
  }

  const twoFingers = () => {
    const [a, b] = [...pointers.values()]
    const dx = b.clientX - a.clientX
    const dy = b.clientY - a.clientY

    return {
      distance: Math.hypot(dx, dy),
      angle: Math.atan2(dy, dx),
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
    }
  }

  const onPinch = () => {
    const next = twoFingers()

    if (pinch) {
      const turn = next.angle - pinch.angle

      view.zoom(pinch.distance / Math.max(1, next.distance), next.x, next.y)
      view.twist(Math.atan2(Math.sin(turn), Math.cos(turn)))
    }

    pinch = next
  }

  const onDrag = (event, dx, dy) => {
    if (travel <= CLICK_SLOP)
      return

    if (dragKind(event, view.canPan()) === 'pan') {
      canvas.style.cursor = 'grabbing'
      view.pan(dx, dy)
      return
    }

    canvas.style.cursor = 'move'
    view.turn(dx, dy)
  }

  canvas.addEventListener('pointerdown', event => {
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, event)
    pinch = null

    if (pointers.size === 1)
      travel = 0
  })

  canvas.addEventListener('pointermove', event => {
    if (!pointers.size) {
      canvas.style.cursor = idleCursor(view.hover(event))
      return
    }

    const last = pointers.get(event.pointerId)

    if (!last)
      return

    const dx = event.clientX - last.clientX
    const dy = event.clientY - last.clientY

    pointers.set(event.pointerId, event)

    if (pointers.size === 2) {
      travel = Infinity
      onPinch()
      return
    }

    travel += Math.abs(dx) + Math.abs(dy)
    onDrag(event, dx, dy)
  })

  const release = event => {
    const known = pointers.delete(event.pointerId)
    const modified = event.metaKey || event.ctrlKey || event.shiftKey
    const isClick = known && event.type === 'pointerup' && event.button === 0 && !modified && travel <= CLICK_SLOP

    pinch = null

    if (isClick)
      view.click(event)

    if (!pointers.size)
      canvas.style.cursor = idleCursor(false)
  }

  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('contextmenu', event => event.preventDefault())

  canvas.addEventListener('wheel', event => {
    event.preventDefault()

    const kind = wheelKind(event, ctrlHeld)
    const delta = wheelDelta(event)

    if (kind === 'turn') {
      view.turn(delta * 0.5, 0)
      return
    }

    view.zoom(zoomFactor(delta, kind), event.clientX, event.clientY)
  }, { passive: false })

  addEventListener('keydown', setModifier)
  addEventListener('keyup', setModifier)
  addEventListener('blur', () => {
    ctrlHeld = false
    modifierHeld = false
  })
}
