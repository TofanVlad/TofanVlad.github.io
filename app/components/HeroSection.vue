<script setup lang="ts">
const today = useToday()
</script>

<template>
  <header id="home" class="mx-auto min-h-screen max-w-[1280px] px-2 lg:px-0">
    <div class="pointer-events-none relative h-screen w-full">
      <div
        class="absolute top-[12%] flex w-full -translate-y-[12%] flex-col-reverse justify-between px-8 sm:top-[20%] sm:-translate-y-[20%] sm:flex-row md:top-1/4 md:-translate-y-1/4"
      >
        <p class="text-2xl font-light tracking-wide">
          TOFAN VLAD <br>
          {{ $t('header.based') }}
        </p>
        <p class="text-right text-base font-light tracking-widest sm:text-2xl sm:tracking-wide">
          {{ $t('header.welcome_1') }} <br>
          {{ $t('header.welcome_2', { year: today.getFullYear() }) }}
        </p>
      </div>
      <h1
        class="absolute top-1/2 left-1/2 w-max -translate-x-1/2 -translate-y-1/2 bg-ink/75 px-8 py-2 text-center text-[6.2vw] tracking-widest outline-1 outline-white sm:text-start sm:text-4xl md:bg-ink/50 md:text-5xl lg:text-[60px]"
      >
        FRONTEND DEVELOPER
      </h1>
    </div>
    <!-- Placed against the viewport, not the header: on phones 100vh runs under the browser bar -->
    <div class="absolute bottom-4 left-1/2 w-full -translate-x-1/2 px-8 text-center">
      <AppButton href="#contacts">
        {{ $t('header.button') }}
      </AppButton>
      <h2 class="mx-auto mt-8 text-3xl">
        {{ $t('header.specialize') }}
      </h2>
    </div>
  </header>
</template>
