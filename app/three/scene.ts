import * as THREE from 'three'
import { createDots } from './dots'
import { latLonToPosition, longitudeToAzimuth } from './geo'
import { sceneStateAt, scrollProgress, type SceneState } from './progress'
import { createSea, createSky } from './shapes'

const BACKGROUND = new THREE.Color(0x0e0e0e)

const CAMERA_Z = 14
const GLOBE_RADIUS = 4
const GLOBE_SEGMENTS = 96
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

  const dots = createGlobeDots(loader)
  const moldova = createMoldovaDot()
  const stars = createStars(loader)
  scene.add(dots.points, moldova, stars)

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let shown: SceneState | undefined
  let spin = START_ROTATION
  let previousTime: number | undefined

  function show(state: SceneState) {
    dots.setShape(state.shape)
    dots.uniforms.uOpacity.value = state.dotsOpacity
    moldova.material.opacity = state.dotsOpacity * Math.max(0, 1 - state.shape * 4)
    stars.material.opacity = state.starsOpacity
    shown = state
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return

    camera.aspect = width / height
    camera.updateProjectionMatrix()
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
    const isHidden = !state.starsOpacity && shown?.starsOpacity === 0
    const isStill = reducedMotion.matches && !isStale
      && state.shape === shown?.shape
      && state.dotsOpacity === shown.dotsOpacity
      && state.starsOpacity === shown.starsOpacity
    if (isHidden || isStill) return

    if (!reducedMotion.matches) {
      spin = (spin + GLOBE_SPEED * frames) % (Math.PI * 2)
      dots.uniforms.uTime.value = (dots.uniforms.uTime.value + WAVE_SPEED * frames) % (Math.PI * 2)
      stars.rotation.y += STARS_SPEED * frames
    }
    dots.uniforms.uSpin.value = spin
    moldova.rotation.y = spin

    show(state)
    isStale = false
    renderer.render(scene, camera)
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  // Browsers pause this in hidden tabs
  renderer.setAnimationLoop(tick)

  return () => {
    resizeObserver.disconnect()
    renderer.setAnimationLoop(null)
    scene.traverse((object) => {
      if (!(object instanceof THREE.Points)) return
      object.geometry.dispose()
      object.material.map?.dispose()
      object.material.alphaMap?.dispose()
      object.material.dispose()
    })
    renderer.dispose()
  }
}

function createGlobeDots(loader: THREE.TextureLoader) {
  const geometry = new THREE.SphereGeometry(GLOBE_RADIUS, GLOBE_SEGMENTS, GLOBE_SEGMENTS)
  const material = new THREE.PointsMaterial({
    alphaMap: loader.load('/earthspec1k_inverted.jpg'),
    alphaHash: true,
    color: 0xf0f0f0,
    size: 0.02,
    opacity: 0.7,
  })
  // A sphere has a dot at both ends of each row and column
  const side = GLOBE_SEGMENTS + 1

  return createDots(geometry, material, BACKGROUND, [
    createSea(side, side, CAMERA_Z),
    createSky(side * side),
  ])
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
