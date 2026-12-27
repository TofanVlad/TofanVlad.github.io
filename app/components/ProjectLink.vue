<script setup lang="ts">
defineProps<{ project: Project }>()

const { locale } = useI18n()
</script>

<template>
  <AppLink v-if="project.link" :href="project.link">
    {{ $t(project.type === 'source' ? 'projects.code' : 'projects.visit') }}
    <span class="sr-only">{{ project.title[locale] }}</span>
  </AppLink>
</template>
