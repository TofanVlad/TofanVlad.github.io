# tofanvlad.github.io

Portfolio built with Nuxt 4, Nuxt UI 4, Tailwind CSS 4 and Three.js, generated as a static site for GitHub Pages.

```sh
npm install
npm run dev        # http://localhost:3000, Romanian at /ro/
npm run generate   # static build in .output/public
npm run typecheck
npm test
```

- `app/three` holds the 3D scene behind the page, which only runs in the browser. `scroll.ts` in there ties its changes to the sections as they scroll in.
- `public/models` has web versions of the 3D models, compressed with glTF Transform. Triangle counts shown on the page are in `WorkSection.vue`.
- `content/projects` has one JSON file per project, editable at `/admin` (Sveltia CMS). Sign in with a GitHub access token, or choose "Work with Local Repository" while developing.
- `i18n/locales` holds the English and Romanian texts.
- `cv/cv.html` is the source of the CV in `public`. How to turn it into the PDF is written at its top.
- `.github/workflows/deploy.yml` tests, builds and publishes the site after every change on `main`. In the repository settings, Pages > Source has to be "GitHub Actions".
