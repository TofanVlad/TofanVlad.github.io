import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { modelNames, scrollProgress } from './progress'

/**
 * Each change happens while an element's top moves between two heights on the screen:
 * 1 is the bottom, 0 the top, and below 0 it is already past the top.
 */
const steps = [
  { change: 'about', element: 'about', from: 1, to: 0.2 },
  // Dots leave a model when it is almost off the screen, for the next one that comes in below
  ...modelNames.map(name => ({ change: name, element: `stage-${name}`, from: 0.85, to: 0.45 })),
  { change: 'more', element: 'work-more', from: 0.8, to: 0.2 },
  { change: 'experience', element: 'experience', from: 0.9, to: 0.2 },
  { change: 'contacts', element: 'contacts', from: 1, to: 0.2 },
] as const

/**
 * Links the scene to the page's elements. Switching language replaces them, so they are
 * looked up on every measurement; call `measure` after that.
 */
export function followScroll() {
  gsap.registerPlugin(ScrollTrigger)

  const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const tweens = steps.map(({ change, element, from, to }) => gsap.fromTo(
    scrollProgress,
    { [change]: 0 },
    {
      [change]: 1,
      ease: 'none',
      scrollTrigger: {
        start: () => scrollWhenTopIsAt(element, from),
        end: () => scrollWhenTopIsAt(element, to),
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

function scrollWhenTopIsAt(element: string, screenHeight: number) {
  const top = document.getElementById(element)?.getBoundingClientRect().top ?? 0

  return top + window.scrollY - window.innerHeight * screenHeight
}
