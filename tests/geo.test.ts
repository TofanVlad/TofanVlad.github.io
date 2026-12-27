import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { SphereGeometry } from 'three'
import { latLonToPosition, siderealAngle, skyDirection } from '../app/three/geo.ts'

test('coordinates match the globe\'s texture mapping', () => {
  const { position, uv } = new SphereGeometry(4, 24, 12).attributes

  for (let i = 0; i < position!.count; i++) {
    const longitude = uv!.getX(i) * 360 - 180
    const latitude = uv!.getY(i) * 180 - 90
    // The pole vertices have shifted UVs, and longitude means nothing there
    if (Math.abs(latitude) > 89) continue

    const expected = [position!.getX(i), position!.getY(i), position!.getZ(i)]
    latLonToPosition(latitude, longitude, 4).forEach((value, axis) => {
      assert.ok(Math.abs(value - expected[axis]!) < 1e-5, `vertex ${i}, axis ${axis}`)
    })
  }
})

test('the sky is seen from the inside, with north up and east on the left', () => {
  const near = (actual: number[], expected: number[]) => actual.forEach((value, axis) => (
    assert.ok(Math.abs(value - expected[axis]!) < 1e-9, `${actual} instead of ${expected}`)
  ))
  near(skyDirection(0, 0), [0, 0, -1])
  near(skyDirection(90, 0), [-1, 0, 0])
  near(skyDirection(123, 90), [0, 1, 0])

  // In Orion, Betelgeuse is the shoulder on the left and Rigel the foot below
  const [betelgeuse, bellatrix, rigel] = [skyDirection(88.8, 7.4), skyDirection(81.3, 6.3), skyDirection(78.6, -8.2)]
  const turned = ([x, , z]: number[]) => Math.atan2(-x!, -z!)
  assert.ok(turned(betelgeuse) > turned(bellatrix))
  assert.ok(rigel[1] < bellatrix[1])
})

test('the sky starts with the stars that are in the south at that moment', () => {
  // Greenwich sidereal time from the Astronomical Almanac's example: 1987 April 10, 0h UT is 13h 10m 46.4s
  const greenwich = (13 + 10 / 60 + 46.4 / 3600) * 15
  const date = new Date('1987-04-10T00:00:00Z')
  assert.ok(Math.abs(siderealAngle(date, 0) - greenwich) < 0.01)
  assert.ok(Math.abs(siderealAngle(date, 28.9) - greenwich - 28.9) < 0.01)
  assert.ok(siderealAngle(date, -210) >= 0)
})

test('the star chart has the brightest stars first and a star at the ends of the constellation lines', async () => {
  const file = await readFile(new URL('../app/three/starChart.json', import.meta.url), 'utf8')
  const { stars, lines } = JSON.parse(file) as Record<'stars' | 'lines', number[]>
  assert.deepEqual(stars.slice(0, 3), [1013, -167, -14], 'Sirius')
  assert.equal(stars.length % 3, 0)
  assert.equal(lines.length % 4, 0)

  const directions = Array.from({ length: stars.length / 3 }, (_, star) => skyDirection(stars[star * 3]! / 10, stars[star * 3 + 1]! / 10))
  const ends = Array.from({ length: lines.length / 2 }, (_, end) => skyDirection(lines[end * 2]! / 10, lines[end * 2 + 1]! / 10))
  const onStar = ends.filter(end => directions.some(star => Math.hypot(...star.map((value, axis) => value - end[axis]!)) < 0.01))
  assert.ok(onStar.length > ends.length * 0.95, `${onStar.length} of ${ends.length}`)
})
