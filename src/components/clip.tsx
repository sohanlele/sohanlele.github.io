'use client'

import { useEffect, useRef } from 'react'

/** A silent loop that plays only while visible, and never for people who turn motion off. */
export function Clip({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.play().catch(() => {})
      else el.pause()
    })
    seen.observe(el)
    return () => seen.disconnect()
  }, [])

  return <video ref={ref} src={src} muted loop playsInline preload="metadata" aria-hidden="true" />
}
