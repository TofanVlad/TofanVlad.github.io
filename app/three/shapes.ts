/** What the dots form. Every shape places the same dots, in the same order. */
export interface Shape {
  kind: 'globe' | 'sea' | 'sky'
  positions: ArrayLike<number>
  /** Dot size, relative to the globe's */
  dotSize: number
}

/** Width of the sea for each unit of distance from the camera; enough for a 21:9 screen. */
export const SEA_SPREAD = 3.2

/**
 * The globe rolled out into lines of dots: north at the horizon, and each line made of
 * a few neighbouring rings of the globe, so the dots are close enough to read as a line.
 */
export function createSea(columns: number, rings: number, cameraZ: number): Shape {
  const ringsPerLine = 3
  const lines = Math.ceil(rings / ringsPerLine)
  const level = -6
  const nearest = 8.5
  const farthest = 34

  const positions = new Float32Array(columns * rings * 3)
  for (let ring = 0; ring < rings; ring++) {
    const line = Math.floor(ring / ringsPerLine)
    const shift = (ring % ringsPerLine) / ringsPerLine
    // Evenly spaced on screen, where size goes with 1 / distance
    const nearness = line / (lines - 1)
    const distance = 1 / (nearness / nearest + (1 - nearness) / farthest)

    for (let column = 0; column < columns; column++) {
      positions.set([
        // A quarter turn, because the globe's first column doesn't face the camera
        ((column + shift) / (columns - 1) - 0.25) * SEA_SPREAD * distance,
        level,
        cameraZ - distance,
      ], (ring * columns + column) * 3)
    }
  }

  return { kind: 'sea', positions, dotSize: 1.6 }
}

/** Dots scattered over the whole view, none close enough to the camera to look like a square. */
export function createSky(count: number): Shape {
  const size = [80, 50, 36]
  const centre = [0, 0, -16]
  const positions = Float32Array.from(
    { length: count * 3 },
    (_, index) => centre[index % 3]! + (Math.random() - 0.5) * size[index % 3]!,
  )

  return { kind: 'sky', positions, dotSize: 1 }
}
