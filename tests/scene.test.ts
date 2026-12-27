import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FIRST_MODEL, sceneStateAt, scrollProgress, SEA, SECOND_SEA } from '../app/three/progress.ts'
import { createModelShape, createSea, createSky, SEA_SPREAD } from '../app/three/shapes.ts'

const start = { ...scrollProgress }
const atCart = { ...start, about: 1, onedev: 1, onedevFill: 1, onedevClear: 1, cart: 1 }
const end = Object.fromEntries(Object.keys(start).map(change => [change, 1])) as typeof start

const at = (progress: Partial<typeof start>, reducedMotion = false) => sceneStateAt({ ...start, ...progress }, reducedMotion)

test('the scene goes from globe to sea, through the models, and by the sea to the sky', () => {
  assert.deepEqual(at({}), { shape: 0, dotsOpacity: 1, fill: 0 })
  assert.deepEqual(at({ about: 0.5 }), { shape: 0.5, dotsOpacity: 1, fill: 0 })
  assert.equal(at({ about: 1 }).shape, SEA)
  assert.equal(at({ about: 1, onedev: 1 }).shape, FIRST_MODEL)
  assert.equal(at({ ...end, contacts: 0 }).shape, SECOND_SEA)
  assert.deepEqual(at(end), { shape: SECOND_SEA + 1, dotsOpacity: 1, fill: 0 })
})

test('a model fills once its dots are in place, and is empty again before they leave', () => {
  assert.equal(at(atCart).fill, 0)
  assert.equal(at({ ...atCart, cartFill: 0.4 }).fill, 0.4)
  assert.equal(at({ ...atCart, cartFill: 1 }).fill, 1)
  assert.equal(at({ ...atCart, cartFill: 1, cartClear: 1 }).fill, 0)
  // Jumping over a model moves everything at once
  assert.equal(at({ ...atCart, cart: 0.7, cartFill: 0.7 }).fill, 0)
  assert.equal(at({ ...atCart, cartFill: 1, atv: 0.4 }).fill, 0)
})

test('with reduced motion the shape only changes while the dots are invisible', () => {
  let previous = at({}, true)

  for (let step = 1; step <= 100; step++) {
    const state = at({ about: step / 100 }, true)
    assert.ok(Number.isInteger(state.shape))
    if (state.shape !== previous.shape) assert.ok(state.dotsOpacity < 0.05)
    previous = state
  }

  assert.deepEqual(previous, { shape: 1, dotsOpacity: 1, fill: 0 })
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

test('dots cover a model evenly, from the top down and from left to right', () => {
  // A large square at the bottom and one a quarter of its size at the top
  const square = (size: number, y: number) => [0, y, 0, size, y, 0, size, y, size, 0, y, 0, size, y, size, 0, y, size]
  const [columns, rings] = [20, 25]
  const { positions } = createModelShape([...square(2, 0), ...square(1, 5)], columns, rings)
  assert.equal(positions.length, columns * rings * 3)

  const heights = Array.from({ length: columns * rings }, (_, dot) => positions[dot * 3 + 1]!)
  assert.equal(heights.filter(height => height === 5).length, columns * rings / 5)
  assert.deepEqual(heights, heights.toSorted((a, b) => b - a))

  for (let dot = 0; dot < columns * rings; dot++) {
    const [x, z, size] = [positions[dot * 3]!, positions[dot * 3 + 2]!, heights[dot] === 5 ? 1 : 2]
    assert.ok(x >= 0 && x <= size && z >= 0 && z <= size)
    if (dot % columns) assert.ok(x >= positions[dot * 3 - 3]!)
  }
})
