<template>
  <div>
    <HeroSection />

    <main>
      <AboutSection />
      <ProjectsSection />
      <WorkSection />
      <MinesweeperSection />
      <ExperienceSection />

      <!-- Placeholder: gives the nav somewhere to go until the section is built -->
      <section id="contacts" class="mx-auto min-h-screen max-w-[1280px] px-4 pt-32 sm:px-8">
        <SectionTitle>{{ $t('nav.contacts') }}</SectionTitle>
      </section>
    </main>
  </div>
</template>
