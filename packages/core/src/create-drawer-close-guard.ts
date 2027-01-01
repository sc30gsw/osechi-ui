import { createCloseGuard } from "#/src/close-guard-context.ts";
import type { CloseGuard } from "#/src/close-guards.ts";

/** @public */
export type DrawerCloseGuard = CloseGuard;

/**
 * Asks `guard` before the user closes the Drawer around the caller. `false`, or a promise of `false`, keeps it open; the app's own `opened` is never asked about. Returns a function that asks the guards and closes the Drawer when each allows it. Outside a Drawer it does nothing.
 *
 * @public
 */
export const createDrawerCloseGuard: (guard?: DrawerCloseGuard) => () => void = createCloseGuard;
