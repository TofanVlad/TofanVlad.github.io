import * as THREE from 'three'

/** The shaders below write their colours straight to the screen, so they need them as they appear there. */
function screenColors(colors: string[]) {
  return colors.map(color => new THREE.Color(color).convertLinearToSRGB())
}

/** Leaves, grass and sand with four flat tones instead of smooth shading, picked by the direction of the light. */
export function createFoliageMaterial(colors: string[], thresholds: number[], light: THREE.Vector3) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uColors: { value: screenColors(colors) },
      uThresholds: { value: thresholds },
      uLight: { value: light },
    },
    vertexShader: `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPosition;

      void main() {
        vec4 world = modelMatrix * vec4( position, 1.0 );
        vWorldPosition = world.xyz;
        vWorldNormal = mat3( modelMatrix ) * normal;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform vec3 uColors[ 4 ];
      uniform float uThresholds[ 3 ];
      uniform vec3 uLight;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPosition;

      void main() {
        float brightness = dot( normalize( vWorldNormal ), normalize( uLight - vWorldPosition ) );
        vec3 color = uColors[ 3 ];
        if ( brightness > uThresholds[ 0 ] ) color = uColors[ 0 ];
        else if ( brightness > uThresholds[ 1 ] ) color = uColors[ 1 ];
        else if ( brightness > uThresholds[ 2 ] ) color = uColors[ 2 ];
        gl_FragColor = vec4( color, 1.0 );
      }`,
  })
}

/** A block of water with waves on its top side and bands of colour that move with them. */
export function createWaterMaterial(colors: string[]) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: {
      uColors: { value: screenColors(colors) },
      uTime: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vPosition;
      varying vec3 vWorldPosition;

      void main() {
        vPosition = position;
        vPosition.y += position.y > 0.5 ? 0.4 * sin( position.x + uTime ) : - 0.4;
        vec4 world = modelMatrix * vec4( vPosition, 1.0 );
        vWorldPosition = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform vec3 uColors[ 5 ];
      uniform float uTime;
      varying vec3 vPosition;
      varying vec3 vWorldPosition;

      void main() {
        float band = ( sin( vWorldPosition.y ) + cos( vWorldPosition.x + uTime ) ) / cos( vPosition.y );
        vec3 color = uColors[ 4 ];
        if ( band > 1.0 ) color = uColors[ 0 ];
        else if ( band > 0.5 ) color = uColors[ 1 ];
        else if ( band > 0.0 ) color = uColors[ 2 ];
        else if ( band > - 0.5 ) color = uColors[ 3 ];
        gl_FragColor = vec4( color, 0.85 );
      }`,
  })
}
