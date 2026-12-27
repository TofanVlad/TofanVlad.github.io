<script setup lang="ts">
const contacts = [
  { id: 'email', text: 'tofanvladit@gmail.com', href: 'mailto:tofanvladit@gmail.com' },
  { id: 'phone', text: '+373 79 077 071', href: 'tel:+37379077071' },
  { id: 'telegram', text: '@tofanVlad', href: 'https://t.me/tofanVlad' },
  { id: 'linkedin', text: 'Vlad Tofan', href: 'https://www.linkedin.com/in/vlad-tofan-349b70291/' },
  { id: 'github', text: 'TofanVlad', href: 'https://github.com/TofanVlad' },
] as const
</script>

<template>
  <section
    id="contacts"
    class="mx-auto grid min-h-screen max-w-[1280px] content-center gap-10 px-4 pt-32 pb-16 sm:px-8 landscape:grid-cols-[1.4fr_1fr] landscape:gap-16"
  >
    <div>
      <SectionTitle>{{ $t('nav.contacts') }}</SectionTitle>
      <h3 class="mt-8 text-4xl leading-tight text-balance uppercase md:text-6xl">{{ $t('contacts.title') }}</h3>

      <ul class="mt-10 divide-y divide-white/25 border-y border-white/25">
        <li v-for="{ id, text, href } in contacts" :key="id">
          <a
            :href="href"
            :target="href.startsWith('https') ? '_blank' : undefined"
            rel="noopener"
            class="group/link flex items-center gap-2 py-4"
          >
            <span aria-hidden="true" class="motion-safe:transition-transform motion-safe:duration-300 group-hover/link:rotate-90">+</span>
            <span class="text-sm tracking-widest text-white/60 uppercase transition-colors group-hover/link:text-white">
              {{ $t(`contacts.${id}`) }}
            </span>
            <span class="ml-auto text-lg sm:text-2xl">{{ text }}</span>
          </a>
        </li>
      </ul>

      <!-- Made from cv/cv.html -->
      <AppLink href="/Tofan%20Vlad%20CV.pdf" download class="mt-8">{{ $t('contacts.cv') }}</AppLink>
    </div>

    <!-- Takes colour on hover, like the 3D models -->
    <div class="w-32 border border-white bg-ink p-2 portrait:order-first landscape:w-full landscape:max-w-sm landscape:self-center landscape:justify-self-end">
      <img
        src="/images/vlad-tofan.webp"
        :alt="$t('contacts.photo')"
        width="800"
        height="1067"
        loading="lazy"
        class="h-auto w-full grayscale transition-[filter] duration-500 hover:grayscale-0"
      >
    </div>
  </section>
</template>
