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

function setupClock() {
  const clock = document.querySelector('[data-clock]')
  if (!clock) return

  const timeFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Casablanca',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const zoneFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Casablanca',
    timeZoneName: 'shortOffset',
  })

  const tick = () => {
    const now = new Date()
    const zone = zoneFormat.formatToParts(now).find((part) => part.type === 'timeZoneName')?.value || 'GMT+1'
    clock.textContent = `${timeFormat.format(now)} ${zone}`
    clock.dateTime = now.toISOString()
    setTimeout(tick, 1000 - (Date.now() % 1000) + 5)
  }

  tick()
}

function setupProjectHover() {
  if (reduceMotion || !finePointer) return

  const projects = [...document.querySelectorAll('#work .project')]
  if (!projects.length) return

  const badge = document.createElement('div')
  badge.className = 'project-badge'
  badge.setAttribute('aria-hidden', 'true')
  badge.innerHTML = '<span class="project-badge__dot"></span><span class="project-badge__text"></span>'
  document.body.append(badge)

  const label = badge.querySelector('.project-badge__text')
  const pos = { x: 0, y: 0, targetX: 0, targetY: 0, visible: false }

  const point = (event) => {
    pos.targetX = event.clientX + 18
    pos.targetY = event.clientY + 22
    if (!pos.visible) {
      pos.x = pos.targetX
      pos.y = pos.targetY
    }
  }

  projects.forEach((project) => {
    project.addEventListener('pointerenter', (event) => {
      const index = project.querySelector('.project__index')?.textContent.trim() || ''
      const title = project.querySelector('.project__title')?.textContent.trim() || ''
      label.textContent = index ? `${index} / ${title}` : title
      point(event)
      pos.visible = true
      badge.classList.add('is-visible')
    })
    project.addEventListener('pointermove', point)
    project.addEventListener('pointerleave', () => {
      pos.visible = false
      badge.classList.remove('is-visible')
    })
  })

  const tick = () => {
    pos.x += (pos.targetX - pos.x) * 0.18
    pos.y += (pos.targetY - pos.y) * 0.18
    const x = Math.min(pos.x, window.innerWidth - (badge.offsetWidth || 0) - 12)
    const y = Math.min(pos.y, window.innerHeight - 44)
    badge.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
    requestAnimationFrame(tick)
  }

  requestAnimationFrame(tick)
}

function setupTerminal() {
  const term = document.getElementById('terminal')
  if (!term) return

  const panel = term.querySelector('.term__panel')
  const body = term.querySelector('.term__body')
  const output = term.querySelector('.term__out')
  const form = term.querySelector('.term__form')
  const input = term.querySelector('.term__input')
  const toggle = document.querySelector('.nav__term')
  if (!panel || !body || !output || !form || !input) return

  const EMAIL = 'kehlaouiayman@gmail.com'
  const SECTIONS = ['work', 'experience', 'stack', 'contact']
  const COMMAND_NAMES = [
    'help',
    'whoami',
    'experience',
    'projects',
    'skills',
    'contact',
    'copy',
    'goto',
    'github',
    'clear',
    'exit',
  ]

  const history = []
  let historyIndex = 0
  let isOpen = false
  let hasOpened = false
  let lastFocus = null

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
    })

  const print = (html, className = '') => {
    const line = document.createElement('div')
    line.className = `term__line${className ? ` ${className}` : ''}`
    line.innerHTML = html
    output.append(line)
    body.scrollTop = body.scrollHeight
    return line
  }

  const legacyCopy = (text) => {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.append(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }

  const copyText = async (text) => {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        return legacyCopy(text)
      }
    }
    return legacyCopy(text)
  }

  const setCursor = () => {
    input.style.width = `${input.value.length}ch`
  }

  const open = () => {
    if (isOpen) return
    isOpen = true
    lastFocus = document.activeElement
    term.classList.add('is-open')
    term.setAttribute('aria-hidden', 'false')
    toggle?.setAttribute('aria-expanded', 'true')
    root.classList.add('term-open')
    if (!hasOpened) {
      hasOpened = true
      print('<span class="term__hint">Type \'help\' to see available commands.</span>')
    }
    input.focus({ preventScroll: true })
  }

  const close = () => {
    if (!isOpen) return
    isOpen = false
    term.classList.remove('is-open')
    toggle?.setAttribute('aria-expanded', 'false')
    root.classList.remove('term-open')
    const target =
      lastFocus instanceof HTMLElement && lastFocus !== document.body && !term.contains(lastFocus)
        ? lastFocus
        : null
    if (target) target.focus({ preventScroll: true })
    else if (term.contains(document.activeElement)) input.blur()
    term.setAttribute('aria-hidden', 'true')
    lastFocus = null
  }

  const commands = {
    help() {
      const rows = [
        ['help', 'List all available commands'],
        ['whoami', 'Quick bio'],
        ['experience', 'Work and highlights'],
        ['projects', 'Selected projects with jump links'],
        ['skills', 'Stack and what I am learning'],
        ['contact', 'Email, phone and GitHub'],
        ['copy email', 'Copy my email to the clipboard'],
        ['goto <section>', 'Scroll to work, experience, stack or contact'],
        ['github', 'Open my GitHub profile in a new tab'],
        ['clear', 'Clear the terminal output'],
        ['exit', 'Close the terminal'],
      ]
      print(
        `<div class="term__grid">${rows
          .map(
            ([cmd, desc]) =>
              `<span class="term__key">${escapeHtml(cmd)}</span><span class="term__desc">${escapeHtml(desc)}</span>`,
          )
          .join('')}</div>`,
      )
    },

    whoami() {
      print(
        `<div class="term__block">
          <p><span class="term__strong">Ayman Kehlaoui</span> — Full-Stack Web Developer (Bac+2)</p>
          <p>Meknès, Morocco</p>
          <p>ISTAG Bab Tizimi (OFPPT) — 2nd-year Technicien Spécialisé en Développement Digital (Full-Stack Web)</p>
          <p>15.50/20 first-year average</p>
        </div>`,
        'term__line--block',
      )
    },

    experience() {
      const rows = [
        ['Saiket Systems', 'Web Development Intern (Remote)', 'Nov — Dec 2026'],
        ['URIKA CLOUD', 'Incoming Node.js Professional Intern (Online)', 'Jan 2027'],
        ['Enactus ISTAG Bab Tizimi', 'Front-End Web Developer', '2026'],
        [
          'Datheon PlayLabs Arena',
          'OOP & System Design Virtual Internship — Cohort #1, Rank #16, 140 pts',
          'Dec 2026',
        ],
        ['ODC Champions 2026', 'Algorithmic & Bot Programming Qualifiers — 56th in Africa', 'Dec 2026'],
      ]
      print(
        `<div class="term__block">${rows
          .map(
            ([org, role, period]) =>
              `<p><span class="term__strong">${escapeHtml(org)}</span> — ${escapeHtml(role)} <span class="term__muted">(${escapeHtml(period)})</span></p>`,
          )
          .join('')}</div>`,
        'term__line--block',
      )
    },

    projects() {
      const rows = [
        [
          'MoveIn',
          'Airbnb-style real estate rental and sales platform with an on-demand furniture-moving service.',
          'React, Laravel, Inertia, MySQL, Supabase',
        ],
        ['0Waste / BarakaLoop', 'Surplus food rescue and recyclable waste collection platform.', 'React, Supabase'],
        ['Python Chess Assistant', 'Modular desktop chess assistant built in Python.', 'Python'],
        ['Web Mini-Games', 'Car wash simulator and a Geometry Dash clone.', 'HTML5, CSS3, JavaScript'],
      ]
      print(
        `<div class="term__block">${rows
          .map(
            ([name, desc, stack]) =>
              `<p><a class="term__link" href="#work">${escapeHtml(name)}</a> — ${escapeHtml(desc)}<br /><span class="term__muted">${escapeHtml(stack)}</span></p>`,
          )
          .join('')}</div>`,
        'term__line--block',
      )
    },

    skills() {
      print(
        `<div class="term__block">
          <p><span class="term__strong">Core</span> — HTML5 · CSS3 · JavaScript (ES6+) · React · Redux Toolkit · Bootstrap · PHP · Python · SQL / MySQL · Supabase · Git / GitHub · Jira</p>
          <p><span class="term__strong">Learning</span> — Laravel · Node.js / Express.js</p>
        </div>`,
        'term__line--block',
      )
    },

    contact() {
      print(
        `<div class="term__block">
          <p><span class="term__strong">Email</span> — <a class="term__link" href="mailto:${EMAIL}">${EMAIL}</a></p>
          <p><span class="term__strong">Phone</span> — <a class="term__link" href="tel:+212694142908">+212 694 142 908</a></p>
          <p><span class="term__strong">GitHub</span> — <a class="term__link" href="https://github.com/ayman-kehlaoui" target="_blank" rel="noreferrer">github.com/ayman-kehlaoui</a></p>
        </div>`,
        'term__line--block',
      )
    },

    copy(args) {
      if (args.join(' ').toLowerCase() !== 'email') {
        print('Usage: copy email', 'term__line--err')
        return
      }
      copyText(EMAIL).then((ok) => {
        if (ok) {
          print(`Copied to clipboard: ${EMAIL}`, 'term__line--ok')
        } else {
          print(`Could not copy automatically. Copy it manually: ${EMAIL}`, 'term__line--err')
        }
      })
    },

    goto(args) {
      const target = (args[0] || '').toLowerCase()
      if (!target) {
        print(`Usage: goto &lt;section&gt; — ${SECTIONS.join(', ')}`, 'term__line--err')
        return
      }
      if (!SECTIONS.includes(target)) {
        print(`Unknown section: ${escapeHtml(target)} — available: ${SECTIONS.join(', ')}`, 'term__line--err')
        return
      }
      print(`Scrolling to #${target} ...`, 'term__line--hint')
      document.getElementById(target)?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      })
      setTimeout(close, 320)
    },

    github() {
      print('Opening github.com/ayman-kehlaoui in a new tab ...', 'term__line--hint')
      window.open('https://github.com/ayman-kehlaoui', '_blank', 'noopener,noreferrer')
    },

    clear() {
      output.replaceChildren()
    },

    exit() {
      close()
    },
  }

  const handle = (raw) => {
    const value = raw.trim()
    print(
      `<span class="term__prompt">visitor@kehlaoui:~$</span> ${escapeHtml(value)}`,
      'term__line--echo',
    )
    if (!value) return
    if (history[history.length - 1] !== value) history.push(value)
    historyIndex = history.length
    const parts = value.split(/\s+/)
    const name = parts[0].toLowerCase()
    const command = commands[name]
    if (!command) {
      print(`command not found: ${escapeHtml(parts[0])} — type 'help' to see available commands.`, 'term__line--err')
      return
    }
    command(parts.slice(1))
  }

  const complete = () => {
    const value = input.value
    if (!value.trim()) return
    const parts = value.split(/\s+/)
    const trailing = /\s$/.test(value)
    const first = parts[0].toLowerCase()
    const last = parts[parts.length - 1].toLowerCase()
    let matches = []

    if (parts.length === 1 && !trailing) {
      matches = COMMAND_NAMES.filter((name) => name.startsWith(first))
    } else if (first === 'goto') {
      matches = SECTIONS.filter((section) => section.startsWith(last))
    } else if (first === 'copy') {
      matches = ['email'].filter((word) => word.startsWith(last))
    }

    if (!matches.length) return
    if (matches.length > 1) {
      print(`<span class="term__muted">${matches.join('  ')}</span>`)
      return
    }
    input.value = parts.length === 1 && !trailing ? `${matches[0]} ` : value.replace(/\S*$/, '') + matches[0]
    setCursor()
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const raw = input.value
    input.value = ''
    setCursor()
    handle(raw)
  })

  input.addEventListener('input', setCursor)

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp') {
      if (!history.length) return
      event.preventDefault()
      historyIndex = Math.max(0, historyIndex - 1)
      input.value = history[historyIndex]
      setCursor()
      return
    }
    if (event.key === 'ArrowDown') {
      if (!history.length) return
      event.preventDefault()
      historyIndex = Math.min(history.length, historyIndex + 1)
      input.value = historyIndex === history.length ? '' : history[historyIndex]
      setCursor()
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      complete()
    }
  })

  toggle?.addEventListener('click', () => (isOpen ? close() : open()))
  term.querySelector('[data-term-close]')?.addEventListener('click', close)

  term.addEventListener('pointerdown', (event) => {
    if (!panel.contains(event.target)) close()
  })

  output.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null
    if (link) close()
  })

  panel.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null
    if (target?.closest('a, button')) return
    if (document.activeElement !== input) input.focus({ preventScroll: true })
  })

  window.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      open()
      return
    }
    if (event.key === 'Escape') {
      if (!isOpen) return
      event.preventDefault()
      close()
      return
    }
    if (isOpen || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key !== '/') return
    const target = event.target
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
    ) {
      return
    }
    event.preventDefault()
    open()
  })

  setCursor()
}

setupIntro()
setupReveals()
setupProgress()
setupHeroParallax()
setupMagnets()
setupCursor()
setupMarquee()
setupClock()
setupProjectHover()
setupTerminal()
