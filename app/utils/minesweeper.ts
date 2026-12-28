/** Squares per side and mines, for each level. */
export const minesweeperLevels = {
  easy: { size: 8, mineCount: 10 },
  medium: { size: 10, mineCount: 18 },
  hard: { size: 12, mineCount: 30 },
} as const
export type MinesweeperLevel = keyof typeof minesweeperLevels

/** A game of Minesweeper. Squares are numbered from left to right, row by row. */
export interface MinesweeperGame {
  size: number
  mineCount: number
  /** Empty until the first square is opened, so that one is always safe */
  mines: number[]
  /** For each open square, how many steps away from the clicked one it was */
  opened: Record<number, number>
  flags: number[]
  /** The mines that were opened, which ends the game */
  hits: number[]
}

export function newGame({ size, mineCount }: { size: number, mineCount: number }): MinesweeperGame {
  return { size, mineCount, mines: [], opened: {}, flags: [], hits: [] }
}

export function statusOf(game: MinesweeperGame): 'ready' | 'playing' | 'won' | 'lost' {
  if (game.hits.length) return 'lost'
  if (!game.mines.length) return 'ready'

  return Object.keys(game.opened).length === game.size ** 2 - game.mineCount ? 'won' : 'playing'
}

export function minesAround(game: MinesweeperGame, square: number) {
  return neighboursOf(game, square).filter(neighbour => game.mines.includes(neighbour)).length
}

/**
 * Opens a square, and everything around it when there are no mines near. On a square that is already open
 * it opens the ones around it, once they have as many flags as the number says.
 * @param random Returns a number from 0 up to 1
 */
export function openSquare(game: MinesweeperGame, square: number, random = Math.random): MinesweeperGame {
  if (isOver(game) || game.flags.includes(square)) return game

  const mines = game.mines.length ? game.mines : placeMines(game, square, random)
  const next = { ...game, mines, opened: { ...game.opened } }

  let squares = [square]
  if (square in game.opened) {
    const around = neighboursOf(game, square)
    const flagCount = around.filter(neighbour => game.flags.includes(neighbour)).length
    if (flagCount !== minesAround(game, square)) return game
    squares = around.filter(neighbour => !(neighbour in game.opened) && !game.flags.includes(neighbour))
  }

  next.hits = squares.filter(target => mines.includes(target))
  if (next.hits.length) return next

  for (let step = 0; squares.length; step++) {
    squares.forEach(target => next.opened[target] = step)
    const reached = squares.filter(target => !minesAround(next, target)).flatMap(target => neighboursOf(next, target))
    squares = [...new Set(reached)].filter(target => !(target in next.opened) && !next.flags.includes(target))
  }

  // Only mines are left, so they all get their flags
  if (statusOf(next) === 'won') next.flags = mines

  return next
}

/** Puts a flag on a closed square or takes it away. There are as many flags as mines. */
export function toggleFlag(game: MinesweeperGame, square: number): MinesweeperGame {
  if (isOver(game) || square in game.opened) return game
  if (game.flags.includes(square)) return { ...game, flags: game.flags.filter(flag => flag !== square) }
  if (game.flags.length === game.mineCount) return game

  return { ...game, flags: [...game.flags, square] }
}

function isOver(game: MinesweeperGame) {
  return ['won', 'lost'].includes(statusOf(game))
}

/** Anywhere but on the first opened square and around it, so the game starts with some room. */
function placeMines(game: MinesweeperGame, first: number, random: () => number) {
  const safe = [first, ...neighboursOf(game, first)]
  const free = Array.from({ length: game.size ** 2 }, (_, square) => square).filter(square => !safe.includes(square))

  return Array.from({ length: game.mineCount }, () => free.splice(Math.floor(random() * free.length), 1)[0]!)
}

function neighboursOf({ size }: MinesweeperGame, square: number) {
  const [row, column] = [Math.floor(square / size), square % size]

  return [-1, 0, 1]
    .flatMap(down => [-1, 0, 1].map(right => [row + down, column + right] as const))
    .filter(([y, x]) => y >= 0 && y < size && x >= 0 && x < size)
    .map(([y, x]) => y * size + x)
    .filter(neighbour => neighbour !== square)
}
