import assert from 'node:assert/strict'
import test from 'node:test'
import { mergeSteps, newer, older, readLatest, replay, writes } from '../src/lsm-model.ts'

test('replaying any prefix of this WAL restores sorted pairs without changing the log', () => {
  for (let count = 0; count <= writes.length; count++) {
    const log = writes.slice(0, count)
    const memory = replay(log)
    assert.deepEqual(log, writes.slice(0, count))
    assert.deepEqual(memory, older.filter(row => log.includes(row)))
  }
  assert.deepEqual(writes.map(([key]) => key), [70, 10, 47, 25, 40])
  assert.deepEqual(older.map(([key]) => key), [10, 25, 40, 47, 70])
})

test('reads stop at the newest value or deletion marker', () => {
  const files = [newer, older]
  assert.deepEqual(readLatest(47, [[], ...files]), {source: 1, value: 'Potato'})
  assert.deepEqual(readLatest(25, [[], ...files]), {source: 1, value: 'Green Tea'})
  assert.deepEqual(readLatest(10, [[], ...files]), {source: 2, value: 'Apple'})
  assert.equal(readLatest(48, [[], ...files]), undefined)
  assert.deepEqual(readLatest(47, [[[47, 'Pear']], ...files]), {source: 0, value: 'Pear'})
  assert.deepEqual(readLatest(47, [[[47, 'DELETED']], ...files]), {source: 0, value: undefined})
})

test('compaction advances both cursors for duplicates and preserves all visible values', () => {
  const steps = mergeSteps(older, newer)
  const result = steps.map(step => step.row)
  assert.deepEqual(steps.filter(s => s.duplicate).map(s => s.row), [[25, 'Green Tea'], [47, 'Potato']])
  assert.deepEqual(result.map(([k]) => k), [10, 12, 25, 40, 42, 47, 70, 81])
  for (const [k] of [...older, ...newer]) {
    assert.equal(readLatest(k, [result]).value, readLatest(k, [newer, older]).value)
  }
  for (const [a, b] of [[older, []], [[], older]]) {
    assert.deepEqual(mergeSteps(a, b).map(s => s.row), older)
  }
})
