import * as THREE from 'three'
import { latLonToPosition, longitudeToAzimuth } from './geo'

const GLOBE_RADIUS = 4
const STAR_COUNT = 1000
const STAR_SPREAD = 25
const MAX_PIXEL_RATIO = 2

const MOLDOVA = { latitude: 47, longitude: 28.9 }
// Start with Moldova just left of centre, so its dot crosses the visible side first
const START_ROTATION = -longitudeToAzimuth(MOLDOVA.longitude) - 40 * (Math.PI / 180)

// Radians per 60 Hz frame
const GLOBE_SPEED = 0.001
const STARS_SPEED = -0.0001

/** Starts the hero scene on a canvas and returns a function that tears it down. */
export function createHeroScene(canvas: HTMLCanvasElement): () => void {
  const scene = new THREE.Scene()

  const camera = new THREE.PerspectiveCamera(65)
  camera.position.set(0, 2, 14)
  camera.lookAt(0, 0, 0)

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })

  const loader = new THREE.TextureLoader()
  const globe = createGlobe(loader)
  const stars = createStars(loader)
  scene.add(globe, stars)

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return

    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
    renderer.setSize(width, height, false)
    renderer.render(scene, camera)
  }

  let previousTime: number | undefined

  function tick(time: number) {
    // In 60 Hz frames, so speed doesn't depend on the display; capped to not jump after a pause
    const frames = Math.min((time - (previousTime ?? time)) / (1000 / 60), 6)
    previousTime = time

    globe.rotation.y += GLOBE_SPEED * frames
    stars.rotation.y += STARS_SPEED * frames
    renderer.render(scene, camera)
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)

  // Browsers already pause hidden tabs; this covers scrolling past the hero
  const visibilityObserver = new IntersectionObserver((entries) => {
    const isVisible = entries.at(-1)!.isIntersecting
    previousTime = undefined
    renderer.setAnimationLoop(isVisible ? tick : null)
  })
  visibilityObserver.observe(canvas)

  return () => {
    resizeObserver.disconnect()
    visibilityObserver.disconnect()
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

function createGlobe(loader: THREE.TextureLoader) {
  const globe = new THREE.Points(
    new THREE.SphereGeometry(GLOBE_RADIUS, 96, 96),
    new THREE.PointsMaterial({
      alphaMap: loader.load('/earthspec1k_inverted.jpg'),
      alphaHash: true,
      color: 0xf0f0f0,
      size: 0.02,
      opacity: 0.7,
    }),
  )
  globe.rotation.y = START_ROTATION
  globe.add(createMoldovaDot())

  return globe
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
