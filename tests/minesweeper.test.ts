import assert from 'node:assert/strict'
import { test } from 'node:test'
import { minesAround, minesweeperLevels, newGame, openSquare, statusOf, toggleFlag, type MinesweeperGame } from '../app/utils/minesweeper.ts'

/** Draws a board with * for mines; everything is still closed. */
function gameFrom(...rows: string[]): MinesweeperGame {
  const mines = [...rows.join('')].flatMap((square, index) => square === '*' ? [index] : [])

  return { ...newGame({ size: rows.length, mineCount: mines.length }), mines }
}

const opened = (game: MinesweeperGame) => Object.keys(game.opened).map(Number)

test('the first square opens some room on every level, wherever it is', () => {
  for (const level of Object.values(minesweeperLevels)) {
    for (let square = 0; square < level.size ** 2; square++) {
      const game = openSquare(newGame(level), square)
      assert.equal(new Set(game.mines).size, level.mineCount)
      assert.ok(game.mines.every(mine => mine >= 0 && mine < level.size ** 2))
      assert.equal(minesAround(game, square), 0)
      assert.ok(opened(game).length >= 4)
      assert.ok(!opened(game).some(index => game.mines.includes(index)))
    }
  }
})

test('mines can end up on every square that is allowed', () => {
  const level = { size: 5, mineCount: 3 }
  const mines = new Set(Array.from({ length: 500 }, () => openSquare(newGame(level), 0).mines).flat())
  assert.deepEqual([...mines].sort((a, b) => a - b), [2, 3, 4, 7, 8, 9, ...Array.from({ length: 15 }, (_, index) => index + 10)])
})

test('numbers count the mines around a square, also at the edges', () => {
  const game = gameFrom('*..', '..*', '*..')
  assert.deepEqual([1, 2, 3, 4, 7, 8].map(square => minesAround(game, square)), [2, 1, 2, 3, 2, 1])
})

test('an empty square opens everything up to the numbers, step by step, but not flags', () => {
  const board = ['....', '....', '....', '...*']
  const game = openSquare(gameFrom(...board), 0)
  assert.equal(statusOf(game), 'won')
  assert.deepEqual([0, 5, 10, 14].map(square => game.opened[square]), [0, 1, 2, 3])

  const flagged = openSquare(toggleFlag(gameFrom(...board), 2), 0)
  assert.equal(2 in flagged.opened, false)
  assert.equal(statusOf(flagged), 'playing')
})

test('opening a mine ends the game', () => {
  const lost = openSquare(gameFrom('*..', '...', '..*'), 8)
  assert.equal(statusOf(lost), 'lost')
  assert.deepEqual(lost.hits, [8])
  assert.equal(openSquare(lost, 1), lost)
  assert.equal(toggleFlag(lost, 1), lost)
})

test('the game is won when only mines are closed, with or without flags', () => {
  let game = gameFrom('*..', '...', '..*')
  for (const square of [1, 3, 4, 5, 7, 2]) game = openSquare(game, square)
  assert.equal(statusOf(game), 'playing')
  assert.equal(statusOf(openSquare(game, 6)), 'won')
  const won = openSquare(toggleFlag(game, 0), 6)
  assert.equal(statusOf(won), 'won')
  assert.deepEqual(won.flags, won.mines)
})

test('flags protect a square, can be taken away, and run out', () => {
  let game = toggleFlag(gameFrom('*..', '...', '..*'), 0)
  assert.equal(openSquare(game, 0), game)

  game = toggleFlag(game, 1)
  assert.equal(toggleFlag(game, 2), game)
  assert.deepEqual(toggleFlag(game, 0).flags, [1])

  const playing = openSquare(gameFrom('*..', '...', '..*'), 4)
  assert.equal(toggleFlag(playing, 4), playing)
})

test('an open number opens the squares around it once it has its flags', () => {
  const game = openSquare(gameFrom('*..', '...', '...'), 4)
  assert.equal(openSquare(game, 4), game)

  const right = openSquare(toggleFlag(game, 0), 4)
  assert.equal(statusOf(right), 'won')

  const wrong = openSquare(toggleFlag(game, 1), 4)
  assert.equal(statusOf(wrong), 'lost')
  assert.deepEqual(wrong.hits, [0])
})
