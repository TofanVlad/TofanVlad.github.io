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

/**
 * Direction of a star for someone who looks up from the inside: 0h of right ascension is straight ahead (-z),
 * the sky's north pole is up, and right ascension grows to the left, which is east.
 * @param ascension Right ascension in degrees
 * @param declination Declination in degrees
 */
export function skyDirection(ascension: number, declination: number): [number, number, number] {
  const [alpha, delta] = [ascension * (Math.PI / 180), declination * (Math.PI / 180)]

  return [
    -Math.cos(delta) * Math.sin(alpha),
    Math.sin(delta),
    -Math.cos(delta) * Math.cos(alpha),
  ]
}

/** Right ascension that is in the south at a longitude, in degrees from 0 to 360. */
export function siderealAngle(date: Date, longitude: number): number {
  const daysSince2000 = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86_400_000
  const angle = (280.46062 + 360.98564737 * daysSince2000 + longitude) % 360

  return (angle + 360) % 360
}
