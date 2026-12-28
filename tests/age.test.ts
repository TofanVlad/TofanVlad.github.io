import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ageOn } from '../app/utils/age.ts'

test('age only goes up on 23 July', () => {
  assert.equal(ageOn(new Date(2026, 0, 1)), 22)
  assert.equal(ageOn(new Date(2026, 6, 22, 23, 59)), 22)
  assert.equal(ageOn(new Date(2026, 6, 23)), 23)
  assert.equal(ageOn(new Date(2026, 11, 31)), 23)
})
