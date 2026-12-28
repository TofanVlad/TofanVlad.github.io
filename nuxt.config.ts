export default defineNuxtConfig({
  compatibilityDate: '2026-12-27',

  modules: ['@nuxt/ui', '@nuxtjs/i18n'],
  css: ['~/assets/css/main.css'],

  // Nuxt UI brings Tailwind. The site has its own font and only a dark look.
  app: {
    head: {
      htmlAttrs: { class: 'dark' },
      link: [
        // Browsers that can't show the SVG use the .ico
        { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
  },
  ui: {
    fonts: false,
    colorMode: false,
    // Styles only for the components in use
    experimental: { componentDetection: true },
  },
  icon: {
    customCollections: [{ prefix: 'custom', dir: './app/assets/icons' }],
    // Icons are part of the build, never fetched from another server
    provider: 'none',
  },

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
