/** The game on the page. It is kept outside the component, because switching language rebuilds the page. */
export function useMinesweeper() {
  const level = useState<MinesweeperLevel>('minesweeper-level', () => 'easy')
  const game = useState('minesweeper-game', () => newGame(minesweeperLevels[level.value]))
  const startedAt = useState('minesweeper-started', () => 0)
  const seconds = useState('minesweeper-seconds', () => 0)

  const status = computed(() => statusOf(game.value))

  function updateSeconds() {
    // The display has three digits
    seconds.value = Math.min(999, Math.floor((Date.now() - startedAt.value) / 1000))
  }

  let timer: number | undefined
  onMounted(() => watch(status, (current) => {
    window.clearInterval(timer)
    if (current === 'playing') timer = window.setInterval(updateSeconds, 200)
  }, { immediate: true }))
  onBeforeUnmount(() => window.clearInterval(timer))

  function open(square: number) {
    if (status.value === 'ready') startedAt.value = Date.now()
    if (status.value === 'playing') updateSeconds()
    game.value = openSquare(game.value, square)
  }

  function flag(square: number) {
    game.value = toggleFlag(game.value, square)
  }

  function restart() {
    game.value = newGame(minesweeperLevels[level.value])
    seconds.value = 0
  }

  function setLevel(next: MinesweeperLevel) {
    level.value = next
    restart()
  }

  return { level, game, seconds, status, open, flag, restart, setLevel }
}
