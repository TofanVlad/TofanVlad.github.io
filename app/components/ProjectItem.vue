<script setup lang="ts">
const props = defineProps<{ project: Project, number: number }>()

const { locale } = useI18n()
const title = computed(() => props.project.title[locale.value])
const titleId = `project-${props.number}`

// Kept outside the component, because switching language rebuilds the page
const isOpen = useState(`project-${props.project.title.en}`, () => false)

const isLarge = props.project.size === 'large'
// Large projects already show their cover while closed
const screenshots = isLarge ? props.project.images.slice(1) : props.project.images
</script>

<template>
  <!-- A native <details>: it opens without JavaScript, and lazy images inside wait until it does -->
  <details
    class="project group border-t border-white/25"
    :open="isOpen"
    @toggle="isOpen = ($event.target as HTMLDetailsElement).open"
  >
    <summary
      :aria-labelledby="titleId"
      class="group/summary cursor-pointer list-none outline-offset-4 focus-visible:outline-1 focus-visible:outline-white [&::-webkit-details-marker]:hidden"
    >
      <div class="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-6 md:grid-cols-[3rem_1fr_auto_auto] md:gap-x-8">
        <span class="hidden text-sm tracking-widest text-white/60 md:block">{{ String(number).padStart(2, '0') }}</span>
        <h3
          :id="titleId"
          class="leading-none uppercase motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/summary:translate-x-2"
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
        <!-- The + turns into a - when open, and makes half a turn on hover -->
        <span
          aria-hidden="true"
          class="relative col-start-2 row-span-2 row-start-1 size-6 group-hover/summary:scale-125 before:absolute before:top-1/2 before:left-0 before:w-full before:border-t before:border-white after:absolute after:top-0 after:left-1/2 after:h-full after:border-l after:border-white group-open:after:scale-y-0 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover/summary:rotate-180 motion-safe:after:transition-transform motion-safe:after:duration-300 md:col-start-auto md:row-span-1 md:row-start-auto"
        />
      </div>

      <div v-if="isLarge" class="grid gap-x-10 gap-y-8 pb-8 md:pl-20 lg:grid-cols-[3fr_2fr]">
        <img
          v-if="project.images[0]"
          :src="project.images[0]"
          alt=""
          loading="lazy"
          class="aspect-[16/10] w-full border border-white bg-ink object-cover object-top p-2"
        >
        <div class="flex flex-col gap-8">
          <p class="text-lg leading-relaxed md:text-xl md:leading-relaxed">{{ project.description[locale] }}</p>
          <ProjectFacts :project="project" />
          <div class="mt-auto flex flex-wrap items-center justify-between gap-4">
            <ProjectLink :project="project" />
            <span
              v-if="screenshots.length"
              aria-hidden="true"
              class="flex items-center gap-2 text-sm tracking-widest uppercase"
            >
              <span class="group-open:hidden">{{ $t('projects.more') }}</span>
              <span class="hidden group-open:inline">{{ $t('projects.less') }}</span>
              <UIcon
                name="i-custom-arrow-right"
                class="size-5 rotate-90 group-open:-rotate-90 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/summary:translate-y-1"
              />
            </span>
          </div>
        </div>
      </div>
    </summary>

    <div class="flex flex-col gap-10 pb-12 md:pl-20">
      <div v-if="!isLarge" class="grid gap-x-10 gap-y-8 lg:grid-cols-[3fr_2fr]">
        <div>
          <p class="max-w-2xl text-lg leading-relaxed md:text-xl md:leading-relaxed">{{ project.description[locale] }}</p>
          <ProjectLink :project="project" class="mt-6" />
        </div>
        <ProjectFacts :project="project" />
      </div>
      <ProjectScreenshots v-if="screenshots.length" :title="title" :images="screenshots" />
    </div>
  </details>
</template>
