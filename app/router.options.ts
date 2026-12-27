import type { RouterConfig } from '@nuxt/schema'

export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    // It's a single page, so a new path only means a new language: stay in place
    if (from.matched.length && to.path !== from.path) return false
    if (to.hash) return { el: to.hash }
    return { top: 0 }
  },
}
