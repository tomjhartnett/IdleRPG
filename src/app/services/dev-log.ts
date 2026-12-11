import { isDevMode } from '@angular/core';

/** Switch used by devLog; a spec can replace `enabled` to simulate a production build. */
export const devLogState = { enabled: (): boolean => isDevMode() };

/**
 * Debug logging that prints only in dev builds (Angular dev mode) and is silent in production.
 * Genuine failures keep using console.error / console.warn directly.
 */
export function devLog(...args: unknown[]): void {
  if (devLogState.enabled()) console.log(...args);
}
