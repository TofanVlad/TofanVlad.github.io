import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { modelNames } from './progress'
import { createModelShape, type Shape } from './shapes'

const degrees = Math.PI / 180

/** Angle between two faces, in degrees, from which the wireframe has a line between them */
const SHARP_EDGE = 30
const LINE_OPACITY = 0.3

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
}

/** Values the models' materials share with the scene */
export type FillUniforms = {
  /** Height up to which the surface is there, in the world */
  uFillLevel: THREE.IUniform<number>
  /** Thickness of the white line where it ends */
  uFillLine: THREE.IUniform<number>
  /** How much the part without colour hides what is behind it, from 0 to 1 */
  uBodyOpacity: THREE.IUniform<number>
  uBackground: THREE.IUniform<THREE.Color>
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

    const halfHeight = (box.max.y - box.min.y) / 2 * scale
    const triangles = trianglesOf(object)
    const edges: Float32Array[] = []
    for (const part of triangles) {
      edges.push(edgesOf(part))
      await nextFrame()
    }
    const allEdges = join(edges)
    const shape = createModelShape(join(triangles), allEdges, dotsPerSide, dotsPerSide)
    object.add(createLines(allEdges, fillUniforms))
    models.push({ object, shape, bottom: -halfHeight, top: halfHeight })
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

/**
 * Shows the surface up to the fill level, with a thin white line where it ends. Above that the model is
 * as dark as the page: it only hides its own far side, so the dots on the near side read as a solid object.
 */
function fillFromBelow(material: THREE.Material, fillUniforms: FillUniforms) {
  // Drawn after the dots and just behind them, so it doesn't cover the ones on its surface
  material.transparent = true
  material.polygonOffset = true
  material.polygonOffsetFactor = 1
  material.polygonOffsetUnits = 4
  material.onBeforeCompile = (shader) => {
    shareHeight(shader, fillUniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if ( vHeight > uFillLevel ) gl_FragColor = vec4( uBackground, uBodyOpacity );
        else if ( vHeight > uFillLevel - uFillLine ) gl_FragColor = vec4( 1.0 );`)
  }
}

/** Corners of the triangles in each part of a model. */
function trianglesOf(object: THREE.Object3D): Float32Array[] {
  const parts: Float32Array[] = []
  const corner = new THREE.Vector3()

  object.updateMatrixWorld(true)
  eachMesh(object, (mesh) => {
    const position = mesh.geometry.attributes.position!
    const index = mesh.geometry.index
    const corners = new Float32Array((index?.count ?? position.count) * 3)
    for (let i = 0; i < corners.length / 3; i++) {
      corner.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld).toArray(corners, i * 3)
    }
    parts.push(corners)
  })

  return parts
}

function edgesOf(triangles: Float32Array) {
  const surface = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(triangles, 3))

  return new THREE.EdgesGeometry(surface, SHARP_EDGE).attributes.position!.array as Float32Array
}

function join(parts: Float32Array[]) {
  const joined = new Float32Array(parts.reduce((length, part) => length + part.length, 0))
  let end = 0
  for (const part of parts) {
    joined.set(part, end)
    end += part.length
  }

  return joined
}

/** Faint lines between the dots, where the model has no colour yet. */
function createLines(edges: Float32Array, fillUniforms: FillUniforms) {
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(edges, 3))
  const material = new THREE.LineBasicMaterial({ transparent: true, opacity: LINE_OPACITY })
  material.onBeforeCompile = (shader) => {
    shareHeight(shader, fillUniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if ( vHeight < uFillLevel ) discard;
        gl_FragColor.a *= uBodyOpacity;`)
  }

  return new THREE.LineSegments(geometry, material)
}

/** Tells the fragment shader how high in the world it is, and how far the model is filled. */
function shareHeight(shader: THREE.WebGLProgramParametersWithUniforms, fillUniforms: FillUniforms) {
  Object.assign(shader.uniforms, fillUniforms)
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'varying float vHeight;\nvoid main() {')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vHeight = ( modelMatrix * vec4( transformed, 1.0 ) ).y;`)
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `
      uniform float uFillLevel;
      uniform float uFillLine;
      uniform float uBodyOpacity;
      uniform vec3 uBackground;
      varying float vHeight;
      void main() {`)
}
