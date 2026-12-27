/** What the dots form. Every shape places the same dots, in the same order. */
export interface Shape {
  kind: 'globe' | 'sea' | 'tunnel' | 'sky' | 'model'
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

/** Distance after which the tunnel's rings start again from the far end. */
export const TUNNEL_LENGTH = 72

/**
 * The sea curled up into a tunnel: its lines become rings around the camera, and every third
 * ring of the globe makes lines along the tunnel. Instead of coordinates, each dot has its place
 * around the tunnel (0 is the bottom, -0.5 and 0.5 meet at the top) and its distance.
 */
export function createTunnel(columns: number, rings: number): Shape {
  const ringsPerSegment = 3
  const segments = Math.ceil(rings / ringsPerSegment)
  const spacing = TUNNEL_LENGTH / segments
  const linesAlong = 16

  const positions = new Float32Array(columns * rings * 3)
  for (let ring = 0; ring < rings; ring++) {
    const distance = TUNNEL_LENGTH - (Math.floor(ring / ringsPerSegment) + 1) * spacing
    const isAlong = ring % ringsPerSegment === ringsPerSegment - 1

    for (let column = 0; column < columns; column++) {
      // Same places from left to right as in the sea
      const across = (column + (ring % ringsPerSegment) / 2) / (columns - 1) - 0.25
      const dotsPerLine = columns / linesAlong
      positions.set([
        isAlong ? Math.floor(column / dotsPerLine) / linesAlong - 0.25 : across,
        0,
        distance + (isAlong ? (column % dotsPerLine) / dotsPerLine * spacing : 0),
      ], (ring * columns + column) * 3)
    }
  }

  return { kind: 'tunnel', positions, dotSize: 1.6 }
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

/** Part of the dots that follow a model's edges, so it reads like a wireframe */
const EDGE_SHARE = 0.5

/**
 * Dots along a model's edges and over its surface. They are laid out like the globe's: rings from the top down,
 * and from left to right within a ring, so they keep their places as one shape turns into another.
 * @param triangles Corner coordinates, nine numbers for each triangle
 * @param edges Coordinates of both ends, six numbers for each edge
 */
export function createModelShape(
  triangles: ArrayLike<number>,
  edges: ArrayLike<number>,
  columns: number,
  rings: number,
): Shape {
  const count = columns * rings
  const edgeDots = edges.length ? Math.round(count * EDGE_SHARE) : 0

  const points = [
    ...spreadDots(edgeDots, edges, 2, ([start, end], along) => axes.map(axis => (
      start![axis]! + (end![axis]! - start![axis]!) * along
    ))),
    ...spreadDots(count - edgeDots, triangles, 3, ([a, b, c]) => {
      let [u, v] = [Math.random(), Math.random()]
      if (u + v > 1) [u, v] = [1 - u, 1 - v]

      return axes.map(axis => a![axis]! * (1 - u - v) + b![axis]! * u + c![axis]! * v)
    }),
  ]

  points.sort((a, b) => b[1]! - a[1]!)
  const positions = new Float32Array(count * 3)
  for (let ring = 0; ring < rings; ring++) {
    const inRing = points.slice(ring * columns, (ring + 1) * columns).sort((a, b) => a[0]! - b[0]!)
    inRing.forEach((point, column) => positions.set(point, (ring * columns + column) * 3))
  }

  return { kind: 'model', positions, dotSize: 1.9 }
}

const axes = [0, 1, 2]

/**
 * Takes equal steps through the total length or area of the pieces, so none gets more dots than its size.
 * @param coordinates The pieces' corners, one after another
 * @param corners 2 for edges, 3 for triangles
 * @param place Puts a dot on a piece; `along` is how far through the piece the step ended, from 0 to 1
 */
function spreadDots(
  count: number,
  coordinates: ArrayLike<number>,
  corners: 2 | 3,
  place: (piece: number[][], along: number) => number[],
): number[][] {
  const pieceAt = (index: number) => Array.from({ length: corners }, (_, corner) => (
    axes.map(axis => coordinates[(index * corners + corner) * 3 + axis]!)
  ))
  const sizes = Float64Array.from({ length: coordinates.length / 3 / corners }, (_, index) => sizeOf(pieceAt(index)))
  const total = sizes.reduce((sum, size) => sum + size, 0)

  let index = 0
  let before = 0

  return Array.from({ length: count }, (_, dot) => {
    const target = total * (dot + 0.5) / count
    while (index < sizes.length - 1 && before + sizes[index]! < target) before += sizes[index++]!

    return place(pieceAt(index), Math.min(1, (target - before) / sizes[index]!))
  })
}

/** Length of an edge, or area of a triangle. */
function sizeOf([a, b, c]: number[][]) {
  const [x1, y1, z1] = axes.map(axis => b![axis]! - a![axis]!) as [number, number, number]
  if (!c) return Math.hypot(x1, y1, z1)

  // Half the length of two sides' cross product
  const [x2, y2, z2] = axes.map(axis => c[axis]! - a![axis]!) as [number, number, number]
  return Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) / 2
}
