<script setup lang="ts">
const { locale, locales } = useI18n()
</script>

<template>
  <div class="relative flex h-max bg-ink/75 outline-1 outline-white">
    <SwitchLocalePathLink
      v-for="{ code, name } in locales"
      :key="code"
      :locale="code"
      :hreflang="code"
      :aria-label="name"
      :aria-current="code === locale ? 'true' : undefined"
      class="z-[5] px-2 py-1 font-medium text-black uppercase mix-blend-difference invert"
    >
      {{ code }}
    </SwitchLocalePathLink>
    <div
      class="absolute top-0 h-full w-1/2 bg-white transition-all"
      :class="locale === 'en' ? 'translate-x-0' : 'translate-x-[calc(100%+1px)]'"
    />
  </div>
</template>
