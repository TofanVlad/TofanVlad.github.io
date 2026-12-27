/** What the dots form. Every shape places the same dots, in the same order. */
export interface Shape {
  kind: 'globe' | 'sea' | 'sky' | 'model'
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

/**
 * Dots spread evenly over a surface. They are laid out like the globe's: rings from the top down,
 * and from left to right within a ring, so they keep their places as one shape turns into another.
 * @param triangles Corner coordinates, nine numbers for each triangle
 */
export function createModelShape(triangles: ArrayLike<number>, columns: number, rings: number): Shape {
  const triangleCount = triangles.length / 9
  const areaUpTo = new Float64Array(triangleCount)
  let area = 0
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    // Two sides of the triangle, from its first corner; half their cross product's length is its area
    const at = triangle * 9
    const side = (corner: number, axis: number) => triangles[at + corner * 3 + axis]! - triangles[at + axis]!
    area += Math.hypot(
      side(1, 1) * side(2, 2) - side(1, 2) * side(2, 1),
      side(1, 2) * side(2, 0) - side(1, 0) * side(2, 2),
      side(1, 0) * side(2, 1) - side(1, 1) * side(2, 0),
    ) / 2
    areaUpTo[triangle] = area
  }

  const count = columns * rings
  const points: [number, number, number][] = []
  let triangle = 0
  for (let index = 0; index < count; index++) {
    // Equal steps through the total area, so no part gets more dots than its size
    while (triangle < triangleCount - 1 && areaUpTo[triangle]! < area * (index + 0.5) / count) triangle++

    let [u, v] = [Math.random(), Math.random()]
    if (u + v > 1) [u, v] = [1 - u, 1 - v]
    const corner = (which: number, axis: number) => triangles[triangle * 9 + which * 3 + axis]!
    points.push([0, 1, 2].map(axis => (
      corner(0, axis) * (1 - u - v) + corner(1, axis) * u + corner(2, axis) * v
    )) as [number, number, number])
  }

  points.sort((a, b) => b[1] - a[1])
  const positions = new Float32Array(count * 3)
  for (let ring = 0; ring < rings; ring++) {
    const inRing = points.slice(ring * columns, (ring + 1) * columns).sort((a, b) => a[0] - b[0])
    inRing.forEach((point, column) => positions.set(point, (ring * columns + column) * 3))
  }

  return { kind: 'model', positions, dotSize: 1.9 }
}
