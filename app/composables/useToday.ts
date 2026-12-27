/**
 * Today's date. The HTML is prerendered, so it starts as the build date (which keeps
 * hydration consistent) and is corrected as soon as the page is running.
 */
export function useToday() {
  const timestamp = useState('today', () => Date.now())
  onMounted(() => { timestamp.value = Date.now() })

  return computed(() => new Date(timestamp.value))
}
