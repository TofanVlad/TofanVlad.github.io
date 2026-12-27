<script setup lang="ts">
import { sceneSlots, type SmallSceneName } from '~/three/slots'

/** Models made by others. Their licences ask for these credits, also in public/licenses/models.txt. */
const credits: Partial<Record<SmallSceneName, Record<'model' | 'author' | 'license', { name: string, url: string }>>> = {
  horse: {
    model: {
      name: 'Low poly western horse',
      url: 'https://sketchfab.com/3d-models/low-poly-western-horse-0995712a05a64d5b9b41ba3bda9da63a',
    },
    author: { name: 'Natural History Museum of Los Angeles County', url: 'https://sketchfab.com/NHMLA' },
    license: { name: 'CC BY-NC-SA 4.0', url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' },
  },
  boat: {
    model: {
      name: 'Low Poly Boat',
      url: 'https://sketchfab.com/3d-models/low-poly-boat-21df7f234e2e4a139e0b06632083c937',
    },
    author: { name: 'eucalyp555', url: 'https://sketchfab.com/eucalyp555' },
    license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  },
}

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
    <i18n-t v-if="credits[name]" keypath="work.credit" tag="p" scope="global" class="mt-2 text-sm leading-relaxed text-white/60">
      <template v-for="({ name: text, url }, part) in credits[name]" :key="part" #[part]>
        <a
          :href="url"
          target="_blank"
          rel="noopener"
          class="underline decoration-white/30 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
        >{{ text }}</a>
      </template>
    </i18n-t>
  </article>
</template>
