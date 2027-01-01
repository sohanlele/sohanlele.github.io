import Link from 'next/link'
import type { Project } from '@/content/projects'
import { Cover } from '@/components/cover'
import { Diagram } from '@/components/diagrams'
import { basePath, splitTitle } from '@/lib/utils'
import './case-study.css'

type SectionKey =
  | 'problem'
  | 'insight'
  | 'solution'
  | 'personal'
  | 'whatIBuilt'
  | 'decisions'
  | 'systemModes'
  | 'results'
  | 'iteration'
  | 'outcome'
  | 'learnings'
  | 'nextSteps'

/** The story, in the order a visitor reads it. Keys in one group share a heading. */
const story: { title: string; keys: SectionKey[] }[] = [
  { title: 'The problem', keys: ['problem', 'insight'] },
  { title: 'The solution', keys: ['solution'] },
  { title: 'Built around me', keys: ['personal'] },
  { title: 'What I built', keys: ['whatIBuilt'] },
  { title: 'Results', keys: ['results', 'outcome'] },
]
/** Depth for the engineer who wants it, one click away. */
const depth: { title: string; keys: SectionKey[] }[] = [
  { title: 'Decisions and why', keys: ['decisions'] },
  { title: 'How it works', keys: ['systemModes'] },
  { title: 'What changed along the way', keys: ['iteration'] },
  { title: 'What I learned, and what is next', keys: ['learnings', 'nextSteps'] },
]

/** Projects whose cover already shows `heroImage`, or whose picture there is stock art. */
const skipPhoto = new Set(['irix-coach', 'irix', 'bci-finger-decoding', 'prepcaddy', 'steerable-needle', 'ambient-ai-clinical-documentation', 'apollo-x-etower'])

const has = (project: Project, key: SectionKey) => {
  const value = project[key]
  return Array.isArray(value) ? value.length > 0 : !!value
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="case-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function Words({ project, name }: { project: Project; name: SectionKey }) {
  const value = project[name]
  if (typeof value === 'string') return value.split('\n\n').map((text) => <p key={text}>{text}</p>)
  if (name === 'systemModes') {
    return (
      <>
        {project.systemModes?.map((mode) => (
          <div key={mode.name} className="case-mode">
            <h3>{mode.name}</h3>
            <Bullets items={mode.items} />
          </div>
        ))}
      </>
    )
  }
  return <Bullets items={value as string[]} />
}

/** Rows narrower than this many times their height sit under the words; wider ones fill the page. */
const BESIDE = 2.1
/** A picture taller than this gets a narrower row, so it fits on a laptop screen. */
const TALLEST = 560

/** CAD, charts and slides drawn on white. They sit on the page's own cream instead. */
const onWhite = /cad|connector-disc|enclosure-v1|transducer-(housing|section)|diagram|dimensions|specifications|validation|ensemble|flowchart|sweep|rep-signal/

/** Pictures in rows of equal height that fill the column, never cropped. */
function Media({ project, keys, ratios }: { project: Project; keys: SectionKey[]; ratios: Record<string, number> }) {
  const images: { src: string; alt?: string }[] = (project.inlineImages ?? []).filter((m) => keys.includes(m.after as SectionKey))
  const photo = project.heroImage
  if (photo && keys.includes('problem') && !skipPhoto.has(project.slug) && !project.inlineImages?.some((m) => m.src === photo)) {
    images.unshift({ src: photo })
  }
  const youtube = (project.inlineVideos ?? []).filter((m) => keys.includes(m.after as SectionKey))
  const clips = (project.inlineLocalVideos ?? []).filter((m) => keys.includes(m.after as SectionKey))

  const diagrams = (project.inlineDiagrams ?? []).filter((m) => keys.includes(m.after as SectionKey))

  // Fill a row until it is about as wide as the column at a comfortable height.
  const rows: (typeof images)[] = []
  let room = 0
  images.forEach((image) => {
    const ratio = ratios[image.src]
    if (rows.length === 0 || room + ratio > 3.4 || ratio > 2.2) {
      rows.push([])
      room = 0
    }
    rows[rows.length - 1].push(image)
    room += ratio > 2.2 ? 9 : ratio
  })

  if (rows.length + youtube.length + clips.length + diagrams.length === 0) return null
  return (
    <div className="case-media">
      {clips.length > 0 && (
        <div className="case-row" data-beside={clips.length === 1}>
          {clips.map((v) => (
            <figure key={v.src} style={clips.length > 1 ? { flex: '1 1 0' } : undefined}>
              <video controls playsInline preload="metadata" src={basePath + v.src} />
              {v.caption && <figcaption>{v.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
      {diagrams.map((d) => (
        <Diagram key={d.id} id={d.id} />
      ))}
      {rows.map((row) => {
        const total = row.reduce((sum, image) => sum + ratios[image.src], 0)
        return (
          <div
            key={row[0].src}
            className="case-row"
            data-beside={total < BESIDE}
            style={total < 1.28 ? { maxWidth: `${Math.round(total * TALLEST) + (row.length - 1) * 20}px` } : undefined}
          >
            {row.map((image) => (
              <figure key={image.src} style={{ flex: `${ratios[image.src]} 1 0` }}>
                <span className="case-picture" data-white={onWhite.test(image.src)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={basePath + image.src}
                    alt={image.alt ?? splitTitle(project.title, project.nameFirst).name}
                    loading="lazy"
                    style={{ aspectRatio: ratios[image.src] }}
                  />
                </span>
                {image.alt && <figcaption aria-hidden="true">{image.alt}</figcaption>}
              </figure>
            ))}
          </div>
        )
      })}
      {youtube.map((v) => (
        <iframe
          key={v.youtubeId}
          src={`https://www.youtube.com/embed/${v.youtubeId}`}
          title={`Video: ${splitTitle(project.title, project.nameFirst).name}`}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ))}
    </div>
  )
}

export function CaseStudy({ project, next, ratios }: { project: Project; next: Project; ratios: Record<string, number> }) {
  const { kicker, name } = splitTitle(project.title, project.nameFirst)
  const link = project.links?.[0]
  const more = depth.filter((group) => group.keys.some((key) => has(project, key)))
  // "Completed (May 2026)." repeats the dates beside it, so only a status that adds something is shown.
  const status = project.status?.replace(/^Completed[^.]*\.\s*/, '')
  const facts = [
    { label: 'Role', lines: [project.role] },
    { label: 'When and where', lines: project.context?.split(' · ') ?? [] },
    { label: 'Skills', lines: [project.tags?.slice(0, 5).join(', ')] },
    { label: 'Now', lines: [status] },
  ].filter((fact) => fact.lines.some(Boolean))

  return (
    <div className="case">
      <header>
        <Link href="/projects" className="case-back">
          All projects
        </Link>
        <h1>{name}</h1>
        {kicker && <p className="case-kicker">{kicker}</p>}
        <p className="case-lede">{project.oneLiner}</p>
        {link && (
          <a
            href={link.href}
            className="case-button"
            {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {link.label}
          </a>
        )}
      </header>

      <Cover slug={project.slug} wide eager />

      <dl className="case-facts">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            {fact.lines.map((line) => (
              <dd key={line}>{line}</dd>
            ))}
          </div>
        ))}
      </dl>

      <article>
        {story.map(({ title, keys }) => {
          const shown = keys.filter((key) => has(project, key))
          if (shown.length === 0) return null
          return (
            <section key={title}>
              <h2>{title}</h2>
              <div className="case-words">
                {shown.map((key) => (
                  <Words key={key} project={project} name={key} />
                ))}
              </div>
              <Media project={project} keys={keys} ratios={ratios} />
            </section>
          )
        })}
      </article>

      {more.length > 0 && (
        <div className="case-depth">
          {more.map(({ title, keys }) => (
            <details key={title}>
              <summary>{title}</summary>
              <div className="case-words">
                {keys
                  .filter((key) => has(project, key))
                  .map((key) => (
                    <Words key={key} project={project} name={key} />
                  ))}
              </div>
              <Media project={project} keys={keys} ratios={ratios} />
            </details>
          ))}
        </div>
      )}

      <Link href={`/work/${next.slug}`} className="case-next">
        <span className="case-next-words">
          <span>Next project</span>
          <strong>{splitTitle(next.title, next.nameFirst).name}</strong>
        </span>
        <Cover slug={next.slug} />
      </Link>
    </div>
  )
}
