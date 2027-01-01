import { closeGuardIn } from "#/src/close-guard-in.ts";
import type { CloseGuard } from "#/src/close-guards.ts";
import { DrawerContext } from "#/src/drawer-context.ts";

/** @public */
export type DrawerCloseGuard = CloseGuard;

/**
 * Asks `guard` before the user closes the nearest Drawer around the caller. `false`, a promise of `false` or one that is rejected keeps it open; the app's own `opened` is never asked about. Returns a function that asks the guards and closes the Drawer when each allows it. Outside a Drawer, and while it is closed, it does nothing.
 *
 * @public
 */
export const createDrawerCloseGuard: (guard?: DrawerCloseGuard) => () => void =
  closeGuardIn(DrawerContext);
