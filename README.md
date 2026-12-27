# tofanvlad.github.io

Portfolio built with Nuxt 4, Tailwind CSS 4 and Three.js, generated as a static site for GitHub Pages.

```sh
npm install
npm run dev        # http://localhost:3000, Romanian at /ro/
npm run generate   # static build in .output/public
npm run typecheck
npm test
```

- `app/three` holds the 3D scene behind the page, which only runs in the browser. `app/composables/useSceneScroll.ts` ties its changes to the sections as they scroll in.
- `content/projects` has one JSON file per project, editable at `/admin` (Sveltia CMS). Sign in with a GitHub access token, or choose "Work with Local Repository" while developing.
- `i18n/locales` holds the English and Romanian texts.
- `src` is the previous Vite site's code for sections that haven't been rebuilt yet.
