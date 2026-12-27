<script setup lang="ts">
const canvas = useTemplateRef('canvas')
const nuxtApp = useNuxtApp()
const cleanups: (() => void)[] = []

onMounted(async () => {
  // Three.js and GSAP stay out of the prerender and out of the first bundle
  const [{ createScene }, { followScroll }] = await Promise.all([
    import('~/three/scene'),
    import('~/three/scroll'),
  ])
  if (!canvas.value) return

  const { measure, stop } = followScroll()
  cleanups.push(stop, nuxtApp.hook('page:finish', measure), createScene(canvas.value))
})

onBeforeUnmount(() => cleanups.forEach(cleanup => cleanup()))
</script>

<template>
  <!-- One canvas behind the whole page: its dots change shape as the page scrolls -->
  <canvas ref="canvas" aria-hidden="true" class="fixed top-0 left-0 -z-10 h-screen w-screen" />
</template>
