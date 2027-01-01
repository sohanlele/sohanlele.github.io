import Link from 'next/link'
import { Cover } from '@/components/cover'
import { Hero } from '@/components/home/hero'
import '@/components/home/home.css'
import { now } from '@/components/home/now'
import { cards } from '@/content/cards'

export default function HomePage() {
  return (
    <div className="shop">
      <Hero />
      <section className="shop-work" id="projects" aria-labelledby="projects-title">
        <h2 id="projects-title" className="shop-title">
          Projects
        </h2>
        <div className="card-grid">
          {cards.map((card) => {
            // current work gets the full width
            const wide = now.some((n) => n.id === card.slug)
            return (
              <Link key={card.slug} href={`/work/${card.slug}`} className="card" data-wide={wide}>
                <Cover slug={card.slug} wide={wide} />
                <span className="card-name">{card.name}</span>
                <span className="card-line">{card.result}</span>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
