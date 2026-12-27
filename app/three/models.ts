import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { modelNames } from './progress'
import { createModelShape, type Shape } from './shapes'

const degrees = Math.PI / 180

/** How each model stands: the side it shows, in degrees, and its size next to the others. */
const poses: Record<typeof modelNames[number], { turn: number, size: number }> = {
  onedev: { turn: 0, size: 0.8 },
  cart: { turn: -40, size: 1 },
  atv: { turn: 40, size: 1.1 },
}

export interface Model {
  object: THREE.Object3D
  /** Where the dots go */
  shape: Shape
  /** Height of the bottom and the top */
  bottom: number
  top: number
  mixer: THREE.AnimationMixer
}

/** Values the models' materials share with the scene */
export type FillUniforms = {
  /** Height up to which the surface is there, in the world */
  uFillLevel: THREE.IUniform<number>
  /** Thickness of the white line where it ends */
  uFillLine: THREE.IUniform<number>
}

/**
 * Downloads the models and centres them, one unit from the middle to the furthest side.
 * Between the heavier steps it lets the page draw a frame, so scrolling doesn't stutter.
 */
export async function loadModels(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  fillUniforms: FillUniforms,
  dotsPerSide: number,
): Promise<Model[]> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const files = await Promise.all(modelNames.map(name => loader.loadAsync(`/models/${name}.glb`)))

  const generator = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = generator.fromScene(room, 0.04).texture
  scene.environmentIntensity = 0.6
  room.dispose()
  generator.dispose()
  await nextFrame()

  const sun = new THREE.DirectionalLight(0xffffff, 2)
  sun.position.set(-4, 8, 6)
  scene.add(sun)

  const models: Model[] = []
  for (const [index, file] of files.entries()) {
    const name = modelNames[index]!
    if (name === 'onedev') {
      const metal = new THREE.MeshStandardMaterial({ metalness: 0.9, roughness: 0.12 })
      eachMesh(file.scene, mesh => mesh.material = metal)
    }
    eachMesh(file.scene, mesh => fillFromBelow(mesh.material as THREE.Material, fillUniforms))

    const { turn, size } = poses[name]
    file.scene.rotation.y = turn * degrees
    const box = new THREE.Box3().setFromObject(file.scene)
    const middle = box.getCenter(new THREE.Vector3())
    const scale = size / Math.max(...box.getSize(new THREE.Vector3()).toArray()) * 2
    file.scene.position.copy(middle).multiplyScalar(-scale)
    file.scene.scale.setScalar(scale)

    const object = new THREE.Group().add(file.scene)
    object.visible = false
    scene.add(object)

    const mixer = new THREE.AnimationMixer(file.scene)
    file.animations.forEach(clip => mixer.clipAction(clip).play())

    const halfHeight = (box.max.y - box.min.y) / 2 * scale
    const shape = createModelShape(trianglesOf(object), dotsPerSide, dotsPerSide)
    models.push({ object, shape, bottom: -halfHeight, top: halfHeight, mixer })
    await nextFrame()
  }

  return models
}

function nextFrame() {
  return new Promise(resolve => requestAnimationFrame(resolve))
}

function eachMesh(object: THREE.Object3D, callback: (mesh: THREE.Mesh) => void) {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) callback(child)
  })
}

/** Shows only the part below the fill level, with a thin white line where it ends. */
function fillFromBelow(material: THREE.Material, fillUniforms: FillUniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, fillUniforms)
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying float vHeight;\nvoid main() {')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vHeight = ( modelMatrix * vec4( transformed, 1.0 ) ).y;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `
        uniform float uFillLevel;
        uniform float uFillLine;
        varying float vHeight;
        void main() {
          if ( vHeight > uFillLevel ) discard;`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if ( vHeight > uFillLevel - uFillLine ) gl_FragColor = vec4( 1.0 );`)
  }
}

function trianglesOf(object: THREE.Object3D): Float32Array {
  const corners: number[] = []
  const corner = new THREE.Vector3()

  object.updateMatrixWorld(true)
  eachMesh(object, (mesh) => {
    const position = mesh.geometry.attributes.position!
    const index = mesh.geometry.index
    const count = index?.count ?? position.count
    for (let i = 0; i < count; i++) {
      corner.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld)
      corners.push(corner.x, corner.y, corner.z)
    }
  })

  return new Float32Array(corners)
}
