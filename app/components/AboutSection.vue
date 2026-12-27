<script setup lang="ts">
const today = useToday()
const age = computed(() => ageOn(today.value))
</script>

<template>
  <section id="about" class="mx-auto max-w-[1280px] px-4 pt-32 pb-16 sm:px-8 md:pt-40">
    <SectionTitle>{{ $t('about.title') }}</SectionTitle>

    <p class="mt-8 max-w-4xl text-2xl text-balance leading-snug font-light sm:text-3xl lg:text-[40px]">
      {{ $t('about.intro', { age }) }}
    </p>

    <div class="mt-16 grid gap-x-16 gap-y-12 lg:grid-cols-2">
      <p class="max-w-xl text-lg leading-relaxed text-white/70">
        {{ $t('about.background') }}
      </p>

      <dl class="divide-y divide-white/25 border-y border-white/25">
        <div class="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt class="text-sm leading-7 tracking-widest text-white/60 uppercase">{{ $t('about.based') }}</dt>
          <dd class="text-lg">{{ $t('about.based_value') }}</dd>
        </div>
        <div class="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt class="text-sm leading-7 tracking-widest text-white/60 uppercase">{{ $t('about.studying') }}</dt>
          <dd class="text-lg">{{ $t('about.studying_value') }}</dd>
        </div>
        <div class="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt class="text-sm leading-7 tracking-widest text-white/60 uppercase">{{ $t('about.status') }}</dt>
          <dd class="flex items-center gap-2 text-lg text-available">
            <span aria-hidden="true" class="size-2 rounded-full bg-available" />
            {{ $t('about.status_value') }}
          </dd>
        </div>
      </dl>
    </div>
  </section>
</template>
