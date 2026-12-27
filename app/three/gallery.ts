import * as THREE from 'three'
import { sceneSlots } from './slots'
import type { SmallScene, loadSmallScenes } from './smallScenes'

/** What the scenes show when nothing should move, in seconds from their start */
const STILL_TIME = 7

/**
 * Draws the small scenes in a corner of the main canvas and copies each one to its place on the page.
 * That way they share one WebGL context, and still scroll exactly with the page.
 */
export function createGallery(renderer: THREE.WebGLRenderer, loadEnvironment: () => Promise<THREE.Texture | null>) {
  let scenes: Awaited<ReturnType<typeof loadSmallScenes>> | undefined
  let isRequested = false
  let isDisposed = false
  let frame = 0
  const painted = new WeakSet<HTMLCanvasElement>()

  async function request() {
    isRequested = true
    try {
      const { loadSmallScenes } = await import('./smallScenes')
      const loaded = await loadSmallScenes(await loadEnvironment())
      await Promise.all(Object.values(loaded).map(({ scene, camera }) => renderer.compileAsync(scene, camera)))
      if (!isDisposed) scenes = loaded
    }
    catch (error) {
      // The frames stay empty, with their texts below
      console.error(error)
    }
  }

  function paintSlot(slot: HTMLCanvasElement, { scene, camera, update }: SmallScene, time: number) {
    const source = renderer.domElement
    const size = Math.min(Math.round(slot.clientWidth * renderer.getPixelRatio()), source.width, source.height)
    if (!size) return
    if (slot.width !== size) slot.width = slot.height = size

    const sizeInPage = size / renderer.getPixelRatio()
    renderer.setViewport(0, 0, sizeInPage, sizeInPage)
    renderer.setScissor(0, 0, sizeInPage, sizeInPage)
    update(time)
    renderer.render(scene, camera)

    const context = slot.getContext('2d')!
    context.clearRect(0, 0, size, size)
    // WebGL starts from the bottom of the canvas
    context.drawImage(source, 0, source.height - size, size, size, 0, 0, size, size)
    painted.add(slot)
  }

  /** Paints the scenes on screen, and tells whether it drew over the main canvas. */
  function paint(time: number, isStill: boolean): boolean {
    let hasPainted = false
    frame++
    renderer.setScissorTest(true)

    let index = 0
    for (const [name, slot] of sceneSlots) {
      const { top, bottom } = slot.getBoundingClientRect()
      if (!isRequested && top < window.innerHeight * 2) request()

      const isOnScreen = top < window.innerHeight && bottom > 0
      const isNew = !painted.has(slot) || slot.width === 0
      // Half of them in each frame is smooth enough for their slow motion
      const isTurn = isStill ? isNew : isNew || (index + frame) % 2 === 0
      if (scenes && isOnScreen && isTurn) {
        paintSlot(slot, scenes[name], isStill ? STILL_TIME : time)
        hasPainted = true
      }
      index++
    }

    renderer.setScissorTest(false)
    if (hasPainted) {
      const { x: width, y: height } = renderer.getSize(new THREE.Vector2())
      renderer.setViewport(0, 0, width, height)
    }

    return hasPainted
  }

  function dispose() {
    isDisposed = true
    Object.values(scenes ?? {}).forEach(({ scene }) => scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.geometry.dispose()
      object.material.map?.dispose()
      object.material.dispose()
    }))
  }

  return { paint, dispose }
}
