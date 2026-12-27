import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { scrollProgress } from './progress'

/** The scene changes while a section's top moves between these heights: 1 is the bottom of the screen, 0 the top. */
const steps = [
  { section: 'about', from: 1, to: 0.2 },
  { section: 'contacts', from: 1, to: 0.2 },
] as const

/**
 * Links the scene to the page's sections. Switching language replaces the sections, so they are
 * looked up on every measurement; call `measure` after that.
 */
export function followScroll() {
  gsap.registerPlugin(ScrollTrigger)

  const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const tweens = steps.map(({ section, from, to }) => gsap.fromTo(
    scrollProgress,
    { [section]: 0 },
    {
      [section]: 1,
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
