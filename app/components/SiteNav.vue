<script setup lang="ts">
const { isOpen, toggle } = useMenu()

// See-through over the hero only: further down, page text would show behind the links
const isPastHero = ref(false)
const background = computed(() => isPastHero.value ? 'bg-ink' : 'bg-ink/75')

function onScroll() {
  isPastHero.value = window.scrollY > window.innerHeight / 2
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <nav
    class="fixed top-4 left-1/2 z-[999] flex w-full max-w-[1240px] -translate-x-1/2 items-center justify-between gap-8 px-8"
  >
    <div
      class="relative flex items-center justify-between gap-4 px-2 uppercase outline-1 outline-white transition-colors duration-300 md:w-[650px] md:px-4"
      :class="background"
    >
      <div class="aspect-square w-[45px] md:w-[75px]">
        <img src="/logo-removebg.png" alt="Tofan Vlad" class="h-full w-full object-contain">
      </div>

      <!-- after:inset-0 makes the whole box, logo included, open the menu -->
      <button
        type="button"
        class="cursor-pointer text-lg tracking-widest uppercase after:absolute after:inset-0 md:hidden"
        :aria-expanded="isOpen"
        aria-controls="site-menu"
        @click="toggle"
      >
        {{ $t('nav.menu') }}
      </button>

      <div class="hidden items-center gap-4 md:flex">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.hash"
          :to="{ hash: link.hash }"
          class="relative before:absolute before:bottom-0 before:left-0 before:h-[2px] before:w-0 before:bg-white before:transition-all before:duration-300 hover:before:w-full"
        >
          {{ $t(link.label) }}
        </NuxtLink>
      </div>
    </div>

    <LanguageSwitch class="transition-colors duration-300" :class="background" />
  </nav>
</template>
