import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createFoliageMaterial, createWaterMaterial } from './shaders'
import type { SmallSceneName } from './slots'

const GRASS = ['#268b07', '#138510', '#117c13', '#136d15']
const TEAL = ['#4a8d7e', '#377f6a', '#184f52', '#143b36']
const SAND = ['#f2d2a9', '#eccca2', '#e7c496', '#e1bf92']
const WATER = ['#00f9ff', '#00ecff', '#00dfff', '#00d2ff', '#00c5ff']
const FLOWERS = ['#e15b64', '#ffdddd', '#add8e6']

export interface SmallScene {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  /** Moves the scene to a moment, in seconds */
  update: (time: number) => void
}

/** Downloads what the small scenes need and builds them. */
export async function loadSmallScenes(environment: THREE.Texture | null): Promise<Record<SmallSceneName, SmallScene>> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const [horse, island, boat, bush] = await Promise.all(
    ['horse', 'island', 'boat', 'bush'].map(name => loader.loadAsync(`/models/${name}.glb`)),
  )

  return {
    horse: createHorse(horse!.scene, horse!.animations[0]!, island!.scene),
    boat: createBoat(boat!.scene),
    coins: createCoins(environment),
    foliage: createFoliage(bush!.scene),
  }
}

function createHorse(horse: THREE.Object3D, grazing: THREE.AnimationClip, island: THREE.Object3D): SmallScene {
  const { scene, camera } = createStage([-2.5, 5, 13], 0.7)
  const light = addLights(scene, [2, 18, 2], 3, 1)

  const foliage = createFoliageMaterial(GRASS, [0.8, 0.55, 0.3], light.position)
  island.getObjectByName('Foliage')!.traverse(child => setMaterial(child, foliage))
  island.getObjectByName('Grass')!.traverse(child => setMaterial(child, new THREE.MeshBasicMaterial({ color: '#136d15' })))
  island.scale.setScalar(0.75)

  horse.scale.setScalar(0.66)
  horse.position.y = 0.3
  horse.rotation.y = -Math.PI / 4
  horse.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    child.material.metalness = 0.1
    child.material.roughness = 1
    // Its bones move it outside the box that three.js measures
    child.frustumCulled = false
  })
  const mixer = new THREE.AnimationMixer(horse)
  mixer.clipAction(grazing).play()

  scene.add(island, horse, createFlowers(50), createRock(1.9, 0, 1.9), createRock(-0.4, 0.4, -2.6))

  return {
    scene,
    camera,
    update(time) {
      mixer.setTime(time * 0.75)
      island.rotation.y = Math.sin(time) * 0.025
      light.position.set(Math.cos(time / 2) / 2, 18, Math.sin(time / 2) / 2)
    },
  }
}

function createBoat(boat: THREE.Object3D): SmallScene {
  const { scene, camera } = createStage([-3, 9, 20], -0.4)
  addLights(scene, [2, 18, 2], 8, 3)

  const waterMaterial = createWaterMaterial(WATER)
  const water = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 2, 128, 32), waterMaterial)
  water.position.y = -0.5
  // After the boat, so the part below the surface shows through
  water.renderOrder = 1

  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(6.1, 6.1, 0.5, 128),
    createFoliageMaterial(SAND, [0.55, 0.45, 0.4], new THREE.Vector3(0, 1, 0)),
  )
  sand.position.y = -1.75

  boat.scale.setScalar(0.6)
  boat.position.y = 0.5
  const floating = new THREE.Group().add(boat)
  scene.add(sand, floating, water, createRock(3, -1.5, -2), createRock(-3, -1.4, 1.5))

  return {
    scene,
    camera,
    update(time) {
      waterMaterial.uniforms.uTime!.value = time
      floating.position.y = Math.sin(time) * 0.25 + 0.15
      floating.rotation.set(Math.sin(time) * 0.1, 0, Math.sin(time) * -0.05)
    },
  }
}

function createCoins(environment: THREE.Texture | null): SmallScene {
  const { scene, camera } = createStage([0, 0, 5.2], 0)
  scene.environment = environment
  addLights(scene, [1, 2, 5], 3, 0)

  const geometry = new THREE.CylinderGeometry(0.35, 0.35, 0.035, 64)
  const material = new THREE.MeshStandardMaterial({ metalness: 0.95, roughness: 0.2, color: '#9a9a9a' })
  const ring = new THREE.Group()
  const coins = Array.from({ length: 8 }, (_, index) => {
    const coin = new THREE.Mesh(geometry, material)
    const angle = index * Math.PI / 4
    coin.position.set(Math.cos(angle), Math.sin(angle), 0)
    ring.add(coin)

    return coin
  })
  scene.add(ring)

  return {
    scene,
    camera,
    update(time) {
      // From facing the camera to a fan and back, ten seconds each way
      const turn = 1 - Math.abs((time / 10) % 2 - 1)
      coins.forEach((coin, index) => coin.rotation.set(Math.PI / 2 * (1 - turn), 0, index * Math.PI / 4 * turn))
      ring.rotation.z = -time / 7.5 * Math.PI * 2
    },
  }
}

function createFoliage(bush: THREE.Object3D): SmallScene {
  const { scene, camera } = createStage([0, 0, 13], 0)
  const material = createFoliageMaterial(TEAL, [0.9, 0.45, 0.001], new THREE.Vector3(15, 15, 15))
  bush.traverse(child => setMaterial(child, material))
  scene.add(bush)

  return {
    scene,
    camera,
    update: time => bush.rotation.set(time * 0.3, time * 0.3, 0),
  }
}

function createStage(position: [number, number, number], lookAtHeight: number) {
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  camera.position.set(...position)
  camera.lookAt(0, lookAtHeight, 0)

  return { scene: new THREE.Scene(), camera }
}

function addLights(scene: THREE.Scene, position: [number, number, number], sun: number, ambient: number) {
  const light = new THREE.DirectionalLight(0xffffff, sun)
  light.position.set(...position)
  scene.add(light, new THREE.AmbientLight(0xffffff, ambient))

  return light
}

function setMaterial(object: THREE.Object3D, material: THREE.Material) {
  if (object instanceof THREE.Mesh) object.material = material
}

function createRock(x: number, y: number, z: number) {
  const rock = new THREE.Mesh(new THREE.TetrahedronGeometry(0.95, 1), new THREE.MeshToonMaterial({ color: '#474747' }))
  rock.position.set(x, y, z)

  return rock
}

function createFlowers(count: number) {
  const flowers = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.045), new THREE.MeshBasicMaterial(), count)
  const flower = new THREE.Object3D()

  for (let index = 0; index < count; index++) {
    const angle = Math.random() * Math.PI * 2
    const distance = 1 + Math.random() * 2.6
    flower.position.set(Math.cos(angle) * distance, 0.42, Math.sin(angle) * distance)
    flower.rotation.x = Math.random() * Math.PI
    flower.updateMatrix()
    flowers.setMatrixAt(index, flower.matrix)
    flowers.setColorAt(index, new THREE.Color(FLOWERS[index % FLOWERS.length]))
  }

  return flowers
}
