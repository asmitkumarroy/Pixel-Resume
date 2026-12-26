import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { SplitText } from 'gsap/SplitText'
import { createStage } from './stage.js'
import { setupContact } from './contact.js'

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText)
const $$ = s => [...document.querySelectorAll(s)]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const smoother = calm ? null : ScrollSmoother.create({ smooth: 1.3, effects: true })

// Each section after the first moves the 3D scene on by one shape as it scrolls in
const sections = $$('[data-shape]')
const steps = sections.slice(1).map(trigger => ScrollTrigger.create({ trigger, start: 'top 90%', end: 'top 15%' }))
const position = () => steps.reduce((sum, step) => sum + step.progress, 0)

let stage
try {
  stage = createStage(document.querySelector('#stage'), sections.map(s => ({ shape: s.dataset.shape, side: s.dataset.side })), position, calm)
} catch (error) {
  console.warn('3D scene unavailable, showing the page without it.', error) // e.g. WebGL is disabled
}

if (!calm) {
  $$('h2').forEach(heading => SplitText.create(heading, {
    type: 'lines',
    autoSplit: true,
    onSplit: self => gsap.from(self.lines, {
      yPercent: 60, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: heading, start: 'top 88%' },
    }),
  }))
  smoother.effects('.chapter dl div', { lag: i => 0.08 + (i % 3) * 0.08 })
  pixelate(document.querySelector('figure img'))

  $$('a[href^="#"]').forEach(link => link.addEventListener('click', event => {
    const target = document.querySelector(link.hash)
    event.preventDefault()
    history.pushState(null, '', link.hash)
    smoother.scrollTo(target, true, target.matches('.chapter') ? 'center center' : 'top top')
    target.tabIndex = -1
    target.focus({ preventScroll: true })
  }))
}

// The portrait resolves from big pixels to the full photo as it scrolls in
async function pixelate(img) {
  await img.decode()
  const columns = [8, 13, 21, 36, 64], canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')
  let shown = -1
  const draw = progress => {
    const step = Math.floor(progress * (columns.length + 0.999))
    if (step === shown) return
    shown = step
    canvas.hidden = step >= columns.length
    if (canvas.hidden) return
    canvas.width = columns[step]
    canvas.height = Math.round(columns[step] * (img.naturalHeight / img.naturalWidth))
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  }
  img.after(canvas)
  const trigger = ScrollTrigger.create({ trigger: img, start: 'top 85%', end: 'top 25%', onUpdate: self => draw(self.progress) })
  draw(trigger.progress)
}

setupContact(() => {
  if (!stage || calm) return
  gsap.timeline()
    .to(stage.flight, { value: 1, duration: 1.1, ease: 'power2.in' })
    .set(stage.flight, { value: -1.2 })
    .to(stage.flight, { value: 0, duration: 1.4, ease: 'power3.out' })
})
