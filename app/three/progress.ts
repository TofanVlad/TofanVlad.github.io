/** The 3D models, in the order the page shows them. Each one is drawn over the element with the id `stage-<name>`. */
export const modelNames = ['onedev', 'cart', 'atv'] as const

/** How far the page has scrolled through each change, from 0 to 1. ScrollTrigger writes it, the scene reads it. */
export const scrollProgress = {
  about: 0,
  onedev: 0,
  cart: 0,
  atv: 0,
  more: 0,
  contacts: 0,
}

/** Place in the list of shapes: globe, sea, the models, sea again, sky. */
export const SEA = 1
export const FIRST_MODEL = 2
export const SECOND_SEA = FIRST_MODEL + modelNames.length

export interface SceneState {
  /** 0 is the first shape, 0.5 is halfway to the second */
  shape: number
  dotsOpacity: number
  /** 1 when the dots are in place, 0 when they are well on their way to another shape */
  settled: number
}

export function sceneStateAt(progress: typeof scrollProgress, reducedMotion: boolean): SceneState {
  const shape = progress.about + progress.onedev + progress.cart + progress.atv + progress.more + progress.contacts
  const nearest = Math.round(shape)
  const settled = Math.max(0, 1 - 4 * Math.abs(shape - nearest))

  if (!reducedMotion) return { shape, dotsOpacity: 1, settled }

  // Instead of the dots travelling, one shape fades out and the next one fades in
  return { shape: nearest, dotsOpacity: Math.abs(1 - 2 * (shape % 1)), settled: Math.round(settled) }
}
