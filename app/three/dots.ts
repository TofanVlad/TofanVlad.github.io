import * as THREE from 'three'
import { SEA_SPREAD, TUNNEL_LENGTH, type Shape } from './shapes'

/** How much later the last dot sets off than the first, relative to a dot's own travel time. */
const STAGGER = 1

/**
 * Turns the globe's points into dots that travel between shapes on the graphics card.
 * The globe itself is the first shape.
 */
export function createDots(
  globe: THREE.SphereGeometry,
  material: THREE.PointsMaterial,
  background: THREE.Color,
  otherShapes: Shape[],
  fillLevel: THREE.IUniform<number>,
) {
  const count = globe.attributes.position!.count
  const shapes: Shape[] = [{ kind: 'globe', positions: globe.attributes.position!.array, dotSize: 1 }, ...otherShapes]
  const attributes = shapes.map(attributeOf)
  const styles = shapes.map(styleOf)
  const stands = shapes.map(() => new THREE.Matrix4())

  const uniforms = {
    uMorph: { value: 0 },
    uSpin: { value: 0 },
    uTime: { value: 0 },
    uOpacity: { value: 1 },
    uBackground: { value: background },
    // Where the models of the two shapes stand
    uFromStand: { value: new THREE.Matrix4() },
    uToStand: { value: new THREE.Matrix4() },
    uFillLevel: fillLevel,
    // How far the camera has flown through the tunnel
    uTravel: { value: 0 },
    // Where the tunnel leads to: how far it goes sideways for each unit ahead
    uTunnelSlope: { value: 0 },
    uTunnelLight: { value: 1 },
    uFrom: { value: styles[0]! },
    uTo: { value: styles[1]! },
    uDotSizes: { value: new THREE.Vector2() },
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
        uniform mat4 uFromStand;
        uniform mat4 uToStand;
        uniform float uFillLevel;
        uniform float uTravel;
        uniform float uTunnelSlope;
        uniform float uTunnelLight;
        // 1 for the globe, the sea, the sky or the tunnel, all 0 for a model
        uniform vec4 uFrom;
        uniform vec4 uTo;
        uniform vec2 uDotSizes;
        varying float vGlobe;
        varying float vLight;

        // The way the tunnel winds
        vec2 bend( float along ) {
          return vec2( 1.6 * sin( 0.075 * along ), 1.1 * sin( 0.055 * along + 1.0 ) );
        }

        // Where a dot is right now, and in w how bright it is
        vec4 place( vec3 point, vec4 style, mat4 stand ) {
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
          if ( style.z > 0.5 ) {
            // A few bright stars among many faint ones
            return vec4( point, mix( 0.04, 1.0, pow( aRandom, 6.0 ) ) );
          }
          if ( style.w > 0.5 ) {
            float angle = PI2 * ( point.x + uSpin / PI2 );
            float ahead = mod( point.z - uTravel, float( ${TUNNEL_LENGTH} ) );
            // The camera stays in the middle and looks along the tunnel, which only bends further on
            vec2 slope = bend( uTravel + 0.5 ) - bend( uTravel - 0.5 );
            vec2 middle = bend( uTravel + ahead ) - bend( uTravel ) - slope * ahead + vec2( uTunnelSlope * ahead, 0.0 );
            vec3 seen = vec3( middle + 5.0 * vec2( sin( angle ), - cos( angle ) ), - ahead );
            // Multiplying from the left turns the other way: from the camera's axes to the world's
            // Dark before the dots pass the camera, where they would look like squares
            float light = smoothstep( float( ${TUNNEL_LENGTH} ), float( ${TUNNEL_LENGTH} ) * 0.2, ahead ) * smoothstep( 5.0, 14.0, ahead );
            return vec4( cameraPosition + seen * mat3( viewMatrix ), uTunnelLight * light );
          }
          vec3 placed = ( stand * vec4( point, 1.0 ) ).xyz;
          // The far side is darker, so the near side reads as solid
          float depth = ( placed.z - stand[ 3 ].z ) / length( stand[ 0 ].xyz );
          return vec4( placed, mix( 0.12, 1.0, smoothstep( -0.6, 0.3, depth ) ) );
        }

        void main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float travel = smoothstep( 0.0, 1.0, uMorph * ( 1.0 + float( ${STAGGER} ) ) - aDelay * float( ${STAGGER} ) );
        vec4 style = mix( uFrom, uTo, travel );
        vec4 placed = mix( place( aFrom, uFrom, uFromStand ), place( aTo, uTo, uToStand ), travel );
        transformed = placed.xyz;
        vLight = placed.w;
        vGlobe = style.x;
        // The model's own surface replaces the dots that rest on it below the fill level; behind the camera a dot isn't drawn
        bool isResting = travel < 0.001 || travel > 0.999;
        if ( isResting && transformed.y < uFillLevel ) transformed = cameraPosition + vec3( 0.0, 0.0, 100.0 );`)
      .replace('gl_PointSize = size;', 'gl_PointSize = size * mix( uDotSizes.x, uDotSizes.y, travel ) * ( 1.0 + style.z * pow( aRandom, 12.0 ) );')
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

  /** Shows the dots on their way from one shape to another. */
  function setShape(from: number, to: number, morph: number) {
    globe.setAttribute('aFrom', attributes[from]!)
    globe.setAttribute('aTo', attributes[to]!)
    uniforms.uFrom.value = styles[from]!
    uniforms.uTo.value = styles[to]!
    uniforms.uDotSizes.value.set(shapes[from]!.dotSize, shapes[to]!.dotSize)
    uniforms.uFromStand.value = stands[from]!
    uniforms.uToStand.value = stands[to]!
    uniforms.uMorph.value = morph
  }
  setShape(0, 1, 0)

  /** @param stand Where the shape stands; the dots follow when it changes */
  function replaceShape(index: number, shape: Shape, stand: THREE.Matrix4) {
    attributes[index] = attributeOf(shape)
    shapes[index] = shape
    styles[index] = styleOf(shape)
    stands[index] = stand
  }

  return { points, uniforms, setShape, replaceShape }
}

function attributeOf({ positions }: Shape) {
  return new THREE.BufferAttribute(Float32Array.from(positions), 3)
}

function styleOf({ kind }: Shape) {
  return new THREE.Vector4(Number(kind === 'globe'), Number(kind === 'sea'), Number(kind === 'sky'), Number(kind === 'tunnel'))
}
