'use client'

import Link from 'next/link'
import { useState } from 'react'
import { now, updated } from './now'
import { Workshop } from './workshop'

export function Hero() {
  const [focus, setFocus] = useState<string | null>(null)
  const light = (id: string) => ({
    onMouseEnter: () => setFocus(id),
    onMouseLeave: () => setFocus(null),
    onFocus: () => setFocus(id),
    onBlur: () => setFocus(null),
  })

  return (
    <section className="shop-hero">
      <div className="shop-scene">
        <Workshop focus={focus} />
      </div>
      <div className="shop-intro">
        <h1>Hi, I’m Sohan Lele.</h1>
        <p>I’m an engineer who works on product. I build robots, hardware, and the software that runs them. I studied robotics at UPenn and mechanical engineering at UC San Diego.</p>
        <p>
          When I’m not building, I’m lifting or training MMA. If you’re working on something with moving parts,{' '}
          <a href="mailto:sohanlele@gmail.com" className="link">
            email me
          </a>
          .
        </p>
        <div className="bench">
          <h2>On the workbench now, {updated}</h2>
          <ul>
            {now.map((n) => {
              const text = (
                <>
                  <b>{n.name}</b>
                  <span>{n.line}</span>
                </>
              )
              return (
                <li key={n.id}>
                  {n.href ? (
                    <Link href={n.href} {...light(n.id)}>
                      {text}
                    </Link>
                  ) : (
                    <div {...light(n.id)}>{text}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
