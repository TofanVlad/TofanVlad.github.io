import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-27',

  modules: ['@nuxtjs/i18n'],
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },

  // Same as the static preset, plus the .nojekyll file GitHub Pages needs to serve /_nuxt
  nitro: { preset: 'github_pages' },

  i18n: {
    baseUrl: 'https://tofanvlad.github.io',
    strategy: 'prefix_except_default',
    defaultLocale: 'en',
    detectBrowserLanguage: false,
    // GitHub Pages serves ro/index.html at /ro/ and redirects /ro to it
    trailingSlash: true,
    locales: [
      { code: 'en', language: 'en', name: 'English', file: 'en.json' },
      { code: 'ro', language: 'ro', name: 'Română', file: 'ro.json' },
    ],
  },
})
