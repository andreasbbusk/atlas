import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

// One job per file. A file that grows past this has taken on a second one.
const MOST = 300
// The scrolling tour is on its way out.
const TOUR = ['App.vue', 'styles.css', 'core/journey.ts']

test(`no source file is longer than ${MOST} lines`, () => {
  const src = new URL('../../src/', import.meta.url)
  const long = readdirSync(src, { recursive: true })
    .filter((file) => /\.(ts|vue|css|wgsl)$/.test(file) && !TOUR.includes(file))
    .map((file) => [file, readFileSync(new URL(file, src), 'utf8').trimEnd().split('\n').length])
    .filter(([, lines]) => lines > MOST)
  assert.deepEqual(long, [])
})
