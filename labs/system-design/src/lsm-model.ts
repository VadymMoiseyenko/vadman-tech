import type { Row } from './records'

export const writes: Row[] = [[70, 'Coffee'], [10, 'Apple'], [47, 'Orange'], [25, 'Tea'], [40, 'Milk']]
export const newer: Row[] = [[12, 'Fish'], [25, 'Green Tea'], [42, 'Pizza'], [47, 'Potato'], [81, 'Banana']]

// Each request in this batch has a unique key. The WAL retains arrival order.
export function replay(log: Row[]) {
  return [...log].sort(([a], [b]) => a - b)
}

export const older = replay(writes)

export function readLatest(key: number, sources: Row[][]) {
  for (const [source, rows] of sources.entries()) {
    const row = rows.find(([k]) => k === key)
    if (row) return {source, value: row[1] === 'DELETED' ? undefined : row[1]}
  }
}

// Store the cursor positions for each step so the reader can also step backwards.
export function mergeSteps(oldRows: Row[], newRows: Row[]) {
  const steps: {oldPos: number, newPos: number, row: Row, duplicate: boolean}[] = []
  let oldPos = 0, newPos = 0
  while (oldPos < oldRows.length || newPos < newRows.length) {
    const left = oldRows[oldPos], right = newRows[newPos]
    const takeOld = !right || (!!left && left[0] < right[0])
    const duplicate = !!left && !!right && left[0] === right[0]
    steps.push({oldPos, newPos, row: takeOld ? left : right, duplicate})
    if (takeOld || duplicate) oldPos++
    if (!takeOld) newPos++
  }
  return steps
}
