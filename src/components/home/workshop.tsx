'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { cards } from '@/content/cards'
import { now } from './now'

/** Everything in the room with a name. The AI scribe study has no object. */
const labels = [
  ...now.map((n) => ({ id: n.id, name: n.name, current: true })),
  ...cards
    .filter((w) => w.slug !== 'ambient-ai-clinical-documentation' && !now.some((n) => n.id === w.slug))
    .map((w) => ({ id: w.slug, name: w.name, current: false })),
]
/** How close a finger has to land, in pixels, to count as touching an object. */
const NEAR = 34
const ROOM = 13.7
const hasPage = (slug: string) => cards.some((w) => w.slug === slug)

/** `focus` lights up an object from outside, when its line in the intro is pointed at. */
export function Workshop({ focus }: { focus: string | null }) {
  const router = useRouter()
  const holder = useRef<HTMLDivElement>(null)
  const focused = useRef<string | null>(null)
  const running = useRef(true)
  const [paused, setPaused] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    running.current = !paused
  }, [paused])

  useEffect(() => {
    focused.current = focus
  }, [focus])

  useEffect(() => {
    let cancelled = false
    let stop = () => {}

    // three.js is loaded only here, after the text is already on screen
    Promise.all([import('three'), import('./scene')]).then(([THREE, { buildWorkshop }]) => {
      const el = holder.current
      if (cancelled || !el) return
      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      } catch {
        setFailed(true)
        return
      }
      renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.5), 2))
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.VSMShadowMap
      renderer.toneMapping = THREE.NeutralToneMapping
      renderer.toneMappingExposure = 0.95
      renderer.domElement.className = 'absolute inset-0 h-full w-full'
      renderer.domElement.setAttribute('aria-hidden', 'true')
      el.prepend(renderer.domElement)

      const shop = buildWorkshop()
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      const home = Math.PI / 4
      let turn = 0
      let turnTo = 0
      let time = 4.5
      let last = 0
      let frame = 0
      let onScreen = true
      let picked: string | null = null
      const pins = new Map(Array.from(el.querySelectorAll<HTMLElement>('[data-pin]')).map((p) => [p.dataset.pin!, p]))
      // A line in now.ts without an object in the room gets no pin
      pins.forEach((pin, id) => {
        if (!shop.things.has(id)) pin.style.display = 'none'
      })
      const pinAt = new Map<string, { x: number; y: number }>()
      const bounds = new THREE.Box3()
      let drag: { x: number; from: number; moved: boolean } | null = null
      const ray = new THREE.Raycaster()
      const point = new THREE.Vector3()

      const size = () => {
        const { width, height } = el.getBoundingClientRect()
        renderer.setSize(width, height, false)
        // The room is 11 units tall from here and never wider than ROOM, however it is turned.
        // It sits against the right edge, in line with the top bar and the projects below.
        const half = Math.max(6.05, ROOM / 2 / (width / height))
        camera.top = half
        camera.bottom = -half
        camera.right = ROOM / 2
        camera.left = ROOM / 2 - 2 * half * (width / height)
        camera.updateProjectionMatrix()
      }

      const draw = (stamp: number) => {
        const step = last ? Math.min(0.05, (stamp - last) / 1000) : 0
        last = stamp
        if (running.current && !still) time += step
        turn += (turnTo - turn) * (still ? 1 : 0.1)
        const angle = home + turn
        camera.position.set(Math.cos(angle) * 20, 15.5, Math.sin(angle) * 20)
        camera.lookAt(0, 1.6, 0)
        shop.update(time)
        camera.updateMatrixWorld()
        const lit = picked ?? focused.current
        const { width, height } = el.getBoundingClientRect()
        shop.things.forEach((g, slug) => {
          const s = g.scale.x + ((slug === lit ? 1.1 : 1) - g.scale.x) * (still ? 1 : 0.18)
          g.scale.setScalar(s)
          const pin = pins.get(slug)
          if (!pin) return
          bounds.setFromObject(g).getCenter(point).setY(bounds.max.y + 0.16).project(camera)
          const half = pin.offsetWidth / 2 + 6
          const x = Math.max(half, Math.min(width - half, ((point.x + 1) / 2) * width))
          const y = ((1 - point.y) / 2) * height
          pinAt.set(slug, { x, y })
          pin.dataset.on = String(slug === lit)
          pin.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
        })
        renderer.render(shop.scene, camera)
        el.dataset.ready = 'true'
      }
      const loop = (stamp: number) => {
        if (onScreen) draw(stamp)
        else last = 0
        frame = requestAnimationFrame(loop)
      }

      const find = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
        const hit = ray.intersectObjects(shop.scene.children, true)[0]
        const slug = hit?.object.userData.slug as string | undefined
        if (slug || e.pointerType === 'mouse') return slug ?? null
        // Fingers are bigger than the objects: take the closest label instead
        let best: string | null = null
        let closest = NEAR
        pinAt.forEach((p, id) => {
          const d = Math.hypot(p.x - (e.clientX - r.left), p.y - (e.clientY - r.top))
          if (d < closest) [best, closest] = [id, d]
        })
        return best
      }
      const pick = (slug: string | null) => {
        if (slug === picked) return
        picked = slug
        el.style.cursor = slug && hasPage(slug) ? 'pointer' : 'grab'
      }
      const canvas = renderer.domElement
      const down = (e: PointerEvent) => (drag = { x: e.clientX, from: turnTo, moved: false })
      const move = (e: PointerEvent) => {
        if (drag) {
          const dx = e.clientX - drag.x
          if (Math.abs(dx) > 5) drag.moved = true
          if (drag.moved) turnTo = Math.max(-0.5, Math.min(0.5, drag.from + dx * 0.004))
        } else if (e.pointerType === 'mouse') pick(find(e))
      }
      const up = (e: PointerEvent) => {
        const tapped = drag && !drag.moved && e.target === canvas
        drag = null
        if (!tapped) return
        const slug = find(e)
        // A first tap on a touch screen names the thing; a second opens it.
        if (slug && hasPage(slug) && (e.pointerType === 'mouse' || slug === picked)) router.push(`/work/${slug}`)
        else pick(slug)
      }
      const cancel = () => (drag = null)
      const leave = () => !drag && pick(null)
      canvas.addEventListener('pointerdown', down)
      canvas.addEventListener('pointerleave', leave)
      canvas.addEventListener('pointercancel', cancel)
      addEventListener('pointermove', move)
      addEventListener('pointerup', up)

      const resize = new ResizeObserver(size)
      resize.observe(el)
      const seen = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting))
      seen.observe(el)
      size()
      frame = requestAnimationFrame(loop)

      stop = () => {
        cancelAnimationFrame(frame)
        resize.disconnect()
        seen.disconnect()
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', up)
        shop.dispose()
        renderer.dispose()
        canvas.remove()
      }
    }, () => setFailed(true))

    return () => {
      cancelled = true
      stop()
    }
  }, [router])

  if (failed) return null
  return (
    <div ref={holder} className="workshop absolute inset-0">
      {labels.map((l) => (
        <div key={l.id} data-pin={l.id} data-current={l.current} className="pin" aria-hidden="true">
          <span className="pin-name">{l.name}</span>
          <span className="pin-dot" />
        </div>
      ))}
      <div className="workshop-bar">
        <span>Drag to turn, click to open</span>
        <button type="button" onClick={() => setPaused(!paused)} className="workshop-pause">
          {paused ? 'Play' : 'Pause'}
        </button>
      </div>
    </div>
  )
}
