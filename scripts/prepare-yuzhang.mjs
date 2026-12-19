// Keep HTTP byte-range seeking for the garden player. Only the assembled movie is public.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const movie = Buffer.concat(Array.from({ length: 8 }, (_, i) =>
  readFileSync(new URL('../media/yuzhang/clip.part0' + i, import.meta.url))
))
if (createHash('sha256').update(movie).digest('hex') !== 'e15f9593387131346b3baacf67fd4051dec9907710499804431533a2466525d5') {
  throw new Error('Invalid Yuzhang movie checksum')
}
const dest = new URL('../public/garden/yuzhang/', import.meta.url)
mkdirSync(dest, { recursive: true })
writeFileSync(new URL('river.mp4', dest), movie)
console.log('[yuzhang] river.mp4 verified', movie.length)
