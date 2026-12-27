import * as THREE from 'three'
import { siderealAngle, skyDirection } from './geo'
import chart from './starChart.json'

const DISTANCE = 100
/** Lowers the sky's north pole towards the view, so the page shows what Moldova sees when it looks south */
const TILT = -23 * (Math.PI / 180)

/** Dots too faint to see one by one, which together make the Milky Way */
const MILKY_WAY_DOTS = 8000
/** Half of them lie within this many radians of the band's middle */
const MILKY_WAY_WIDTH = 0.1
const MILKY_WAY_POLE = new THREE.Vector3(...skyDirection(192.9, 27.1))
const MILKY_WAY_CENTRE = new THREE.Vector3(...skyDirection(266.4, -28.9))

/**
 * The real night sky: every star brighter than magnitude 5.5 in its place, the Milky Way, and the lines
 * of the constellations, which only show in a circle of light.
 * @param longitude The sky starts as it is now in the south of this place
 */
export function createStars(uTime: THREE.IUniform<number>, longitude: number) {
  const uniforms = {
    uTime,
    uOpacity: { value: 1 },
    uPixelRatio: { value: 1 },
    // Middle of the circle of light and its radius, in pixels of the canvas from its bottom left corner
    uLight: { value: new THREE.Vector3() },
  }

  const sky = new THREE.Group()
  sky.add(createStarPoints(uniforms), createConstellations(uniforms))
  sky.rotation.set(TILT, -siderealAngle(new Date(), longitude) * (Math.PI / 180), 0)
  sky.children.forEach((part) => {
    // Before the models, so no star shows in front of one
    part.renderOrder = -1
    part.frustumCulled = false
  })

  return { sky, uniforms }
}

type Uniforms = ReturnType<typeof createStars>['uniforms']

const LIGHT = `
  uniform vec3 uLight;

  float lightHere() {
    return smoothstep( 1.0, 0.2, distance( gl_FragCoord.xy, uLight.xy ) / uLight.z );
  }`

function createStarPoints(uniforms: Uniforms) {
  const positions: number[] = []
  const magnitudes: number[] = []
  for (let i = 0; i < chart.stars.length; i += 3) {
    positions.push(...skyDirection(chart.stars[i]! / 10, chart.stars[i + 1]! / 10))
    magnitudes.push(chart.stars[i + 2]! / 10)
  }
  for (let i = 0; i < MILKY_WAY_DOTS; i++) {
    positions.push(...milkyWayDirection())
    magnitudes.push(6 + Math.random())
  }

  const geometry = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    .setAttribute('aMagnitude', new THREE.Float32BufferAttribute(magnitudes, 1))
    .setAttribute('aRandom', new THREE.Float32BufferAttribute(magnitudes.map(Math.random), 1))

  return new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float aMagnitude;
      attribute float aRandom;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vBrightness;
      varying float vRadius;
      varying float vArm;
      varying float vSize;

      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4( position * float( ${DISTANCE} ), 1.0 );

        // Magnitudes count down: 0 is a bright star, 5.5 one that is hard to see
        float brightness = clamp( 1.0 - aMagnitude / 6.5, 0.0, 1.0 );
        // Whole numbers of flickers, so nothing jumps when the time starts again
        float flicker = sin( uTime * ( 1.0 + floor( aRandom * 3.0 ) ) + aRandom * 100.0 );
        vBrightness = mix( 0.22, 1.0, pow( brightness, 1.3 ) ) * ( 1.0 + 0.3 * flicker );
        vRadius = mix( 0.55, 1.9, brightness * brightness ) * uPixelRatio;
        // The brightest ones are drawn as a "+"
        vArm = max( 0.0, 2.6 - aMagnitude ) * ( 5.0 + 0.6 * flicker ) * uPixelRatio;
        vSize = 2.0 * max( vRadius + 1.0, vArm );
        gl_PointSize = vSize;
      }`,
    fragmentShader: `
      uniform float uOpacity;
      uniform float uPixelRatio;
      varying float vBrightness;
      varying float vRadius;
      varying float vArm;
      varying float vSize;
      ${LIGHT}

      void main() {
        vec2 offset = abs( gl_PointCoord - 0.5 ) * vSize;
        float shape = smoothstep( vRadius + 0.5, vRadius - 0.5, length( offset ) );
        if ( vArm > 0.0 ) {
          float thin = smoothstep( 0.9, 0.2, min( offset.x, offset.y ) / uPixelRatio );
          float along = max( 0.0, 1.0 - max( offset.x, offset.y ) / vArm );
          shape = max( shape, thin * along );
        }
        gl_FragColor = vec4( vec3( 1.0 ), shape * vBrightness * ( 1.0 + lightHere() ) * uOpacity );
      }`,
  }))
}

function createConstellations(uniforms: Uniforms) {
  const positions: number[] = []
  for (let i = 0; i < chart.lines.length; i += 2) {
    positions.push(...skyDirection(chart.lines[i]! / 10, chart.lines[i + 1]! / 10))
  }

  return new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4( position * float( ${DISTANCE} ), 1.0 );
        }`,
      fragmentShader: `
        uniform float uOpacity;
        ${LIGHT}

        void main() {
          gl_FragColor = vec4( vec3( 1.0 ), 0.4 * lightHere() * uOpacity );
        }`,
    }),
  )
}

/** A random place in the band, more often near its middle. */
function milkyWayDirection() {
  const height = MILKY_WAY_WIDTH * Math.tan((Math.random() - 0.5) * 0.85 * Math.PI)

  return MILKY_WAY_CENTRE.clone()
    .applyAxisAngle(MILKY_WAY_POLE, Math.random() * Math.PI * 2)
    .addScaledVector(MILKY_WAY_POLE, height)
    .normalize()
    .toArray()
}
