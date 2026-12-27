/**
 * Where a latitude/longitude lands on a THREE.SphereGeometry wrapped in an
 * equirectangular map, which is how the globe gets its continents.
 */
export function latLonToPosition(latitude: number, longitude: number, radius: number): [number, number, number] {
  const lat = latitude * (Math.PI / 180)
  const azimuth = longitudeToAzimuth(longitude)

  return [
    radius * Math.cos(lat) * Math.sin(azimuth),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.cos(azimuth),
  ]
}

/** Angle around the globe's axis, measured from the side that faces the camera (+z). */
export function longitudeToAzimuth(longitude: number): number {
  return (longitude + 90) * (Math.PI / 180)
}
