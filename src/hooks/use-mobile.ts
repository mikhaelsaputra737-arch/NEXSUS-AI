import * as React from "react"

const MOBILE_BREAKPOINT = 768

function subscribe(callback: () => void) {
  const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

/**
 * Returns whether the viewport is below the mobile breakpoint.
 * Implemented with `useSyncExternalStore` to subscribe to the
 * matchMedia external system without setState-in-effect.
 */
export function useIsMobile() {
  const isMobile = React.useSyncExternalStore(
    subscribe,
    () => window.innerWidth < MOBILE_BREAKPOINT,
    () => false
  )

  return isMobile
}
