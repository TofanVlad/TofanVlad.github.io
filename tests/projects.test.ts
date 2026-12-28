import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('../', import.meta.url)
const folder = new URL('content/projects/', root)

// The CMS commits these files directly, so nothing else checks them before a build
for (const file of readdirSync(folder)) {
  test(`${file} is a complete project`, () => {
    const project = JSON.parse(readFileSync(new URL(file, folder), 'utf8'))

    for (const field of ['title', 'description', 'role']) {
      assert.ok(project[field]?.en, `${field}.en`)
      assert.ok(project[field]?.ro, `${field}.ro`)
    }
    assert.ok(Number.isInteger(project.year), 'year')
    assert.ok(Number.isInteger(project.order), 'order')
    assert.ok(project.technologies.length > 0, 'technologies')
    assert.ok(['live', 'source', 'in-progress'].includes(project.type), 'type')
    assert.ok(['large', 'small'].includes(project.size), 'size')
    assert.ok(project.type === 'in-progress' || project.link?.startsWith('https://'), 'link')
    for (const image of project.images) {
      assert.ok(existsSync(new URL(`public${image}`, root)), `${image} exists`)
    }
  })
}
