import { readFileSync } from 'fs'
import { join } from 'path'

/** Width divided by height of a PNG, JPEG or SVG in /public, read while the site is built. */
export function imageRatio(src: string): number {
  const file = readFileSync(join(process.cwd(), 'public', src))
  if (src.endsWith('.svg')) {
    const box = file.toString('utf8').match(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/)
    return box ? Number(box[1]) / Number(box[2]) : 1.5
  }
  if (file.readUInt32BE(0) === 0x89504e47) return file.readUInt32BE(16) / file.readUInt32BE(20)
  for (let i = 2; i < file.length; ) {
    const marker = file[i + 1]
    // the frame headers C0 to CF hold the size, except C4, C8 and CC
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return file.readUInt16BE(i + 7) / file.readUInt16BE(i + 5)
    }
    i += 2 + file.readUInt16BE(i + 2)
  }
  throw new Error(`Could not read the size of ${src}`)
}
