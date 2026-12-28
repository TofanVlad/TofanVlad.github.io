<script setup lang="ts">
const localeHead = useLocaleHead()
const { isOpen } = useMenu()

useHead(() => ({
  title: 'Tofan Vlad - Portfolio',
  ...localeHead.value,
  bodyAttrs: { class: isOpen.value ? 'max-lg:overflow-hidden' : '' },
}))
</script>

<template>
  <!-- Outside the page, so switching language doesn't restart the scene -->
  <SceneCanvas />
  <SiteNav />
  <SiteMenu />
  <NuxtPage />
</template>
