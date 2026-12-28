import * as THREE from 'three'
import { createDots } from './dots'
import { createGallery } from './gallery'
import { latLonToPosition, longitudeToAzimuth } from './geo'
import type { FillUniforms, Model } from './models'
import { FIRST_MODEL, modelNames, sceneStateAt, scrollProgress, SEA, SECOND_SEA, SKY, TUNNEL, type SceneState } from './progress'
import { createSea, createSky, createTunnel } from './shapes'
import { createStars } from './stars'

const BACKGROUND = new THREE.Color(0x0e0e0e)

const CAMERA_Z = 14
const GLOBE_RADIUS = 4
const GLOBE_SEGMENTS = 96
// A sphere has a dot at both ends of each row and column
const DOTS_PER_SIDE = GLOBE_SEGMENTS + 1
const MAX_PIXEL_RATIO = 2

const MOLDOVA = { latitude: 47, longitude: 28.9 }
// Start with Moldova just left of centre, so its dot crosses the visible side first
const START_ROTATION = -longitudeToAzimuth(MOLDOVA.longitude) - 40 * (Math.PI / 180)

// Radians per 60 Hz frame
const GLOBE_SPEED = 0.001
const STARS_SPEED = -0.0001
/** How far scrolling by one screen turns the stars */
const STARS_PER_SCREEN = -0.06
const WAVE_SPEED = 0.025
const SWAY_SPEED = 0.006
const TUNNEL_SPEED = 0.03
const LIGHT_SPEED = 0.003
/** How far scrolling by one screen flies through the tunnel */
const TUNNEL_PER_SCREEN = 14
/** Radius of the light that shows the constellations, in CSS pixels */
const LIGHT_RADIUS = 320

/** Frames in which a model fills with colour, or loses it */
const FILL_FRAMES = 50
/** How far a model turns to each side */
const SWAY = 35 * (Math.PI / 180)
/** Frames in which the dots reach a model that finished loading after the page got to it */
const CATCH_UP_FRAMES = 60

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

  const fillUniforms: FillUniforms = {
    uFillLevel: { value: 0 },
    uFillLine: { value: 0 },
    uBodyOpacity: { value: 0 },
    uBackground: { value: BACKGROUND },
  }
  const dots = createGlobeDots(loader, fillUniforms.uFillLevel)
  const moldova = createMoldovaDot()
  const stars = createStars(dots.uniforms.uTime, MOLDOVA.longitude)
  // All around the camera, behind everything else
  stars.sky.position.copy(camera.position)
  scene.add(dots.points, moldova, stars.sky)

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const noHover = window.matchMedia('(hover: none)')
  let shown: SceneState & { fill: number } | undefined
  let spin = START_ROTATION
  let previousTime: number | undefined
  let previousScroll = window.scrollY
  /** Where the mouse is, while it is over the page */
  let mouse: THREE.Vector2 | undefined
  const light = new THREE.Vector2()
  let wander = 0

  let models: Model[] = []
  let modelsRequest: Promise<void> | undefined
  let sway = 0
  /** How much of the nearest model has its real surface and colours, from the bottom up */
  let fill = 0
  /** How far the dots are on their way to a model that was late */
  let catchUp = 1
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

      loaded.forEach(({ shape, object }, index) => dots.replaceShape(FIRST_MODEL + index, shape, object.matrix))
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
      const from = Math.min(Math.floor(shape), SKY - 1)
      dots.setShape(from, from + 1, shape - from)
    }
  }

  /** Every model stands on its own stage in the page, and scrolls with it. */
  function placeModels() {
    const { width, height } = canvas.getBoundingClientRect()
    const unitsPerPixel = 2 * Math.tan(camera.fov / 2 * (Math.PI / 180)) * camera.position.length() / height

    models.forEach(({ object }, index) => {
      const stage = stageOf(index)?.getBoundingClientRect()
      if (!stage) return

      const position = new THREE.Vector3(
        stage.left + stage.width / 2 - width / 2,
        height / 2 - stage.top - stage.height / 2,
      ).multiplyScalar(unitsPerPixel).applyQuaternion(camera.quaternion)
      if (!position.equals(object.position)) isStale = true

      object.position.copy(position)
      object.rotation.y = Math.sin(sway) * SWAY
      object.scale.setScalar(stage.width * 0.45 * unitsPerPixel)
    })
  }

  /** The nearest model has colour while the mouse is over it. Without a mouse, that is while it is well on the screen. */
  function isColourWanted(state: SceneState) {
    const stage = stageOf(Math.round(state.shape) - FIRST_MODEL)
    if (!stage) return false
    if (!noHover.matches) return stage.matches(':hover')

    const { top, height } = stage.getBoundingClientRect()
    return top + height / 2 < canvas.clientHeight * 0.6
  }

  function showModel(state: SceneState) {
    const shown = state.settled > 0 ? models[Math.round(state.shape) - FIRST_MODEL] : undefined
    models.forEach(model => model.object.visible = model === shown)

    fillUniforms.uBodyOpacity.value = state.settled
    // Below everything when there is no colour
    fillUniforms.uFillLevel.value = -1000
    if (!shown || !fill) return

    const { position, scale: { y: size } } = shown.object
    const line = 0.012 * size
    fillUniforms.uFillLine.value = line
    // Two line widths past the top, so a full model has no line
    fillUniforms.uFillLevel.value = position.y
      + THREE.MathUtils.lerp(shown.bottom * size, shown.top * size + 2 * line, THREE.MathUtils.smoothstep(fill, 0, 1))
  }

  function followMouse({ pointerType, clientX, clientY }: PointerEvent) {
    if (pointerType !== 'mouse') return
    mouse = new THREE.Vector2(clientX, clientY)
    isStale = true
  }

  function forgetMouse() {
    mouse = undefined
    isStale = true
  }

  /** The light goes after the mouse. Without one it wanders over the page by itself. */
  function moveLight(frames: number) {
    const { clientWidth: width, clientHeight: height } = canvas
    const target = mouse ?? new THREE.Vector2(
      width * (0.5 + 0.4 * Math.sin(wander)),
      height * (0.4 + 0.25 * Math.sin(2 * wander + 1)),
    )
    light.lerp(target, reducedMotion.matches || !shown ? 1 : 1 - 0.94 ** frames)

    const radius = Math.min(LIGHT_RADIUS, width * 0.6)
    stars.uniforms.uLight.value.set(light.x, height - light.y, radius).multiplyScalar(renderer.getPixelRatio())
  }

  /** Always slowly ahead, and with the scroll. From the sea it starts at the same end each time. */
  function flyThroughTunnel(state: SceneState, frames: number, scrolled: number) {
    const { uTravel } = dots.uniforms
    uTravel.value = state.shape > SECOND_SEA ? uTravel.value + TUNNEL_SPEED * frames + TUNNEL_PER_SCREEN * scrolled : 0
  }

  function show(state: SceneState) {
    showDots(state.shape)
    showModel(state)
    dots.uniforms.uOpacity.value = state.dotsOpacity
    moldova.material.opacity = state.dotsOpacity * Math.max(0, 1 - state.shape * 4)
    // Hardly any stars inside the tunnel
    stars.uniforms.uOpacity.value = 1 - 0.9 * Math.max(0, 1 - Math.abs(state.shape - TUNNEL))
    shown = { ...state, fill }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return

    camera.aspect = width / height
    camera.updateProjectionMatrix()

    placeModels()
    // Next to the text on a landscape screen, behind it on a portrait one
    const isLandscape = width > height
    dots.uniforms.uTunnelSlope.value = isLandscape ? 0.45 * Math.tan(camera.fov / 2 * (Math.PI / 180)) * camera.aspect : 0
    dots.uniforms.uTunnelLight.value = isLandscape ? 0.9 : 0.32
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
    stars.uniforms.uPixelRatio.value = renderer.getPixelRatio()
    isStale = true
    renderer.setSize(width, height, false)
    // Resizing clears the canvas. Before the first tick there is nothing to redraw yet.
    if (shown) renderer.render(scene, camera)
  }

  function tick(time: number) {
    // In 60 Hz frames, so speed doesn't depend on the display; capped to not jump after a pause
    const frames = Math.min((time - (previousTime ?? time)) / (1000 / 60), 6)
    previousTime = time

    if (models.length) catchUp = reducedMotion.matches ? 1 : Math.min(1, catchUp + frames / CATCH_UP_FRAMES)
    const state = sceneStateAt(scrollProgress, reducedMotion.matches)
    state.settled = Math.min(state.settled, Math.max(0, 1 - 4 * (1 - catchUp)))
    if (gallery.paint(time / 1000, reducedMotion.matches)) isStale = true
    placeModels()
    const fillStep = reducedMotion.matches ? 1 : frames / FILL_FRAMES
    fill = THREE.MathUtils.clamp(fill + (isColourWanted(state) ? fillStep : -fillStep), 0, state.settled)

    const isUnchanged = state.shape === shown?.shape && state.dotsOpacity === shown.dotsOpacity && fill === shown.fill
    if (reducedMotion.matches && isUnchanged && !isStale) return

    // Once the page starts scrolling, there is still time before the first model
    if (state.shape > 0) modelsRequest ??= requestModels()

    const scrolled = (window.scrollY - previousScroll) / canvas.clientHeight
    previousScroll = window.scrollY
    if (!reducedMotion.matches) {
      spin = (spin + GLOBE_SPEED * frames) % (Math.PI * 2)
      dots.uniforms.uTime.value = (dots.uniforms.uTime.value + WAVE_SPEED * frames) % (Math.PI * 2)
      stars.sky.rotation.y += STARS_SPEED * frames + STARS_PER_SCREEN * scrolled
      wander = (wander + LIGHT_SPEED * frames) % (Math.PI * 2)
      sway = (sway + SWAY_SPEED * frames) % (Math.PI * 2)
      flyThroughTunnel(state, frames, scrolled)
    }
    dots.uniforms.uSpin.value = spin
    moldova.rotation.y = spin
    moveLight(frames)

    show(state)
    isStale = false
    renderer.render(scene, camera)
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  window.addEventListener('pointermove', followMouse, { passive: true })
  document.documentElement.addEventListener('pointerleave', forgetMouse)
  // Browsers pause this in hidden tabs
  renderer.setAnimationLoop(tick)

  return () => {
    isDisposed = true
    resizeObserver.disconnect()
    window.removeEventListener('pointermove', followMouse)
    document.documentElement.removeEventListener('pointerleave', forgetMouse)
    renderer.setAnimationLoop(null)
    gallery.dispose()
    scene.traverse((object) => {
      if (!(object instanceof THREE.Points || object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return
      object.geometry.dispose()
      object.material.map?.dispose()
      object.material.alphaMap?.dispose()
      object.material.dispose()
    })
    scene.environment?.dispose()
    renderer.dispose()
  }
}

/** The element over which a model is drawn. Looked up each time, because switching language replaces the page. */
function stageOf(index: number) {
  return document.getElementById(`stage-${modelNames[index]}`)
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
    createTunnel(DOTS_PER_SIDE, DOTS_PER_SIDE),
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
