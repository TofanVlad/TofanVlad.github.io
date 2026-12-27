<script setup lang="ts">
const props = defineProps<{ project: Project, number: number }>()

const { locale } = useI18n()
const title = computed(() => props.project.title[locale.value])

// Kept outside the component, because switching language rebuilds the page
const isOpen = useState(`project-${props.project.title.en}`, () => false)

const isLarge = props.project.size === 'large'
// Large projects already show their cover while closed
const gallery = isLarge ? props.project.images.slice(1) : props.project.images
</script>

<template>
  <!-- A native <details>: it opens without JavaScript, and lazy images inside wait until it does -->
  <details
    class="project group border-t border-white/25"
    :open="isOpen"
    @toggle="isOpen = ($event.target as HTMLDetailsElement).open"
  >
    <summary
      class="cursor-pointer list-none outline-offset-4 focus-visible:outline-1 focus-visible:outline-white [&::-webkit-details-marker]:hidden"
    >
      <div class="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-6 md:grid-cols-[3rem_1fr_auto_auto] md:gap-x-8">
        <span class="hidden text-sm tracking-widest text-white/60 md:block">{{ String(number).padStart(2, '0') }}</span>
        <h3
          class="leading-none uppercase motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:translate-x-2"
          :class="isLarge ? 'text-4xl md:text-6xl' : 'text-3xl md:text-4xl'"
        >
          {{ title }}
        </h3>
        <p class="col-start-1 flex items-center gap-4 text-sm tracking-widest uppercase md:col-start-auto">
          <span class="text-white/60">{{ project.year }}</span>
          <span v-if="project.type === 'live'" class="flex items-center gap-2 text-available">
            <span aria-hidden="true" class="size-1.5 rounded-full bg-available" />
            {{ $t('projects.type.live') }}
          </span>
          <span v-else class="text-white/60">{{ $t(`projects.type.${project.type}`) }}</span>
        </p>
        <!-- The + turns into a - when open -->
        <span
          aria-hidden="true"
          class="relative col-start-2 row-span-2 row-start-1 size-6 before:absolute before:top-1/2 before:left-0 before:h-px before:w-full before:bg-white after:absolute after:top-0 after:left-1/2 after:h-full after:w-px after:bg-white group-open:after:scale-y-0 motion-safe:after:transition-transform motion-safe:after:duration-300 md:col-start-auto md:row-span-1 md:row-start-auto"
        />
      </div>

      <!-- Below the name, so it's clear what the picture belongs to and that a click opens the project -->
      <img
        v-if="isLarge && project.images[0]"
        :src="project.images[0]"
        alt=""
        loading="lazy"
        class="mb-8 aspect-[16/10] w-full max-w-2xl border border-white bg-ink object-cover object-top p-2 md:ml-20 md:w-[calc(100%-5rem)]"
      >
    </summary>

    <div class="pb-12">
      <div class="grid gap-x-16 gap-y-8 md:pl-20 lg:grid-cols-[3fr_2fr]">
        <div>
          <p class="max-w-2xl text-lg leading-relaxed md:text-xl md:leading-relaxed">
            {{ project.description[locale] }}
          </p>
          <AppLink v-if="project.link" :href="project.link" class="mt-6">
            {{ $t(project.type === 'source' ? 'projects.code' : 'projects.visit') }}
            <span class="sr-only">{{ title }}</span>
          </AppLink>
        </div>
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
      </div>

      <!-- One height for all, so desktop and phone screenshots sit together. On phones it runs to the screen edge, with the next image showing. -->
      <div
        v-if="gallery.length"
        role="region"
        tabindex="0"
        :aria-label="$t('projects.screenshots', { title })"
        class="-mx-4 mt-10 flex gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 md:ml-20 [scrollbar-color:rgb(255_255_255/0.4)_transparent] [scrollbar-width:thin] focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-white"
      >
        <img
          v-for="(image, index) in gallery"
          :key="image"
          :src="image"
          :alt="$t('projects.screenshot', { title, number: index + 1 })"
          loading="lazy"
          class="h-[clamp(190px,30vw,320px)] w-auto max-w-none border border-white bg-ink p-2"
        >
      </div>
    </div>
  </details>
</template>
