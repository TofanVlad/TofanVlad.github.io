/** How far the page has scrolled into each section, from 0 to 1. ScrollTrigger writes it, the scene reads it. */
export const scrollProgress = { about: 0, projects: 0, contacts: 0 }

export interface SceneState {
  /** Place in the list of shapes: 0 is the first, 0.5 is halfway to the second */
  shape: number
  dotsOpacity: number
  starsOpacity: number
}

export function sceneStateAt(progress: typeof scrollProgress, reducedMotion: boolean): SceneState {
  const shape = progress.about + progress.contacts
  // Nothing moves behind the projects, so the screenshots stand on their own
  const opacity = 1 - progress.projects * (1 - progress.contacts)

  if (!reducedMotion) return { shape, dotsOpacity: opacity, starsOpacity: opacity }

  // Instead of the dots travelling, one shape fades out and the next one fades in
  return {
    shape: Math.round(shape),
    dotsOpacity: opacity * Math.abs(1 - 2 * (shape % 1)),
    starsOpacity: opacity,
  }
}
