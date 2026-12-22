const root = document.documentElement
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

function setupIntro() {
  const intro = document.querySelector('.intro')
  if (!intro) return

  if (reduceMotion) {
    intro.remove()
    root.classList.add('is-ready')
    return
  }

  setTimeout(() => {
    intro.classList.add('is-leaving')
    root.classList.add('is-ready')
    setTimeout(() => intro.remove(), 900)
  }, 950)
}

function setupReveals() {
  const items = document.querySelectorAll('[data-reveal]')

  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'))
    return
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-visible')
        observer.unobserve(entry.target)
      })
    },
    { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
  )

  items.forEach((item) => observer.observe(item))
}

function setupProgress() {
  const bar = document.querySelector('.progress')
  if (!bar) return

  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    bar.style.transform = `scaleX(${max > 0 ? clamp(window.scrollY / max, 0, 1) : 0})`
  }

  update()
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
}

function setupHeroParallax() {
  if (reduceMotion) return

  const hero = document.querySelector('.hero')
  const first = document.querySelector('.hero__line--first .hero__line-shift')
  const second = document.querySelector('.hero__line--second .hero__line-shift')
  const meta = document.querySelector('.hero__meta')
  if (!hero || !first || !second || !meta) return

  const update = () => {
    const progress = clamp(window.scrollY / hero.offsetHeight, 0, 1)
    first.style.transform = `translate3d(${-28 * progress}%, 0, 0)`
    second.style.transform = `translate3d(${-10 * progress}%, 0, 0)`
    meta.style.opacity = String(1 - clamp(progress / 0.45, 0, 1))
  }

  update()
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
}

function setupMagnets() {
  if (reduceMotion || !finePointer) return

  const items = [...document.querySelectorAll('.magnetic')].map((el) => ({
    el,
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    strength: Number(el.dataset.strength) || 0.25,
  }))
  if (!items.length) return

  items.forEach((item) => {
    item.el.addEventListener('pointermove', (event) => {
      const rect = item.el.getBoundingClientRect()
      item.targetX = (event.clientX - rect.left - rect.width / 2) * item.strength
      item.targetY = (event.clientY - rect.top - rect.height / 2) * item.strength
    })
    item.el.addEventListener('pointerleave', () => {
      item.targetX = 0
      item.targetY = 0
    })
  })

  const tick = () => {
    items.forEach((item) => {
      item.x += (item.targetX - item.x) * 0.16
      item.y += (item.targetY - item.y) * 0.16
      item.el.style.transform = `translate3d(${item.x.toFixed(2)}px, ${item.y.toFixed(2)}px, 0)`
    })
    requestAnimationFrame(tick)
  }

  requestAnimationFrame(tick)
}

function setupCursor() {
  const cursor = document.querySelector('.cursor')
  if (!cursor || !finePointer) return

  const ring = cursor.querySelector('.cursor__ring')
  const dot = cursor.querySelector('.cursor__dot')
  const pos = { x: -100, y: -100, ringX: -100, ringY: -100, dotX: -100, dotY: -100 }
  const ringEase = reduceMotion ? 1 : 0.16
  const dotEase = reduceMotion ? 1 : 0.55

  root.classList.add('has-cursor')

  window.addEventListener(
    'mousemove',
    (event) => {
      pos.x = event.clientX
      pos.y = event.clientY
      cursor.classList.add('is-visible')
    },
    { passive: true },
  )

  window.addEventListener(
    'mouseover',
    (event) => {
      const target = event.target instanceof Element ? event.target : null
      cursor.classList.toggle('is-link', Boolean(target?.closest('a, button')))
    },
    { passive: true },
  )

  root.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'))
  root.addEventListener('mouseenter', () => cursor.classList.add('is-visible'))

  const tick = () => {
    pos.ringX += (pos.x - pos.ringX) * ringEase
    pos.ringY += (pos.y - pos.ringY) * ringEase
    pos.dotX += (pos.x - pos.dotX) * dotEase
    pos.dotY += (pos.y - pos.dotY) * dotEase
    ring.style.transform = `translate3d(${pos.ringX}px, ${pos.ringY}px, 0)`
    dot.style.transform = `translate3d(${pos.dotX}px, ${pos.dotY}px, 0)`
    requestAnimationFrame(tick)
  }

  requestAnimationFrame(tick)
}

function setupMarquee() {
  const marquee = document.querySelector('.marquee')
  const track = marquee?.querySelector('.marquee__track')
  const group = track?.querySelector('.marquee__group')
  if (!marquee || !track || !group) return

  track.append(group.cloneNode(true), group.cloneNode(true))
  if (reduceMotion) return

  let inView = true
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
    }).observe(marquee)
  }

  const min = -100 / 3
  const range = 100 / 3
  const wrap = (value) => ((((value - min) % range) + range) % range) + min

  let x = 0
  let direction = 1
  let velocity = 0
  let lastY = window.scrollY
  let lastTime = performance.now()

  window.addEventListener(
    'scroll',
    () => {
      const now = performance.now()
      const dt = clamp(now - lastTime, 16, 100)
      velocity = ((window.scrollY - lastY) / dt) * 1000
      lastY = window.scrollY
      lastTime = now
    },
    { passive: true },
  )

  let prev = performance.now()
  const tick = (now) => {
    const dt = Math.min(now - prev, 64)
    prev = now
    velocity *= 0.92

    if (inView) {
      const factor = clamp(velocity / 1000, -5, 5)
      if (factor < 0) direction = -1
      else if (factor > 0) direction = 1

      x = wrap(x + direction * 2.4 * (dt / 1000) * (1 + Math.abs(factor)))
      track.style.transform = `translate3d(${x}%, 0, 0)`
    }

    requestAnimationFrame(tick)
  }

  requestAnimationFrame(tick)
}

setupIntro()
setupReveals()
setupProgress()
setupHeroParallax()
setupMagnets()
setupCursor()
setupMarquee()
