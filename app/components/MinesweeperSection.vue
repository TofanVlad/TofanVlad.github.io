<script setup lang="ts">
const { level, game, seconds, status, open, flag, restart, setLevel } = useMinesweeper()

const levels = Object.keys(minesweeperLevels) as MinesweeperLevel[]
const isFlagging = ref(false)

const faces = {
  ready: 'i-custom-face-playing',
  playing: 'i-custom-face-playing',
  won: 'i-custom-face-won',
  lost: 'i-custom-face-lost',
}
const digits = (value: number) => String(value).padStart(3, '0')
</script>

<template>
  <section id="game" class="mx-auto max-w-[1280px] px-4 pt-32 pb-16 sm:px-8">
    <SectionTitle>{{ $t('game.title') }}</SectionTitle>

    <div class="mt-8 grid items-center gap-x-8 gap-y-12 landscape:grid-cols-[1fr_1.2fr]">
      <div class="landscape:max-w-md">
        <h3 class="text-4xl leading-none uppercase md:text-6xl">Minesweeper</h3>
        <p class="mt-6 text-lg leading-relaxed text-white/70">{{ $t('game.description') }}</p>
        <p class="mt-4 text-lg leading-relaxed text-white/70 [@media(hover:none)]:hidden">{{ $t('game.how.mouse') }}</p>
        <p class="mt-4 hidden text-lg leading-relaxed text-white/70 [@media(hover:none)]:block">{{ $t('game.how.touch') }}</p>

        <dl class="mt-8 divide-y divide-white/25 border-y border-white/25">
          <div class="flex justify-between gap-4 py-3">
            <dt class="text-sm leading-7 tracking-widest text-white/60 uppercase">{{ $t('work.tools') }}</dt>
            <dd class="text-lg">Vue, TypeScript</dd>
          </div>
          <div class="flex justify-between gap-4 py-3">
            <dt class="text-sm leading-7 tracking-widest text-white/60 uppercase">{{ $t('game.first') }}</dt>
            <dd class="text-lg">2024</dd>
          </div>
        </dl>
        <AppLink href="https://github.com/TofanVlad/Minesweeper" class="mt-6">{{ $t('game.source') }}</AppLink>
      </div>

      <!-- As wide as fits together with its bars on one screen, and on the smallest phones a bit wider than the text -->
      <div class="mx-auto w-full max-w-[max(19rem,min(36rem,calc(100svh-19rem)))] max-[359px]:-mx-2 max-[359px]:w-auto">
        <div class="flex h-14 items-center justify-between border border-b-0 border-white/25 bg-ink px-4 text-2xl">
          <span>
            <span class="sr-only">{{ $t('game.left') }}</span>
            {{ digits(game.mineCount - game.flags.length) }}
          </span>
          <button
            type="button"
            :aria-label="$t('game.restart')"
            class="flex size-11 cursor-pointer items-center justify-center text-white/80 transition-colors duration-300 hover:text-white"
            @click="restart"
          >
            <UIcon :name="faces[status]" class="size-8" />
          </button>
          <span>
            <span class="sr-only">{{ $t('game.time') }}</span>
            {{ digits(seconds) }}
          </span>
        </div>

        <MinesweeperBoard :game="game" :is-flagging="isFlagging" @open="open" @flag="flag" />

        <div class="flex flex-wrap items-center justify-between gap-x-4">
          <div role="group" :aria-label="$t('game.level')" class="-ml-2 flex h-14 items-center text-sm">
            <template v-for="(name, index) in levels" :key="name">
              <span v-if="index" aria-hidden="true" class="text-white/40">/</span>
              <button
                type="button"
                :aria-pressed="name === level"
                class="h-full cursor-pointer px-2 tracking-widest text-white/60 uppercase transition-colors duration-300 hover:text-white aria-pressed:text-white"
                @click="setLevel(name)"
              >
                {{ $t(`game.levels.${name}`) }}
              </button>
            </template>
          </div>

          <button
            type="button"
            :aria-pressed="isFlagging"
            class="hidden h-11 cursor-pointer items-center gap-2 border border-white/25 px-3 text-sm tracking-widest uppercase aria-pressed:bg-white aria-pressed:text-ink [@media(hover:none)]:flex"
            @click="isFlagging = !isFlagging"
          >
            <UIcon name="i-custom-flag" class="size-5" />
            {{ $t('game.flag') }}
          </button>

          <p role="status" class="min-h-7 text-lg [@media(hover:none)]:w-full">
            <template v-if="status === 'won'">{{ $t('game.won', { seconds }) }}</template>
            <template v-else-if="status === 'lost'">{{ $t('game.lost') }}</template>
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
