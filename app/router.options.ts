import type { RouterConfig } from '@nuxt/schema'

export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    // First load: the page is prerendered, so the browser itself goes to the hash, or back to
    // where a reload left off
    if (!from.matched.length) return false
    // It's a single page, so a new path only means a new language: stay in place
    if (to.path !== from.path) return false
    if (to.hash) return { el: to.hash }
    return { top: 0 }
  },
}
