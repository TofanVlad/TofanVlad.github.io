<script setup lang="ts">
defineProps<{ href: string }>()
</script>

<template>
  <a
    :href="href"
    target="_blank"
    rel="noopener"
    class="group/link inline-flex items-center gap-2 border-b border-white/30 pb-1 text-sm tracking-widest uppercase transition-colors hover:border-white"
  >
    <span aria-hidden="true" class="motion-safe:transition-transform motion-safe:duration-300 group-hover/link:rotate-90">+</span>
    <slot />
  </a>
</template>
