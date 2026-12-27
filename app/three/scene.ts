import * as THREE from 'three'
import { createDots } from './dots'
import { createGallery } from './gallery'
import { latLonToPosition, longitudeToAzimuth } from './geo'
import type { FillUniforms, Model } from './models'
import { FIRST_MODEL, modelNames, sceneStateAt, scrollProgress, SEA, SECOND_SEA, type SceneState } from './progress'
import { createSea, createSky } from './shapes'

const BACKGROUND = new THREE.Color(0x0e0e0e)

const CAMERA_Z = 14
const GLOBE_RADIUS = 4
const GLOBE_SEGMENTS = 96
// A sphere has a dot at both ends of each row and column
const DOTS_PER_SIDE = GLOBE_SEGMENTS + 1
const SHAPE_COUNT = SECOND_SEA + 2
const STAR_COUNT = 1000
const STAR_SPREAD = 25
const MAX_PIXEL_RATIO = 2

const MOLDOVA = { latitude: 47, longitude: 28.9 }
// Start with Moldova just left of centre, so its dot crosses the visible side first
const START_ROTATION = -longitudeToAzimuth(MOLDOVA.longitude) - 40 * (Math.PI / 180)

// Radians per 60 Hz frame
const GLOBE_SPEED = 0.001
const STARS_SPEED = -0.0001
const WAVE_SPEED = 0.025
const SWAY_SPEED = 0.006

/** How far a model turns to each side */
const SWAY = 35 * (Math.PI / 180)
/** Frames in which the dots reach a model that finished loading after the page got to it */
const CATCH_UP_FRAMES = 60
/** Height of the menu bar, in pixels */
const MENU_HEIGHT = 64

/** Starts the scene on a canvas and returns a function that tears it down. */
export function createScene(canvas: HTMLCanvasElement): () => void {
  const scene = new THREE.Scene()

  const camera = new THREE.PerspectiveCamera(65)
  camera.position.set(0, 2, CAMERA_Z)
  camera.lookAt(0, 0, 0)

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })

  // Without motion a frame is only drawn when something changed, like a texture that finished loading
  let isStale = true
  const loader = new THREE.TextureLoader(new THREE.LoadingManager(() => {
    isStale = true
  }))

  const fillUniforms: FillUniforms = { uFillLevel: { value: 0 }, uFillLine: { value: 0 } }
  const dots = createGlobeDots(loader, fillUniforms.uFillLevel)
  const moldova = createMoldovaDot()
  const stars = createStars(loader)
  scene.add(dots.points, moldova, stars)

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let shown: SceneState | undefined
  let spin = START_ROTATION
  let previousTime: number | undefined

  // Same place for every model, so one turns into the next where it stands
  const stand = new THREE.Object3D()
  let models: Model[] = []
  let modelsRequest: Promise<void> | undefined
  let sway = 0
  // For a model that was late: from 0 to 1 the dots travel to it, from 1 to 2 it may fill
  let catchUp = 2
  let isDisposed = false

  async function requestModels() {
    try {
      const { loadModels } = await import('./models')
      const loaded = await loadModels(renderer, scene, fillUniforms, DOTS_PER_SIDE)
      if (isDisposed) return
      // Prepares the materials now, so the first model doesn't make the page stutter
      loaded.forEach(({ object }) => object.visible = true)
      await renderer.compileAsync(scene, camera)
      loaded.forEach(({ object }) => object.visible = false)

      loaded.forEach(({ shape }, index) => dots.replaceShape(FIRST_MODEL + index, shape))
      models = loaded
      catchUp = 0
      isStale = true
    }
    catch (error) {
      // Without the models the sea stays behind their texts
      console.error(error)
    }
  }

  // The small scenes reflect the same room as the models
  const gallery = createGallery(renderer, async () => {
    await (modelsRequest ??= requestModels())

    return scene.environment
  })

  function showDots(shape: number) {
    const isAmongModels = shape > SEA && shape < SECOND_SEA
    if (isAmongModels && !models.length) {
      dots.setShape(SEA, FIRST_MODEL, 0)
    }
    else if (isAmongModels && catchUp < 1) {
      dots.setShape(SEA, Math.round(shape), catchUp)
    }
    else {
      const from = Math.min(Math.floor(shape), SHAPE_COUNT - 2)
      dots.setShape(from, from + 1, shape - from)
    }
  }

  function showModel(state: SceneState) {
    const fill = Math.min(state.fill, catchUp - 1)
    const shown = fill > 0 ? models[Math.round(state.shape) - FIRST_MODEL] : undefined
    models.forEach(model => model.object.visible = model === shown)

    stand.rotation.y = Math.sin(sway) * SWAY
    stand.updateMatrix()
    dots.uniforms.uModel.value.copy(stand.matrix)

    // Below everything when there is no model
    fillUniforms.uFillLevel.value = -1000
    if (!shown) return

    shown.object.position.copy(stand.position)
    shown.object.rotation.copy(stand.rotation)
    shown.object.scale.copy(stand.scale)

    const size = stand.scale.y
    const line = 0.012 * size
    fillUniforms.uFillLine.value = line
    // Two line widths past the top, so a full model has no line
    fillUniforms.uFillLevel.value = stand.position.y
      + THREE.MathUtils.lerp(shown.bottom * size, shown.top * size + 2 * line, fill)
  }

  function show(state: SceneState) {
    showDots(state.shape)
    showModel(state)
    dots.uniforms.uOpacity.value = state.dotsOpacity
    moldova.material.opacity = state.dotsOpacity * Math.max(0, 1 - state.shape * 4)
    shown = state
  }

  /** Beside the text on a landscape screen, and between the menu bar and the text on a portrait one. */
  function placeModels() {
    const { clientWidth: width, clientHeight: height } = canvas
    const unitsPerPixel = 2 * Math.tan(camera.fov / 2 * (Math.PI / 180)) * camera.position.length() / height

    if (width > height) {
      stand.position.set(width * 0.2 * unitsPerPixel, -MENU_HEIGHT / 2 * unitsPerPixel, 0)
      stand.scale.setScalar(Math.min(width * 0.2, (height - MENU_HEIGHT) * 0.38) * unitsPerPixel)
      return
    }

    const texts = [...document.querySelectorAll<HTMLElement>('[data-model-text]')]
    const textTop = Math.min(height, ...texts.map(text => text.offsetTop))
    const room = textTop - MENU_HEIGHT
    stand.position.set(0, (height / 2 - MENU_HEIGHT - room / 2) * unitsPerPixel, 0)
    stand.scale.setScalar(Math.min(width * 0.42, room * 0.45) * unitsPerPixel)
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return

    camera.aspect = width / height
    camera.updateProjectionMatrix()

    placeModels()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
    renderer.setSize(width, height, false)
    // Resizing clears the canvas. Before the first tick there is nothing to redraw yet.
    if (shown) renderer.render(scene, camera)
  }

  function tick(time: number) {
    // In 60 Hz frames, so speed doesn't depend on the display; capped to not jump after a pause
    const frames = Math.min((time - (previousTime ?? time)) / (1000 / 60), 6)
    previousTime = time

    const state = sceneStateAt(scrollProgress, reducedMotion.matches)
    if (gallery.paint(time / 1000, reducedMotion.matches)) isStale = true
    const isUnchanged = state.shape === shown?.shape && state.dotsOpacity === shown.dotsOpacity && state.fill === shown.fill
    if (reducedMotion.matches && isUnchanged && !isStale) return

    // Once the page starts scrolling, there is still time before the first model
    if (state.shape > 0) modelsRequest ??= requestModels()
    if (models.length) catchUp = reducedMotion.matches ? 2 : Math.min(2, catchUp + frames / CATCH_UP_FRAMES)

    if (!reducedMotion.matches) {
      spin = (spin + GLOBE_SPEED * frames) % (Math.PI * 2)
      dots.uniforms.uTime.value = (dots.uniforms.uTime.value + WAVE_SPEED * frames) % (Math.PI * 2)
      stars.rotation.y += STARS_SPEED * frames
      sway = (sway + SWAY_SPEED * frames) % (Math.PI * 2)
      models.forEach(({ object, mixer }) => object.visible && mixer.update(frames / 60 / 2))
    }
    dots.uniforms.uSpin.value = spin
    moldova.rotation.y = spin

    show(state)
    isStale = false
    renderer.render(scene, camera)
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  // The texts take more or less room when the language changes
  const textObserver = new ResizeObserver(placeModels)
  textObserver.observe(document.body)
  // Browsers pause this in hidden tabs
  renderer.setAnimationLoop(tick)

  return () => {
    isDisposed = true
    resizeObserver.disconnect()
    textObserver.disconnect()
    renderer.setAnimationLoop(null)
    gallery.dispose()
    scene.traverse((object) => {
      if (!(object instanceof THREE.Points || object instanceof THREE.Mesh)) return
      object.geometry.dispose()
      object.material.map?.dispose()
      object.material.alphaMap?.dispose()
      object.material.dispose()
    })
    scene.environment?.dispose()
    renderer.dispose()
  }
}

function createGlobeDots(loader: THREE.TextureLoader, fillLevel: THREE.IUniform<number>) {
  const geometry = new THREE.SphereGeometry(GLOBE_RADIUS, GLOBE_SEGMENTS, GLOBE_SEGMENTS)
  const material = new THREE.PointsMaterial({
    alphaMap: loader.load('/earthspec1k_inverted.jpg'),
    alphaHash: true,
    color: 0xf0f0f0,
    size: 0.02,
    opacity: 0.7,
  })
  const sea = createSea(DOTS_PER_SIDE, DOTS_PER_SIDE, CAMERA_Z)

  return createDots(geometry, material, BACKGROUND, [
    sea,
    // The models take their places when they have loaded
    ...modelNames.map(() => sea),
    sea,
    createSky(DOTS_PER_SIDE ** 2),
  ], fillLevel)
}

/** A green dot that fades out while Moldova is on the far side of the globe. */
function createMoldovaDot() {
  const position = latLonToPosition(MOLDOVA.latitude, MOLDOVA.longitude, GLOBE_RADIUS)

  const material = new THREE.PointsMaterial({
    color: 0x22c55e,
    size: 0.16,
    transparent: true,
    depthTest: false,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying float vFacing;\nvoid main() {')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        // On a sphere centred on the origin, a point's position is also its normal
        vFacing = dot( normalize( normalMatrix * position ), normalize( - mvPosition.xyz ) );`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying float vFacing;\nvoid main() {')
      .replace(
        '#include <map_particle_fragment>',
        `float radius = length( gl_PointCoord - 0.5 );
        diffuseColor.a *= smoothstep( 0.5, 0.4, radius ) * smoothstep( 0.0, 0.2, vFacing );`,
      )
  }

  const dot = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3)),
    material,
  )
  dot.renderOrder = 1

  return dot
}

function createStars(loader: THREE.TextureLoader) {
  const positions = Float32Array.from(
    { length: STAR_COUNT * 3 },
    () => (Math.random() - 0.5) * STAR_SPREAD,
  )

  return new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3)),
    new THREE.PointsMaterial({
      size: 0.05,
      map: loader.load('/star.png'),
      transparent: true,
    }),
  )
}
