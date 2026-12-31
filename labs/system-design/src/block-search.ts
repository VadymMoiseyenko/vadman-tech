import type { Row } from './records'

export function makeTable(rows: Row[], sorted: boolean) {
  const entries = sorted ? [...rows].sort(([a], [b]) => a - b) : rows
  const size = 3
  const blocks = Array.from({length: Math.ceil(entries.length / size)}, (_, i) => ({
    name: String.fromCharCode(65 + i),
    rows: entries.slice(i * size, (i + 1) * size),
  }))
  const index = blocks.map(block => ({key: block.rows[0][0], block}))
  return {sorted, blocks, index}
}

type Table = ReturnType<typeof makeTable>

// Each demo key occurs once, so the first match ends the search.
export function lookup({sorted, blocks, index}: Table, key: number) {
  let entry: Table['index'][number] | undefined
  let upper: number | undefined
  for (const item of index) {
    if (sorted && item.key > key) {
      upper = item.key
      break
    }
    if (sorted || item.key === key) entry = item
  }

  // An exact index hit works in either layout. Only sorting gives us bounds.
  const candidates = entry ? [entry.block] : sorted ? [] : blocks
  const reads: Table['blocks'] = []
  for (const block of candidates) {
    reads.push(block)
    const match = block.rows.find(([k]) => k === key)
    if (match) return {entry, upper, reads, match}
  }
  // On a miss, mark the gap immediately after the smaller neighbor on disk.
  const rows = entry?.block.rows ?? []
  const pos = rows.filter(([k]) => k < key).length
  const gap = pos ? {left: rows[pos - 1][0], right: rows[pos]?.[0]} : undefined
  return {entry, upper, reads, match: undefined, gap}
}
