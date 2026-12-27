import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { modelNames, scrollProgress } from './progress'

/**
 * Each change happens while a section's top moves between two heights on the screen:
 * 1 is the bottom, 0 the top, and below 0 it is already past the top.
 */
const steps = [
  { change: 'about', section: 'about', from: 1, to: 0.2 },
  // Dots gather into a model, the model fills with colour, and empties as the next section comes in
  ...modelNames.flatMap((name, index) => [
    { change: name, section: `work-${name}`, from: 0.8, to: 0.2 },
    { change: `${name}Fill`, section: `work-${name}`, from: 0.1, to: -0.4 },
    { change: `${name}Clear`, section: `work-${modelNames[index + 1] ?? 'more'}`, from: 1.1, to: 0.8 },
  ] as const),
  { change: 'more', section: 'work-more', from: 0.8, to: 0.2 },
  { change: 'contacts', section: 'contacts', from: 1, to: 0.2 },
] as const

/**
 * Links the scene to the page's sections. Switching language replaces the sections, so they are
 * looked up on every measurement; call `measure` after that.
 */
export function followScroll() {
  gsap.registerPlugin(ScrollTrigger)

  const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const tweens = steps.map(({ change, section, from, to }) => gsap.fromTo(
    scrollProgress,
    { [change]: 0 },
    {
      [change]: 1,
      ease: 'none',
      scrollTrigger: {
        start: () => scrollWhenTopIsAt(section, from),
        end: () => scrollWhenTopIsAt(section, to),
        // Seconds to catch up with the scrollbar, which smooths out mouse wheel steps
        scrub: isReduced ? true : 1,
        onRefresh: isReduced ? undefined : keepCatchingUp,
      },
    },
  ))

  function measure() {
    // The full refresh waits until scrolling has stopped, so until then each trigger measures itself
    tweens.forEach(tween => tween.scrollTrigger?.refresh())
    ScrollTrigger.refresh(true)
  }

  // Opening a project moves everything below it
  const resizeObserver = new ResizeObserver(measure)
  resizeObserver.observe(document.body)

  function stop() {
    resizeObserver.disconnect()
    tweens.forEach((tween) => {
      tween.scrollTrigger?.kill()
      tween.kill()
    })
  }

  return { measure, stop }
}

/** Measuring pauses the catching up, and GSAP leaves it paused when the progress stays the same. */
function keepCatchingUp(trigger: ScrollTrigger) {
  trigger.getTween().resetTo('totalProgress', trigger.progress)
}

function scrollWhenTopIsAt(section: string, screenHeight: number) {
  const top = document.getElementById(section)?.getBoundingClientRect().top ?? 0

  return top + window.scrollY - window.innerHeight * screenHeight
}
