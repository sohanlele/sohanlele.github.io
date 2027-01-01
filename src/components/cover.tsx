import { basePath } from '@/lib/utils'
import { Clip } from './clip'
import './cover.css'

/**
 * One cover per project: the real thing, staged on a single color. Used on the homepage, the
 * projects page and at the top of each project page. Positions are percentages of a 3:2 stage,
 * which stays centered when the cover is wider than that.
 */
type Layer = {
  /** An image or video path, or the words of a `note` or `tag`. */
  src: string
  x: number
  y: number
  w: number
  /** `object` is a cutout with a soft shadow, `frame` a photo or video in a dark bezel, `sheet` paper, `flat` neither, `note` a short label, `tag` a dark one. */
  as: 'object' | 'frame' | 'sheet' | 'flat' | 'note' | 'tag'
  turn?: number
  color?: string
  /** Text size, as a percentage of the stage width. */
  size?: number
}

const ground = {
  green: '#334a3b',
  brick: '#8a4b35',
  ochre: '#c49c58',
  slate: '#3f5363',
  sage: '#a9b59b',
  ink: '#34312d',
  mist: '#a3b2ba',
}

const c = (name: string) => `/images/covers/${name}.webp`

const covers: Record<string, { ground: string; alt: string; layers: Layer[] }> = {
  'irix-coach': {
    ground: ground.green,
    alt: 'Three IRIX screens: the morning verdict, three decisions, and the day view',
    layers: [
      { src: c('irix-1'), x: 2.5, y: 20, w: 27, as: 'frame' },
      { src: c('irix-2'), x: 36.5, y: 6, w: 27, as: 'frame' },
      { src: c('irix-3'), x: 70.5, y: 20, w: 27, as: 'frame' },
    ],
  },
  'ai-setup': {
    ground: ground.ink,
    alt: 'A page from this website’s brain, written by Claude and read by Codex',
    layers: [
      { src: '/images/covers/brain-page.svg', x: 23, y: 11, w: 54, as: 'sheet' },
      { src: 'This website', x: 28, y: 16.5, w: 44, as: 'note', color: '#34312d', size: 3.7 },
      { src: 'Now: rebuilding the project pages', x: 28, y: 32, w: 46, as: 'note', color: '#34312d', size: 2.7 },
      { src: 'Next: publish when Sohan says so', x: 28, y: 42, w: 46, as: 'note', color: '#34312d', size: 2.7 },
      { src: 'Lesson: look for the original photos before making new images', x: 28, y: 58.5, w: 43, as: 'note', color: '#34312d', size: 2.7 },
      { src: 'Claude writes', x: 1.5, y: 23, w: 23, as: 'tag', size: 3 },
      { src: 'Codex reads', x: 73.5, y: 72, w: 22, as: 'tag', size: 3 },
    ],
  },
  'autonomous-car': {
    ground: ground.slate,
    alt: 'Video of the RC car following its lane on the outdoor course',
    layers: [
      { src: '/files/lane-following-cover.mp4', x: 11, y: 11, w: 78, as: 'frame' },
    ],
  },
  'robot-sim-test-harness': {
    ground: ground.brick,
    alt: 'The Franka Panda robot arm from the lab',
    layers: [
      { src: c('robot-arm'), x: 32.2, y: 7.5, w: 35.5, as: 'object' },
    ],
  },
  'mri-headphones': {
    ground: ground.ochre,
    alt: 'CAD of the sound transducer for the MRI headphones, with its connector disc lifted off',
    layers: [
      { src: c('mri-dome'), x: 31, y: 37, w: 38, as: 'object' },
      { src: c('mri-disc'), x: 36, y: 7, w: 28, as: 'object' },
    ],
  },
  prepcaddy: {
    ground: ground.sage,
    alt: 'PrepCaddy, a wooden cutting board with three black containers sliding out from below',
    layers: [{ src: c('prepcaddy'), x: 12, y: 16, w: 77, as: 'object' }],
  },
  'autonomous-turret': {
    ground: ground.green,
    alt: 'CAD of the launcher enclosure and the pan-tilt mount that holds it',
    layers: [
      { src: c('launcher-enclosure'), x: 11, y: 10, w: 38, as: 'object' },
      { src: c('launcher-mount'), x: 55, y: 21, w: 34, as: 'object' },
    ],
  },
  'apollo-x-etower': {
    ground: ground.mist,
    alt: 'The solar lighting tower in the warehouse, floodlights up and four solar panels unfolded',
    layers: [
      { src: c('etower'), x: 14.5, y: 10, w: 71, as: 'frame' },
    ],
  },
  irix: {
    ground: ground.ochre,
    alt: 'View through the IRIX glasses prototype as two hands load a weight plate onto a bar',
    layers: [
      { src: c('gym-glasses'), x: 8, y: 16, w: 84, as: 'frame' },
    ],
  },
  'steerable-needle': {
    ground: ground.ink,
    alt: 'Camera view of the needle inside clear gel, with the tracked needle and its tip marked in yellow',
    layers: [
      { src: c('needle-gel'), x: 9, y: 11, w: 82, as: 'frame' },
    ],
  },
  'bci-finger-decoding': {
    ground: ground.slate,
    alt: 'Original results figure: predicted against actual movement for five fingers',
    layers: [
      { src: c('finger-figure'), x: 7.5, y: 7.8, w: 85, as: 'sheet' },
    ],
  },
  'ambient-ai-clinical-documentation': {
    ground: ground.mist,
    alt: 'Illustration: in a sample note drafted by AI, a wrong line about allergies is caught by the clinician',
    layers: [
      { src: '/images/covers/scribe-note.svg', x: 13, y: 12, w: 60, as: 'sheet' },
      { src: 'Sample note, drafted by AI', x: 18, y: 18.5, w: 52, as: 'note', color: '#34312d', size: 3.7 },
      { src: 'Cough for three days.', x: 18, y: 36.4, w: 52, as: 'note', color: '#34312d', size: 3.7 },
      { src: 'No fever at home.', x: 18, y: 47.8, w: 52, as: 'note', color: '#34312d', size: 3.7 },
      { src: 'No known allergies.', x: 18, y: 59.2, w: 52, as: 'note', color: '#34312d', size: 3.7 },
      { src: 'Follow up in one week.', x: 18, y: 70.6, w: 52, as: 'note', color: '#34312d', size: 3.7 },
      { src: 'Allergic to penicillin', x: 54, y: 57.6, w: 35, as: 'tag', size: 3.5 },
    ],
  },
}

export function Cover({ slug, wide = false, eager = false }: { slug: string; wide?: boolean; eager?: boolean }) {
  const cover = covers[slug]
  if (!cover) return null
  return (
    <span className="cover" data-wide={wide} style={{ background: cover.ground }} role="img" aria-label={cover.alt}>
      <span className="cover-stage">
        {cover.layers.map((l) => {
          const style = { left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%`, rotate: l.turn ? `${l.turn}deg` : undefined, color: l.color, fontSize: l.size ? `${l.size}cqw` : undefined }
          return (
            <span key={`${l.src} ${l.x}`} className={`cover-${l.as}`} style={style}>
              {l.as === 'note' || l.as === 'tag' ? (
                l.src
              ) : l.src.endsWith('.mp4') ? (
                <Clip src={basePath + l.src} />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={basePath + l.src} alt="" loading={eager ? 'eager' : 'lazy'} />
              )}
            </span>
          )
        })}
      </span>
    </span>
  )
}
