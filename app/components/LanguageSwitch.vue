<script setup lang="ts">
const { locale, locales } = useI18n()
</script>

<template>
  <div class="flex h-full items-center">
    <template v-for="({ code, name }, index) in locales" :key="code">
      <span v-if="index" aria-hidden="true" class="text-white/40">/</span>
      <SwitchLocalePathLink
        :locale="code"
        :hreflang="code"
        :aria-label="name"
        :aria-current="code === locale ? 'true' : undefined"
        class="flex h-full items-center px-2 text-white/60 uppercase transition-colors duration-300 hover:text-white aria-[current=true]:text-white"
      >
        {{ code }}
      </SwitchLocalePathLink>
    </template>
  </div>
</template>
