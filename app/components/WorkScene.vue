<script setup lang="ts">
import { sceneSlots, type SmallSceneName } from '~/three/slots'

const props = defineProps<{ name: SmallSceneName }>()
const canvas = useTemplateRef('canvas')

onMounted(() => sceneSlots.set(props.name, canvas.value!))
onBeforeUnmount(() => {
  // After a language switch the new page's canvas may already be here
  if (sceneSlots.get(props.name) === canvas.value) sceneSlots.delete(props.name)
})
</script>

<template>
  <article>
    <div class="border border-white bg-ink p-2">
      <canvas ref="canvas" aria-hidden="true" class="aspect-square w-full" />
    </div>
    <h3 class="mt-4 text-xl uppercase md:text-2xl">{{ $t(`work.scenes.${name}.title`) }}</h3>
    <p class="mt-2 leading-relaxed text-white/70">{{ $t(`work.scenes.${name}.description`) }}</p>
  </article>
</template>
