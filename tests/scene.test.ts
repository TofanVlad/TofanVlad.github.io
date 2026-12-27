import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sceneStateAt } from '../app/three/progress.ts'
import { createSea, createSky, SEA_SPREAD } from '../app/three/shapes.ts'

const at = (about: number, projects: number, contacts: number, reducedMotion = false) => (
  sceneStateAt({ about, projects, contacts }, reducedMotion)
)

test('the scene goes from globe to sea to sky, and is gone behind the projects', () => {
  assert.deepEqual(at(0, 0, 0), { shape: 0, dotsOpacity: 1, starsOpacity: 1 })
  assert.deepEqual(at(0.5, 0, 0), { shape: 0.5, dotsOpacity: 1, starsOpacity: 1 })
  assert.deepEqual(at(1, 1, 0), { shape: 1, dotsOpacity: 0, starsOpacity: 0 })
  assert.deepEqual(at(1, 1, 1), { shape: 2, dotsOpacity: 1, starsOpacity: 1 })
})

test('with reduced motion the shape only changes while the dots are invisible', () => {
  let previous = at(0, 0, 0, true)

  for (let step = 1; step <= 100; step++) {
    const state = at(step / 100, 0, 0, true)
    assert.ok(Number.isInteger(state.shape))
    if (state.shape !== previous.shape) assert.ok(state.dotsOpacity < 0.05)
    previous = state
  }

  assert.deepEqual(previous, { shape: 1, dotsOpacity: 1, starsOpacity: 1 })
})

test('the sea has every dot in front of the camera and fills a 21:9 screen', () => {
  const [columns, rings, cameraZ] = [97, 97, 14]
  const { positions } = createSea(columns, rings, cameraZ)
  assert.equal(positions.length, columns * rings * 3)

  for (let i = 0; i < positions.length; i += 3) {
    assert.ok(Number.isFinite(positions[i]!))
    assert.ok(cameraZ - positions[i + 2]! > 8)
  }

  const visibleWidth = 2 * Math.tan((65 / 2) * (Math.PI / 180)) * (21 / 9)
  assert.ok(SEA_SPREAD > visibleWidth)
})

test('the sky has as many dots as asked for, all in front of the camera', () => {
  const { positions } = createSky(500)
  assert.equal(positions.length, 1500)
  for (let i = 2; i < positions.length; i += 3) assert.ok(positions[i]! < 14 - 5)
})
