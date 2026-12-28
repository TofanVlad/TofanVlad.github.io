<script setup lang="ts">
defineProps<{ title: string, images: string[] }>()

const { t } = useI18n()
const previous = computed(() => ({ 'icon': 'i-custom-arrow-left', 'aria-label': t('projects.previous') }))
const next = computed(() => ({ 'icon': 'i-custom-arrow-right', 'aria-label': t('projects.next') }))

const arrowClass = 'static translate-y-0 rounded-none bg-ink p-2 text-white ring-1 ring-white transition-colors duration-300 enabled:hover:bg-white enabled:hover:text-ink disabled:bg-ink disabled:opacity-30'
</script>

<template>
  <!-- On phones the images run to the screen's edges, and the next one always shows -->
  <UCarousel
    v-slot="{ item, index }"
    :items="images"
    align="start"
    arrows
    wheel-gestures
    :prev="previous"
    :next="next"
    :breakpoints="{ '(prefers-reduced-motion: reduce)': { duration: 0 } }"
    :aria-label="$t('projects.screenshots', { title })"
    class="focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-white"
    :ui="{
      // The spare pixel on larger screens keeps rounding from cutting off the first border
      viewport: '-mx-4 cursor-grab px-4 active:cursor-grabbing sm:-mx-px sm:px-px',
      item: 'basis-auto',
      // Nothing to click when every image already fits
      arrows: 'mt-4 flex justify-end gap-2 not-has-enabled:hidden',
      prev: arrowClass,
      next: arrowClass,
    }"
  >
    <!-- One height for all, so desktop and phone screenshots sit together -->
    <img
      :src="item"
      :alt="$t('projects.screenshot', { title, number: index + 1 })"
      loading="lazy"
      class="h-[clamp(190px,30vw,320px)] w-auto max-w-none border border-white bg-ink p-2 select-none"
    >
  </UCarousel>
</template>
