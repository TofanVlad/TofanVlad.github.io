<script setup lang="ts">
import { modelNames } from '~/three/progress'
import { smallSceneNames } from '~/three/slots'

const { locale } = useI18n()

// Triangles as they are in public/models
const facts = {
  onedev: { type: 'logo', triangles: 5400 },
  cart: { type: 'client', triangles: 3068 },
  atv: { type: 'client', triangles: 48247 },
} as const
</script>

<template>
  <section id="work" class="pt-32">
    <div class="mx-auto max-w-[1280px] px-4 sm:px-8">
      <SectionTitle>{{ $t('work.title') }}</SectionTitle>
    </div>

    <article
      v-for="(name, index) in modelNames"
      :key="name"
      class="mx-auto grid min-h-svh max-w-[1280px] content-center items-center gap-8 px-4 py-16 sm:px-8 landscape:grid-cols-[1fr_1.2fr]"
    >
      <div class="w-full landscape:max-w-md portrait:bg-ink/80">
        <p class="text-sm tracking-widest text-white/60">{{ String(index + 1).padStart(2, '0') }}</p>
        <h3 class="mt-2 text-4xl leading-none uppercase md:text-6xl">{{ $t(`work.models.${name}.title`) }}</h3>
        <p class="mt-6 text-lg leading-relaxed text-white/70">{{ $t(`work.models.${name}.description`) }}</p>

        <dl class="mt-8 divide-y divide-white/25 border-y border-white/25">
          <div class="flex justify-between gap-4 py-3">
            <dt class="text-sm leading-7 tracking-widest text-white/60 uppercase">{{ $t('work.type') }}</dt>
            <dd class="text-lg">{{ $t(`work.${facts[name].type}`) }}</dd>
          </div>
          <div class="flex justify-between gap-4 py-3">
            <dt class="text-sm leading-7 tracking-widest text-white/60 uppercase">{{ $t('work.tools') }}</dt>
            <dd class="text-lg">Blender, Three.js</dd>
          </div>
          <div class="flex justify-between gap-4 py-3">
            <dt class="text-sm leading-7 tracking-widest text-white/60 uppercase">{{ $t('work.triangles') }}</dt>
            <dd class="text-lg">{{ facts[name].triangles.toLocaleString(locale) }}</dd>
          </div>
        </dl>
      </div>

      <!-- The scene draws the model here, on the canvas behind the page -->
      <div
        :id="`stage-${name}`"
        aria-hidden="true"
        class="group relative order-first mx-auto aspect-square w-[min(100%,75svh)] landscape:order-none"
      >
        <p class="absolute inset-x-0 bottom-0 text-center text-sm tracking-widest text-white/60 uppercase transition-opacity group-hover:opacity-0 [@media(hover:none)]:hidden">
          + {{ $t('work.hover') }}
        </p>
      </div>
    </article>

    <div id="work-more" class="mx-auto max-w-[1280px] px-4 pt-32 pb-16 sm:px-8">
      <SectionTitle>{{ $t('work.more') }}</SectionTitle>
      <div class="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
        <WorkScene v-for="name in smallSceneNames" :key="name" :name="name" />
      </div>
    </div>
  </section>
</template>
