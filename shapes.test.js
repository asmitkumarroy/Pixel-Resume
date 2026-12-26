import test from 'node:test'
import assert from 'node:assert/strict'
import { COUNT, QR, shapes } from './src/shapes.js'

test('every shape fits the block budget with finite positions', () => {
  for (const [id, s] of Object.entries(shapes)) {
    assert.ok(s.blocks.length > 0 && s.blocks.length <= COUNT, `${id}: ${s.blocks.length}`)
    for (const b of s.blocks) assert.ok([b.x, b.y, b.z, ...b.scale].every(Number.isFinite), id)
  }
})

test('shapes match the numbers the page states', () => {
  const layers = keep => new Set(shapes.bars.blocks.filter(keep).map(b => b.y)).size
  assert.equal(layers(b => b.x < 5) * 20, 800)
  assert.equal(layers(b => b.x > 5) * 20, 120)
  assert.equal(new Set(shapes.towers.blocks.map(b => `${Math.round(b.x / 3)},${Math.round(b.z / 3)}`)).size, 20)
  assert.equal(shapes.field.blocks.length, 650)
  assert.equal(shapes.field.blocks.filter(b => b.scale[1] > 1).length, 20)
  assert.equal(shapes.wall.blocks.length, 650)
})

test('QR matrix is 29 by 29', () => {
  assert.equal(QR.length, 29)
  assert.ok(QR.every(r => r.length === 29))
})
