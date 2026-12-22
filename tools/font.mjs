import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

// Satoshi is free to use here, but its licence keeps the file out of public repositories, and
// unchanged. So every copy of the project fetches its own.
const file = new URL('../public/fonts/satoshi.woff2', import.meta.url)
if (!existsSync(file)) {
  const get = async (url) => {
    const answer = await fetch(url)
    if (!answer.ok) throw new Error(`${url} answered ${answer.status}`)
    return answer
  }
  const css = await (await get('https://api.fontshare.com/v2/css?f[]=satoshi@1')).text()
  const url = css.match(/\/\/[^')]+\.woff2/)?.[0]
  if (!url) throw new Error('Fontshare no longer lists Satoshi where it did')
  const font = Buffer.from(await (await get(`https:${url}`)).arrayBuffer())
  if (font.toString('latin1', 0, 4) !== 'wOF2') throw new Error(`${url} is not a font`)
  mkdirSync(new URL('.', file), { recursive: true })
  writeFileSync(file, font)
}
