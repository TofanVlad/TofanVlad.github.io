<script setup lang="ts">
const { locale } = useI18n()
</script>

<template>
  <div>
    <HeroSection />

    <!-- Placeholders: they give the nav somewhere to go until each section is built -->
    <main>
      <section id="about" class="min-h-screen border-t border-white p-8 uppercase">
        <h2 class="tracking-widest">+ {{ $t('nav.about') }}</h2>
      </section>
      <section id="projects" class="min-h-screen border-t border-white p-8 uppercase">
        <h2 class="tracking-widest">+ {{ $t('nav.projects') }}</h2>
        <ul class="mt-8 text-2xl">
          <li v-for="project in projects" :key="project.title.en">
            {{ project.title[locale] }}
          </li>
        </ul>
      </section>
      <section id="contacts" class="min-h-screen border-t border-white p-8 uppercase">
        <h2 class="tracking-widest">+ {{ $t('nav.contacts') }}</h2>
      </section>
    </main>
  </div>
</template>
