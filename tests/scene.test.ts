import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FIRST_MODEL, sceneStateAt, scrollProgress, SEA, SECOND_SEA, SKY, TUNNEL } from '../app/three/progress.ts'
import { createModelShape, createSea, createSky, createTunnel, SEA_SPREAD, TUNNEL_LENGTH } from '../app/three/shapes.ts'

const start = { ...scrollProgress }
const atCart = { ...start, about: 1, onedev: 1, cart: 1 }
const end = Object.fromEntries(Object.keys(start).map(change => [change, 1])) as typeof start

const at = (progress: Partial<typeof start>, reducedMotion = false) => sceneStateAt({ ...start, ...progress }, reducedMotion)

test('the scene goes from globe to sea, through the models, and by the sea and the tunnel to the sky', () => {
  assert.deepEqual(at({}), { shape: 0, dotsOpacity: 1, settled: 1 })
  assert.deepEqual(at({ about: 0.5 }), { shape: 0.5, dotsOpacity: 1, settled: 0 })
  assert.equal(at({ about: 1 }).shape, SEA)
  assert.equal(at({ about: 1, onedev: 1 }).shape, FIRST_MODEL)
  assert.equal(at({ ...end, experience: 0, contacts: 0 }).shape, SECOND_SEA)
  assert.equal(at({ ...end, contacts: 0 }).shape, TUNNEL)
  assert.deepEqual(at(end), { shape: SKY, dotsOpacity: 1, settled: 1 })
})

test('a model is only settled while its dots are in place', () => {
  assert.equal(at(atCart).settled, 1)
  assert.equal(at({ ...atCart, cart: 0.7 }).settled, 0)
  assert.equal(at({ ...atCart, atv: 0.25 }).settled, 0)

  const leaving = at({ ...atCart, atv: 0.1 }).settled
  assert.ok(leaving > 0 && leaving < 1)
  assert.equal(at({ ...atCart, atv: 0.1 }, true).settled, 1)
})

test('with reduced motion the shape only changes while the dots are invisible', () => {
  let previous = at({}, true)

  for (let step = 1; step <= 100; step++) {
    const state = at({ about: step / 100 }, true)
    assert.ok(Number.isInteger(state.shape))
    if (state.shape !== previous.shape) assert.ok(state.dotsOpacity < 0.05)
    previous = state
  }

  assert.deepEqual(previous, { shape: 1, dotsOpacity: 1, settled: 1 })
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

test('the tunnel has rings all the way around and lines along it, evenly over its length', () => {
  const [columns, rings] = [97, 97]
  const { positions } = createTunnel(columns, rings)
  assert.equal(positions.length, columns * rings * 3)

  const dots = Array.from({ length: columns * rings }, (_, dot) => ({ around: positions[dot * 3]!, distance: positions[dot * 3 + 2]! }))
  assert.ok(dots.every(({ around, distance }) => Number.isFinite(around) && distance >= -1e-3 && distance < TUNNEL_LENGTH))

  const quarters = [0, 0, 0, 0]
  dots.forEach(({ distance }) => quarters[Math.min(3, Math.max(0, Math.floor(distance / TUNNEL_LENGTH * 4)))]!++)
  quarters.forEach(count => assert.ok(Math.abs(count - dots.length / 4) < dots.length * 0.03))

  const ring = dots.slice(0, columns).map(({ around }) => (around + 1) % 1).sort((a, b) => a - b)
  ring.slice(1).forEach((around, index) => assert.ok(around - ring[index]! < 0.02))
})

test('the sky has as many dots as asked for, all in front of the camera', () => {
  const { positions } = createSky(500)
  assert.equal(positions.length, 1500)
  for (let i = 2; i < positions.length; i += 3) assert.ok(positions[i]! < 14 - 5)
})

// A large square at the bottom and one a quarter of its size at the top
const square = (size: number, y: number) => [0, y, 0, size, y, 0, size, y, size, 0, y, 0, size, y, size, 0, y, size]
const squares = [...square(2, 0), ...square(1, 5)]

test('dots cover a model evenly, from the top down and from left to right', () => {
  const [columns, rings] = [20, 25]
  const { positions } = createModelShape(squares, [], columns, rings)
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

test('half of the dots follow the edges of a model, evenly spaced', () => {
  // An edge of length 1 and one of length 3, away from the squares
  const edges = [0, 9, 0, 1, 9, 0, 0, 8, 0, 0, 8, 3]
  const { positions } = createModelShape(squares, edges, 20, 20)

  const dots = Array.from({ length: 400 }, (_, dot) => Array.from(positions).slice(dot * 3, dot * 3 + 3))
  const short = dots.filter(([, y]) => y === 9)
  const long = dots.filter(([, y]) => y === 8)
  assert.equal(short.length, 50)
  assert.equal(long.length, 150)
  short.forEach(([x], index) => assert.ok(Math.abs(x! - (index + 0.5) / 50) < 1e-6))
  assert.ok(long.every(([x, , z]) => x === 0 && z! > 0 && z! < 3))
})
