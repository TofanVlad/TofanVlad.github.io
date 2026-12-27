<script setup lang="ts">
const canvas = useTemplateRef('canvas')
let dispose: (() => void) | undefined

onMounted(async () => {
  // Three.js stays out of the prerender and out of the first bundle
  const { createHeroScene } = await import('~/three/hero')
  if (canvas.value) dispose = createHeroScene(canvas.value)
})

onBeforeUnmount(() => dispose?.())
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" class="absolute top-0 left-0 h-screen w-screen" />
</template>
