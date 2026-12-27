/** Vlad's age on a given day. Born 23 July 2003. */
export function ageOn(date: Date): number {
  const birthday = new Date(date.getFullYear(), 6, 23)
  const age = date.getFullYear() - 2003

  return date < birthday ? age - 1 : age
}
