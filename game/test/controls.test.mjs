import test from 'node:test'
import assert from 'node:assert/strict'
import { dragKind, wheelDelta, wheelKind, zoomFactor } from '../controls.js'

const event = (extra = {}) => ({ buttons: 1, deltaX: 0, deltaY: 0, deltaMode: 0, ...extra })

test('glisser déplace, avec Cmd, Ctrl, Maj ou un autre bouton on tourne', () => {
  assert.equal(dragKind(event(), true), 'pan')

  for (const extra of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { buttons: 2 }, { buttons: 4 }])
    assert.equal(dragKind(event(extra), true), 'turn')

  assert.equal(dragKind(event(), false), 'turn')
})

test('molette : zoom, rotation avec la touche enfoncée, pincement sans elle', () => {
  assert.equal(wheelKind(event(), false), 'zoom')
  assert.equal(wheelKind(event({ metaKey: true }), false), 'turn')
  assert.equal(wheelKind(event({ ctrlKey: true }), true), 'turn')
  assert.equal(wheelKind(event({ ctrlKey: true }), false), 'pinch')
})

test('zoom : sens, réversibilité et bornes', () => {
  assert.ok(zoomFactor(-100, 'zoom') < 1)
  assert.ok(Math.abs(zoomFactor(100, 'zoom') * zoomFactor(-100, 'zoom') - 1) < 1e-9)
  assert.equal(wheelDelta(event({ deltaY: 9000 })), 240)
  assert.equal(wheelDelta(event({ deltaY: 3, deltaMode: 1 })), 99)
})
