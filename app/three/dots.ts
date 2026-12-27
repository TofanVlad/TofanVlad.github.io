import * as THREE from 'three'
import { SEA_SPREAD, type Shape } from './shapes'

/** How much later the last dot sets off than the first, relative to a dot's own travel time. */
const STAGGER = 1

/**
 * Turns the globe's points into dots that travel between shapes on the graphics card.
 * The globe itself is the first shape.
 */
export function createDots(globe: THREE.SphereGeometry, material: THREE.PointsMaterial, background: THREE.Color, otherShapes: Shape[]) {
  const count = globe.attributes.position!.count
  const shapes: Shape[] = [{ kind: 'globe', positions: globe.attributes.position!.array, dotSize: 1 }, ...otherShapes]
  const attributes = shapes.map(({ positions }) => new THREE.BufferAttribute(Float32Array.from(positions), 3))
  const styles = shapes.map(({ kind, dotSize }) => (
    new THREE.Vector4(Number(kind === 'globe'), Number(kind === 'sea'), Number(kind === 'sky'), dotSize)
  ))

  const uniforms = {
    uMorph: { value: 0 },
    uSpin: { value: 0 },
    uTime: { value: 0 },
    uOpacity: { value: 1 },
    uBackground: { value: background },
    uFrom: { value: styles[0]! },
    uTo: { value: styles[1]! },
  }

  // South sets off first, so the globe unrolls from the bottom up
  const latitudes = globe.attributes.uv!
  const delays = Float32Array.from({ length: count }, (_, index) => latitudes.getY(index))
  globe.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1))
  globe.setAttribute('aRandom', new THREE.BufferAttribute(Float32Array.from({ length: count }, Math.random), 1))

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `
        attribute vec3 aFrom;
        attribute vec3 aTo;
        attribute float aDelay;
        attribute float aRandom;
        uniform float uMorph;
        uniform float uSpin;
        uniform float uTime;
        // x, y, z: 1 for the globe, the sea or the sky; w: dot size
        uniform vec4 uFrom;
        uniform vec4 uTo;
        varying float vGlobe;
        varying float vLight;

        // Where a dot is right now, and in w how bright it is
        vec4 place( vec3 point, vec4 style ) {
          if ( style.x > 0.5 ) {
            float angle = uSpin;
            point.xz = vec2(
              cos( angle ) * point.x + sin( angle ) * point.z,
              cos( angle ) * point.z - sin( angle ) * point.x
            );
            return vec4( point, 1.0 );
          }
          if ( style.y > 0.5 ) {
            // The sea drifts as the globe turns, so the side facing the camera always unrolls in front of it
            float width = float( ${SEA_SPREAD} ) * ( cameraPosition.z - point.z );
            point.x = ( fract( point.x / width + uSpin / PI2 + 0.5 ) - 0.5 ) * width;
            float swell = 0.5 * ( sin( 0.45 * point.x + 0.25 * point.z + uTime ) + sin( 0.55 * point.z - 0.15 * point.x + uTime ) );
            point.y += 0.7 * swell;
            // Only the crests catch the light
            return vec4( point, mix( 0.06, 0.9, smoothstep( -0.3, 1.0, swell ) ) );
          }
          // A few bright stars among many faint ones
          return vec4( point, mix( 0.04, 1.0, pow( aRandom, 6.0 ) ) );
        }

        void main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float travel = smoothstep( 0.0, 1.0, uMorph * ( 1.0 + float( ${STAGGER} ) ) - aDelay * float( ${STAGGER} ) );
        vec4 style = mix( uFrom, uTo, travel );
        vec4 placed = mix( place( aFrom, uFrom ), place( aTo, uTo ), travel );
        transformed = placed.xyz;
        vLight = placed.w;
        vGlobe = style.x;`)
      .replace('gl_PointSize = size;', 'gl_PointSize = size * style.w * ( 1.0 + style.z * pow( aRandom, 12.0 ) );')
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `
        uniform vec3 uBackground;
        uniform float uOpacity;
        varying float vGlobe;
        varying float vLight;
        void main() {`)
      // Dots on the oceans are hidden by the map, and appear as they leave the globe
      .replace('#include <map_particle_fragment>', `#include <map_particle_fragment>
        diffuseColor.a = mix( opacity, diffuseColor.a, smoothstep( 0.7, 1.0, vGlobe ) );
        diffuseColor.rgb = mix( uBackground, diffuse, vLight * uOpacity );`)
  }

  const points = new THREE.Points(globe, material)
  // The shapes are larger than the globe that three.js would measure
  points.frustumCulled = false

  function setShape(shape: number) {
    const from = Math.min(Math.floor(shape), shapes.length - 2)

    globe.setAttribute('aFrom', attributes[from]!)
    globe.setAttribute('aTo', attributes[from + 1]!)
    uniforms.uFrom.value = styles[from]!
    uniforms.uTo.value = styles[from + 1]!
    uniforms.uMorph.value = shape - from
  }
  setShape(0)

  return { points, uniforms, setShape }
}
