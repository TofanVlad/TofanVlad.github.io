import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SphereGeometry } from 'three'
import { latLonToPosition } from '../app/three/geo.ts'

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
