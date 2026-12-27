<script setup lang="ts">
const canvas = useTemplateRef('canvas')
let dispose: (() => void) | undefined

onMounted(async () => {
  // Three.js stays out of the prerender and out of the first bundle
  const { createScene } = await import('~/three/scene')
  if (canvas.value) dispose = createScene(canvas.value)
})

onBeforeUnmount(() => dispose?.())
</script>

<template>
  <!-- One canvas behind the whole page: its dots change shape as the page scrolls -->
  <canvas ref="canvas" aria-hidden="true" class="fixed top-0 left-0 -z-10 h-screen w-screen" />
</template>
