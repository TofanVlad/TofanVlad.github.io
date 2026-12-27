/** The 3D models, in the order the page shows them. Each one has a section with the id `work-<name>`. */
export const modelNames = ['onedev', 'cart', 'atv'] as const

/** How far the page has scrolled through each change, from 0 to 1. ScrollTrigger writes it, the scene reads it. */
export const scrollProgress = {
  about: 0,
  onedev: 0,
  onedevFill: 0,
  onedevClear: 0,
  cart: 0,
  cartFill: 0,
  cartClear: 0,
  atv: 0,
  atvFill: 0,
  atvClear: 0,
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
  /** How much of the nearest model has its real surface and colours, from the bottom up */
  fill: number
}

export function sceneStateAt(progress: typeof scrollProgress, reducedMotion: boolean): SceneState {
  const shape = progress.about + progress.onedev + progress.cart + progress.atv + progress.more + progress.contacts
  const nearest = Math.round(shape)

  // Only a model whose dots are in place has colour, also when the page jumps past it
  const name = modelNames[nearest - FIRST_MODEL]
  const closeness = Math.max(0, 1 - 4 * Math.abs(shape - nearest))
  const fill = name ? Math.min(Math.max(0, progress[`${name}Fill`] - progress[`${name}Clear`]), closeness) : 0

  if (!reducedMotion) return { shape, dotsOpacity: 1, fill }

  // Instead of the dots travelling, one shape fades out and the next one fades in
  return { shape: nearest, dotsOpacity: Math.abs(1 - 2 * (shape % 1)), fill: Math.round(fill) }
}
