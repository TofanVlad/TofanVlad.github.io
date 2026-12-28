<script setup lang="ts">
defineProps<{ href: string }>()
</script>

<template>
  <a
    :href="href"
    class="mx-auto cursor-pointer px-4 py-2 text-xl tracking-widest whitespace-nowrap text-available outline-1 transition-all duration-300 select-none hover:bg-available hover:text-ink"
  >
    <slot />
  </a>
</template>
