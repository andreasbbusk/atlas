import assert from 'node:assert/strict'
import { test } from 'node:test'
import { textureCache } from '../../src/render/textures.ts'

const settle = () => new Promise((resolve) => setTimeout(resolve))

test('the texture cache loads wanted maps once and frees the rest', async () => {
  const loads = []
  const destroyed = []
  const cache = textureCache(async (file) => {
    loads.push(file)
    return { file, destroy: () => destroyed.push(file) }
  }, assert.fail)
  cache.keep(['earth', 'sun'])
  cache.keep(['earth', 'sun'])
  await settle()
  assert.deepEqual(loads, ['earth', 'sun'])
  assert.equal(cache.get('earth').file, 'earth')
  cache.keep(['sun', 'mars'])
  await settle()
  assert.deepEqual(destroyed, ['earth'])
  assert.equal(cache.get('earth'), undefined)
  assert.equal(cache.get('mars').file, 'mars')
})

test('a map no longer wanted when it arrives is freed, and its error ignored', async () => {
  const destroyed = []
  const errors = []
  let finish
  const cache = textureCache(
    (file) =>
      file === 'broken'
        ? Promise.reject(new Error('decode'))
        : new Promise((resolve) => {
            finish = () => resolve({ destroy: () => destroyed.push(file) })
          }),
    (error) => errors.push(error),
  )
  cache.keep(['venus', 'broken'])
  cache.keep([])
  finish()
  await settle()
  assert.deepEqual(destroyed, ['venus'])
  assert.deepEqual(errors, [])
  cache.keep(['broken'])
  await settle()
  assert.equal(errors.length, 1)
})
