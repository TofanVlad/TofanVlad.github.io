/** Full-screen menu, only shown below the md breakpoint. */
export function useMenu() {
  const isOpen = useState('menu-open', () => false)

  return {
    isOpen,
    toggle: () => { isOpen.value = !isOpen.value },
    close: () => { isOpen.value = false },
  }
}
