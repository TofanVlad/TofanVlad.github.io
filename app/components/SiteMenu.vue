<script setup lang="ts">
const { isOpen, close } = useMenu()
const today = useToday()

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') close()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Transition
    enter-active-class="transition-all duration-500"
    leave-active-class="transition-all duration-500"
    enter-from-class="-translate-x-full"
    leave-to-class="-translate-x-full"
  >
    <section
      v-if="isOpen"
      id="site-menu"
      class="fixed bottom-0 left-0 z-[100] flex h-[100dvh] w-screen flex-col bg-[#090909] px-4 pt-20 md:hidden"
    >
      <p class="mt-20 text-2xl uppercase">
        {{ $t('header.welcome_1') }} <br>
        {{ $t('header.welcome_2', { year: today.getFullYear() }) }}
      </p>
      <div class="my-auto flex flex-col divide-y-2 divide-gray-200">
        <NuxtLink
          v-for="(link, index) in navLinks"
          :key="link.hash"
          :to="{ hash: link.hash }"
          class="flex gap-2 py-4 uppercase"
          @click="close"
        >
          <span class="text-4xl">{{ $t(link.label) }}</span>
          <span class="text-xs">0{{ index + 1 }}</span>
        </NuxtLink>
      </div>
      <hr class="mt-auto border-gray-200">
      <div class="mb-4 flex items-center justify-between py-2">
        <a href="mailto:tofanvladit@gmail.com">E-MAIL</a>
        <a href="https://www.linkedin.com/in/vlad-tofan-349b70291/">LINKEDIN</a>
        <a href="https://discordapp.com/users/284386100829487106">DISCORD</a>
        <a href="https://github.com/TofanVlad">GITHUB</a>
      </div>
    </section>
  </Transition>
</template>
