<script setup lang="ts">
defineProps<{ project: Project }>()

const { locale } = useI18n()
</script>

<template>
  <dl class="flex flex-col gap-4">
    <div>
      <dt class="text-sm tracking-widest text-white/60 uppercase">{{ $t('projects.role') }}</dt>
      <dd class="mt-1 text-lg">{{ project.role[locale] }}</dd>
    </div>
    <div>
      <dt class="text-sm tracking-widest text-white/60 uppercase">{{ $t('projects.technologies') }}</dt>
      <dd class="mt-1 text-lg">{{ project.technologies.join(', ') }}</dd>
    </div>
  </dl>
</template>
