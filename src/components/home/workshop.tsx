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
/** Nitro: how long a press lasts, in milliseconds, and how many times faster the car goes. */
const NITRO = 5000
const NITRO_SPEED = 11
const MAX_ZOOM = 5
const hasPage = (slug: string) => cards.some((w) => w.slug === slug)

/** `focus` lights up an object from outside, when its line in the intro is pointed at. */
export function Workshop({ focus }: { focus: string | null }) {
  const router = useRouter()
  const holder = useRef<HTMLDivElement>(null)
  const focused = useRef<string | null>(null)
  const running = useRef(true)
  const nitroUntil = useRef(0)
  const [paused, setPaused] = useState(false)
  const [nitro, setNitro] = useState(0)
  const zoomBy = useRef((_factor: number) => {})
  const [zoom, setZoom] = useState(1)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    running.current = !paused
  }, [paused])

  useEffect(() => {
    if (!nitro) return
    const end = setTimeout(() => setNitro(0), NITRO)
    return () => clearTimeout(end)
  }, [nitro])

  useEffect(() => {
    focused.current = focus
  }, [focus])

  useEffect(() => {
    let cancelled = false
    let stop = () => {}

    // three.js is loaded only here, after the text is already on screen
    Promise.all([import('three'), import('./scene')]).then(([THREE, { buildWorkshop, BOARD }]) => {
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

      const canvas = renderer.domElement
      const shop = buildWorkshop()
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      const home = Math.PI / 4
      let turn = 0
      let turnTo = 0
      let time = 4.5
      let drive = time
      let boost = 0
      let last = 0
      let frame = 0
      let onScreen = true
      let picked: string | null = null
      const pins = new Map(Array.from(el.querySelectorAll<HTMLElement>('[data-pin]')).map((p) => [p.dataset.pin!, p]))
      // A line in now.ts without an object in the room gets no pin
      pins.forEach((pin, id) => {
        if (!shop.things.has(id)) pin.style.display = 'none'
      })
      const pinAt = new Map<string, { x: number; y: number }[]>()
      const bounds = new THREE.Box3()
      let drag: { x: number; y: number; from: number; moved: boolean } | null = null
      // The whole room in camera units, and the part of it on screen. `aim` is where `view` is heading.
      const room = { x: 0, w: 1, h: 1 }
      const view = { x: 0, y: 0, zoom: 1 }
      const aim = { x: 0, y: 0, zoom: 1 }
      let reading = false
      const fingers = new Map<number, { x: number; y: number }>()
      const ray = new THREE.Raycaster()
      const point = new THREE.Vector3()

      const size = () => {
        const { width, height } = el.getBoundingClientRect()
        renderer.setSize(width, height, false)
        // The room is 11 units tall from here and never wider than ROOM, however it is turned.
        // It sits against the right edge, in line with the top bar and the projects below.
        const half = Math.max(6.05, ROOM / 2 / (width / height))
        room.h = half
        room.w = half * (width / height)
        room.x = ROOM / 2 - room.w
        look(aim.x, aim.y, aim.zoom)
        Object.assign(view, aim)
      }

      /** Aim at a point, without showing anything past the edges of the whole view. */
      const look = (x: number, y: number, zoom: number) => {
        aim.zoom = Math.max(1, Math.min(MAX_ZOOM, zoom))
        const spare = 1 - 1 / aim.zoom
        aim.x = Math.max(room.x - room.w * spare, Math.min(room.x + room.w * spare, x))
        aim.y = Math.max(-room.h * spare, Math.min(room.h * spare, y))
        canvas.style.touchAction = aim.zoom > 1 ? 'none' : ''
        setZoom(aim.zoom)
      }
      /** Zoom while the spot under (x, y), in page pixels, stays where it is. */
      const zoomAt = (to: number, x: number, y: number) => {
        const r = el.getBoundingClientRect()
        const nx = ((x - r.left) / r.width) * 2 - 1
        const ny = 1 - ((y - r.top) / r.height) * 2
        const next = Math.max(1, Math.min(MAX_ZOOM, to))
        const gain = 1 / aim.zoom - 1 / next
        reading = false
        look(aim.x + nx * room.w * gain, aim.y + ny * room.h * gain, next)
      }
      const slide = (dx: number, dy: number) => {
        const r = el.getBoundingClientRect()
        look(aim.x - (dx / r.width) * 2 * (room.w / aim.zoom), aim.y + (dy / r.height) * 2 * (room.h / aim.zoom), aim.zoom)
      }
      zoomBy.current = (factor) => {
        const r = el.getBoundingClientRect()
        if (reading && factor < 1) turnTo = 0
        const to = aim.zoom * factor
        zoomAt((reading && factor < 1) || to < 1.08 ? 1 : to, r.left + r.width / 2, r.top + r.height / 2)
      }

      const draw = (stamp: number) => {
        const step = last ? Math.min(0.05, (stamp - last) / 1000) : 0
        last = stamp
        if (running.current && !still) time += step
        // Nitro is asked for, so it also runs when the visitor prefers less motion
        const burning = running.current && stamp < nitroUntil.current
        boost += ((burning ? 1 : 0) - boost) * Math.min(1, step * (burning ? 5 : 2.5))
        if (boost < 0.002) boost = 0
        if (running.current) drive += step * ((still ? 0 : 1) + boost * (NITRO_SPEED - 1))
        turn += (turnTo - turn) * (still ? 1 : 0.1)
        const angle = home + turn
        camera.position.set(Math.cos(angle) * 20, 15.5, Math.sin(angle) * 20)
        camera.lookAt(0, 1.6, 0)
        shop.update(time, drive, boost)
        camera.updateMatrixWorld()
        if (reading) {
          shop.board.getWorldPosition(point).applyMatrix4(camera.matrixWorldInverse)
          aim.x = point.x
          aim.y = point.y
        }
        const ease = still || fingers.size > 0 ? 1 : 0.16
        view.zoom += (aim.zoom - view.zoom) * ease
        view.x += (aim.x - view.x) * ease
        view.y += (aim.y - view.y) * ease
        camera.left = view.x - room.w / view.zoom
        camera.right = view.x + room.w / view.zoom
        camera.top = view.y + room.h / view.zoom
        camera.bottom = view.y - room.h / view.zoom
        camera.updateProjectionMatrix()
        const lit = picked ?? focused.current
        const { width, height } = el.getBoundingClientRect()
        shop.things.forEach((g, slug) => {
          const s = g.scale.x + ((slug === lit ? 1.1 : 1) - g.scale.x) * (still ? 1 : 0.18)
          g.scale.setScalar(s)
          const pin = pins.get(slug)
          if (!pin) return
          bounds.setFromObject(g).getCenter(point).project(camera)
          const middle = { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height }
          bounds.getCenter(point).setY(bounds.max.y + 0.16).project(camera)
          pin.style.visibility = Math.abs(point.x) > 1 || Math.abs(point.y) > 1 ? 'hidden' : ''
          const half = pin.offsetWidth / 2 + 6
          const x = ((point.x + 1) / 2) * width
          // The dot stays on the object. Only a long name moves over, to fit the screen.
          const shift = Math.max(half, Math.min(width - half, x)) - x
          const y = ((1 - point.y) / 2) * height
          pinAt.set(slug, [{ x, y }, middle])
          ;(pin.firstElementChild as HTMLElement).style.transform = `translateX(${shift}px)`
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
        // Fingers are bigger than the objects: take the closest dot or middle of an object instead
        let best: string | null = null
        let closest = NEAR
        pinAt.forEach((p, id) => {
          const d = Math.min(...p.map((q) => Math.hypot(q.x - (e.clientX - r.left), q.y - (e.clientY - r.top))))
          if (d < closest) [best, closest] = [id, d]
        })
        return best
      }
      const pick = (slug: string | null) => {
        if (slug === picked) return
        picked = slug
        el.style.cursor = slug && (hasPage(slug) || slug === BOARD) ? 'pointer' : 'grab'
      }
      const spread = () => {
        const [a, b] = Array.from(fingers.values())
        return { gap: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      }
      const down = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        // A second finger makes it a pinch, which never counts as a tap
        drag = { x: e.clientX, y: e.clientY, from: turnTo, moved: fingers.size > 1 }
      }
      const move = (e: PointerEvent) => {
        if (fingers.size > 1 && fingers.has(e.pointerId)) {
          const before = spread()
          fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
          const now = spread()
          zoomAt(aim.zoom * (now.gap / Math.max(1, before.gap)), before.x, before.y)
          slide(now.x - before.x, now.y - before.y)
        } else if (drag) {
          const dx = e.clientX - drag.x
          // A finger wobbles more than a mouse
          const dy = e.clientY - drag.y
          const zoomed = aim.zoom > 1
          if (Math.hypot(dx, zoomed ? dy : 0) > (e.pointerType === 'mouse' ? 5 : 12)) drag.moved = true
          if (drag.moved && zoomed) {
            reading = false
            slide(dx, dy)
            drag.x = e.clientX
            drag.y = e.clientY
          } else if (drag.moved) turnTo = Math.max(-0.5, Math.min(0.5, drag.from + dx * 0.004))
        } else if (e.pointerType === 'mouse') pick(find(e))
      }
      const up = (e: PointerEvent) => {
        const tapped = drag && !drag.moved && e.target === canvas
        fingers.delete(e.pointerId)
        // One finger left after a pinch carries on moving the view
        const [rest] = Array.from(fingers.values())
        if (!rest && aim.zoom < 1.08) look(aim.x, aim.y, 1)
        drag = rest ? { ...rest, from: turnTo, moved: true } : null
        if (!tapped) return
        const slug = find(e)
        if (slug === BOARD) {
          // Turn toward the board and fill the view with it; a second tap goes back
          reading = !reading
          turnTo = reading ? -0.5 : 0
          look(aim.x, aim.y, reading ? MAX_ZOOM : 1)
          return
        }
        pick(slug)
        if (slug && hasPage(slug)) router.push(`/work/${slug}`)
      }
      const cancel = (e: PointerEvent) => {
        fingers.delete(e.pointerId)
        drag = null
      }
      // A trackpad pinch arrives as a wheel with ctrl held. A plain scroll still moves the page.
      const wheel = (e: WheelEvent) => {
        if (!e.ctrlKey) return
        e.preventDefault()
        zoomAt(aim.zoom * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY)
      }
      // Lifting a finger also counts as leaving, so only a mouse clears the name
      const leave = (e: PointerEvent) => e.pointerType === 'mouse' && !drag && pick(null)
      canvas.addEventListener('pointerdown', down)
      canvas.addEventListener('pointerleave', leave)
      canvas.addEventListener('pointercancel', cancel)
      canvas.addEventListener('wheel', wheel, { passive: false })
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
    <div ref={holder} data-zoomed={zoom > 1} className="workshop absolute inset-0">
      {labels.map((l) => (
        <div key={l.id} data-pin={l.id} data-current={l.current} className="pin" aria-hidden="true">
          <span className="pin-name">{l.name}</span>
          <span className="pin-dot" />
        </div>
      ))}
      <div className="workshop-zoom">
        <button type="button" aria-label="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => zoomBy.current(1.8)}>
          +
        </button>
        <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => zoomBy.current(1 / 1.8)}>
          −
        </button>
      </div>
      <div className="workshop-bar">
        <span className="for-mouse">{zoom > 1 ? 'Drag to move' : 'Drag to turn'}, click to open</span>
        <span className="for-touch">{zoom > 1 ? 'Drag to move' : 'Drag to turn'}, tap to open</span>
        <button
          type="button"
          data-on={nitro > 0}
          onClick={() => {
            nitroUntil.current = performance.now() + NITRO
            setPaused(false)
            setNitro(nitro + 1)
          }}
          className="workshop-nitro"
        >
          Nitro
        </button>
        <button type="button" onClick={() => setPaused(!paused)} className="workshop-pause">
          {paused ? 'Play' : 'Pause'}
        </button>
      </div>
    </div>
  )
}
