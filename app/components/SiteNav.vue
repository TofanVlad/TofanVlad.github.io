<script setup lang="ts">
const { isOpen, toggle, close } = useMenu()

const isScrolled = ref(false)
const currentHash = ref('#home')

function update() {
  isScrolled.value = window.scrollY > 0

  // The section you are in is the last one whose top has passed the middle of the screen
  const passed = navLinks.filter(({ hash }) => {
    const section = document.querySelector(hash)
    return section && section.getBoundingClientRect().top <= window.innerHeight / 2
  })
  currentHash.value = passed.at(-1)?.hash ?? '#home'
}

let resizeObserver: ResizeObserver | undefined

onMounted(() => {
  window.addEventListener('scroll', update, { passive: true })
  // Runs once right away, then when the page changes height, like when a project opens
  resizeObserver = new ResizeObserver(update)
  resizeObserver.observe(document.body)
})
onUnmounted(() => {
  window.removeEventListener('scroll', update)
  resizeObserver?.disconnect()
})
</script>

<template>
  <!-- See-through at the very top only: further down, page text would show behind the links -->
  <nav
    class="fixed inset-x-0 top-0 z-[999] border-b border-white/25 transition-colors duration-300"
    :class="{ 'bg-ink': isScrolled }"
  >
    <div class="mx-auto flex h-16 max-w-[1280px] items-center gap-3 px-4 text-sm tracking-widest uppercase max-[359px]:gap-2 max-[359px]:tracking-wider sm:px-8 lg:gap-9">
      <NuxtLink
        :to="{ hash: '#home' }"
        :aria-current="undefined"
        class="mr-auto flex h-full items-center gap-2 text-lg whitespace-nowrap max-[359px]:text-base"
        @click="close"
      >
        <span aria-hidden="true">+</span>
        Tofan Vlad
      </NuxtLink>

      <div class="hidden h-full gap-9 lg:flex">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.hash"
          :to="{ hash: link.hash }"
          :aria-current="link.hash === currentHash ? 'true' : undefined"
          class="relative flex h-full min-w-6 items-center justify-center text-white/60 transition-colors duration-300 after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:origin-left after:scale-x-0 after:bg-white hover:text-white hover:after:scale-x-100 aria-[current=true]:text-white aria-[current=true]:after:scale-x-100 motion-safe:after:transition-transform motion-safe:after:duration-300"
        >
          {{ $t(link.label) }}
        </NuxtLink>
      </div>

      <LanguageSwitch class="lg:-mr-2" />

      <button
        type="button"
        class="-mr-4 flex h-full cursor-pointer items-center gap-2 pr-4 pl-1 tracking-widest uppercase lg:hidden"
        :aria-expanded="isOpen"
        aria-controls="site-menu"
        @click="toggle"
      >
        {{ $t('nav.menu') }}
        <!-- The + turns into an x while the menu is open -->
        <span
          aria-hidden="true"
          class="relative size-3 before:absolute before:top-1/2 before:left-0 before:w-full before:border-t before:border-white after:absolute after:top-0 after:left-1/2 after:h-full after:border-l after:border-white motion-safe:transition-transform motion-safe:duration-300"
          :class="{ 'rotate-45': isOpen }"
        />
      </button>
    </div>
  </nav>
</template>
