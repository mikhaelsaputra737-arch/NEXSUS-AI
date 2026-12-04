"use client";

import * as React from "react";

const subscribe = () => () => {};

/**
 * Returns `false` during SSR and the initial hydration render, then `true`
 * once the client has mounted. Implemented with `useSyncExternalStore`
 * (React-recommended for reading external/client-only state) to avoid
 * setState-in-effect.
 */
export function useMounted() {
  return React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
