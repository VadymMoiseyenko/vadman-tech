import assert from 'node:assert/strict'
import test from 'node:test'
import { lookup, makeTable } from '../src/block-search.ts'
import { initial } from '../src/records.ts'

const original = makeTable(initial, false)
const sorted = makeTable(initial, true)
const path = (table, key) => lookup(table, key).reads.map(block => block.name).join('')

test('only the contents of the three blocks change in the example', () => {
  const keys = table => table.blocks.map(block => block.rows.map(([k]) => k))
  assert.deepEqual(keys(original), [[10, 81, 47], [40, 93, 18], [70, 25, 56]])
  assert.deepEqual(keys(sorted), [[10, 18, 25], [40, 47, 56], [70, 81, 93]])
  for (const table of [original, sorted]) {
    assert.deepEqual(table.index.map(({key, block}) => [key, block.name]), [[10, 'A'], [40, 'B'], [70, 'C']])
  }
})

test('47 moves from A to B, while the absence of 48 requires three reads or one', () => {
  assert.equal(path(original, 47), 'A')
  assert.equal(path(sorted, 47), 'B')
  assert.equal(path(original, 48), 'ABC')
  assert.equal(path(sorted, 48), 'B')
  assert.deepEqual(lookup(sorted, 48).gap, {left: 47, right: 56})
  assert.equal(lookup(original, 48).gap, undefined)
})

test('the sparse index routes lookups correctly at and between block boundaries', () => {
  for (const key of [10, 40, 70]) assert.equal(path(original, key), path(sorted, key))
  for (let key = 0; key <= 100; key++) {
    assert.equal(path(sorted, key), key < 10 ? '' : key < 40 ? 'A' : key < 70 ? 'B' : 'C')
    for (const table of [original, sorted]) {
      assert.deepEqual(lookup(table, key).match, initial.find(([k]) => k === key))
    }
  }
})
