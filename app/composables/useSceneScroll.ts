import { scrollProgress } from '~/three/progress'

/** Where on the screen a section's top is when its change starts and ends. */
const steps = [
  { section: 'about', start: 'top bottom', end: 'top 20%' },
  // Later than the others, because the end of About is still being read
  { section: 'projects', start: 'top 70%', end: 'top 10%' },
  { section: 'contacts', start: 'top bottom', end: 'top 20%' },
] as const

/** Links the scene behind the page to its sections: the scene changes while each one scrolls in. */
export function useSceneScroll() {
  let stop: (() => void) | undefined
  let isUnmounted = false

  onMounted(async () => {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
    if (isUnmounted) return

    gsap.registerPlugin(ScrollTrigger)

    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const tweens = steps.map(({ section, start, end }) => gsap.fromTo(
      scrollProgress,
      { [section]: 0 },
      {
        [section]: 1,
        ease: 'none',
        // Otherwise the globe would flash each time a language switch rebuilds the page
        immediateRender: false,
        scrollTrigger: {
          trigger: `#${section}`,
          start,
          end,
          // Seconds to catch up with the scrollbar, which smooths out mouse wheel steps
          scrub: isReduced ? true : 1,
        },
      },
    ))

    // Projects change the page's height when they open; this waits until scrolling has stopped
    const resizeObserver = new ResizeObserver(() => ScrollTrigger.refresh(true))
    resizeObserver.observe(document.body)

    stop = () => {
      resizeObserver.disconnect()
      tweens.forEach((tween) => {
        tween.scrollTrigger?.kill()
        tween.kill()
      })
    }
  })

  onUnmounted(() => {
    isUnmounted = true
    stop?.()
  })
}
