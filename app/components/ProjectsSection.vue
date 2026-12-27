<template>
  <section id="projects" class="mx-auto max-w-[1280px] px-4 pt-32 pb-16 sm:px-8">
    <SectionTitle>{{ $t('projects.title') }}</SectionTitle>

    <div class="mt-8 border-b border-white/25">
      <ProjectItem
        v-for="(project, index) in projects"
        :key="project.title.en"
        :project="project"
        :number="index + 1"
      />
    </div>
  </section>
</template>
