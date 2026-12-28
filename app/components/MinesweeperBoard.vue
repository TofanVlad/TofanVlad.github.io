<script setup lang="ts">
const props = defineProps<{ game: MinesweeperGame, isFlagging: boolean }>()
const emit = defineEmits<{ open: [square: number], flag: [square: number] }>()

const { t } = useI18n()
const board = useTemplateRef('board')

const status = computed(() => statusOf(props.game))
const squares = computed(() => Array.from({ length: props.game.size ** 2 }, (_, index) => {
  const isMine = props.game.mines.includes(index)
  const isFlagged = props.game.flags.includes(index)
  const isOpen = index in props.game.opened
  const isLost = status.value === 'lost'

  return {
    index,
    isOpen,
    count: isOpen ? minesAround(props.game, index) : 0,
    isHit: props.game.hits.includes(index),
    // The end of the game shows where the mines were
    isMine: isLost && isMine && !isFlagged,
    isFlagged,
    isWrongFlag: isLost && isFlagged && !isMine,
  }
}))
type Square = typeof squares.value[number]
const rows = computed(() => Array.from({ length: props.game.size }, (_, row) => (
  squares.value.slice(row * props.game.size, (row + 1) * props.game.size)
)))

// Tab goes to one square only, and the arrow keys move from there
const current = ref(0)
watch(() => props.game.size, () => current.value = 0)

function label({ index, isOpen, count, isMine, isFlagged, isWrongFlag }: Square) {
  const { size } = props.game
  const state = isWrongFlag
    ? t('game.square.wrong')
    : isMine
      ? t('game.square.mine')
      : isFlagged
        ? t('game.square.flag')
        : !isOpen
            ? t('game.square.closed')
            : count ? t('game.square.count', { count }) : t('game.square.empty')

  return t('game.square.label', { row: Math.floor(index / size) + 1, column: index % size + 1, state })
}

function press({ index, isOpen }: Square) {
  if (props.isFlagging && !isOpen) emit('flag', index)
  else emit('open', index)
}

function onKeydown(event: KeyboardEvent, { index }: Square) {
  const { size } = props.game
  const moves: Record<string, number | false> = {
    ArrowUp: index >= size && -size,
    ArrowDown: index < size * (size - 1) && size,
    ArrowLeft: index % size > 0 && -1,
    ArrowRight: index % size < size - 1 && 1,
  }

  if (event.key in moves) {
    event.preventDefault()
    board.value?.querySelectorAll('button')[index + Number(moves[event.key])]?.focus()
  }
  else if (event.key.toLowerCase() === 'f' && !event.ctrlKey && !event.metaKey) {
    emit('flag', index)
  }
}
</script>

<template>
  <!-- Open squares are see-through, so clearing the field uncovers the dots behind the page -->
  <div
    ref="board"
    role="grid"
    :aria-label="$t('game.board', { size: game.size })"
    class="@container touch-manipulation border-t border-l border-white/25 select-none [-webkit-touch-callout:none]"
    @contextmenu.prevent
  >
    <div v-for="(row, y) in rows" :key="y" role="row" class="flex">
      <button
        v-for="square in row"
        :key="square.index"
        type="button"
        role="gridcell"
        :tabindex="square.index === current ? 0 : -1"
        :aria-label="label(square)"
        class="relative flex aspect-square min-w-0 flex-1 items-center justify-center border-r border-b border-white/25 outline-offset-[-3px] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-white motion-safe:transition-colors motion-safe:delay-(--delay) motion-safe:duration-300"
        :class="[
          square.isHit ? 'bg-white text-ink' : square.isOpen ? '' : 'bg-[#2b2b2b]',
          { 'cursor-pointer hover:bg-[#484848] hover:duration-0': !square.isOpen && (status === 'ready' || status === 'playing') },
          square.count === 1 ? 'text-white/60' : square.count === 2 ? 'text-white/80' : square.count > 2 ? 'font-bold' : '',
        ]"
        :style="{
          'fontSize': `${50 / game.size}cqw`,
          '--delay': `${(game.opened[square.index] ?? 0) * 30}ms`,
        }"
        @click="press(square)"
        @contextmenu="emit('flag', square.index)"
        @focus="current = square.index"
        @keydown="onKeydown($event, square)"
      >
        <UIcon v-if="square.isMine" name="i-custom-mine" class="size-[1.3em]" />
        <UIcon v-else-if="square.isFlagged" name="i-custom-flag" class="size-[1.2em]" />
        <template v-else-if="square.count">{{ square.count }}</template>
        <span v-if="square.isWrongFlag" aria-hidden="true" class="absolute h-px w-[1.6em] rotate-45 bg-white" />
      </button>
    </div>
  </div>
</template>
