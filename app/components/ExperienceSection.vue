<script setup lang="ts">
const jobs = [
  { id: 'triseidon', name: 'Triseidon', years: '2024 – 2026' },
  { id: 'tweenyone', name: 'TweenyOne', years: '2023 – 2024' },
] as const

const schools = [
  { id: 'utm', years: '2023 – 2028' },
  { id: 'ceef', years: '2019 – 2023' },
] as const

const stack = [
  { id: 'frontend', names: ['Vue', 'Nuxt', 'TypeScript', 'Tailwind CSS', 'Nuxt UI', 'Pinia'] },
  { id: 'scenes', names: ['Three.js', 'GLSL', 'Blender', 'Motion'] },
  { id: 'mobile', names: ['Capacitor'] },
  { id: 'also', names: ['REST API', 'Git', 'SEO', 'Swiper'] },
] as const
</script>

<template>
  <!-- On landscape screens the right side stays free for the tunnel behind the page -->
  <section id="experience" class="mx-auto max-w-[1280px] px-4 pt-32 pb-16 sm:px-8">
    <div class="landscape:max-w-[min(36rem,55%)]">
      <SectionTitle>{{ $t('experience.title') }}</SectionTitle>
      <ol class="mt-8 divide-y divide-white/25 border-y border-white/25">
        <li v-for="{ id, name, years } in jobs" :key="id" class="py-8">
          <p class="text-sm tracking-widest text-white/60">{{ years }}</p>
          <h3 class="mt-3 text-4xl leading-none uppercase md:text-6xl">{{ name }}</h3>
          <p class="mt-3 text-lg">{{ $t('experience.role') }}</p>
          <p class="mt-3 text-lg leading-relaxed text-pretty text-white/70">{{ $t(`experience.jobs.${id}`) }}</p>
        </li>
      </ol>

      <SectionTitle class="mt-24">{{ $t('experience.education') }}</SectionTitle>
      <ol class="mt-8 divide-y divide-white/25 border-y border-white/25">
        <li v-for="{ id, years } in schools" :key="id" class="py-6">
          <p class="text-sm tracking-widest text-white/60">{{ years }}</p>
          <h3 class="mt-2 text-2xl leading-tight">{{ $t(`experience.schools.${id}.name`) }}</h3>
          <p class="mt-2 text-lg leading-relaxed text-white/70">{{ $t(`experience.schools.${id}.subject`) }}</p>
        </li>
      </ol>

      <SectionTitle class="mt-24">{{ $t('experience.stack') }}</SectionTitle>
      <dl class="mt-8 divide-y divide-white/25 border-y border-white/25">
        <div v-for="{ id, names } in stack" :key="id" class="py-6">
          <dt class="text-sm tracking-widest text-white/60 uppercase">{{ $t(`experience.areas.${id}`) }}</dt>
          <dd class="mt-2 text-2xl leading-snug md:text-3xl md:leading-snug">
            <template v-for="(name, index) in names" :key="name">
              <span v-if="index" class="text-white/40"> / </span>
              <span class="whitespace-nowrap">{{ name }}</span>
            </template>
          </dd>
        </div>
        <div class="py-6">
          <dt class="text-sm tracking-widest text-white/60 uppercase">{{ $t('experience.languages') }}</dt>
          <dd class="mt-2 text-lg">{{ $t('experience.languages_value') }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
