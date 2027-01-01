import { createCloseGuard } from "#/src/close-guard-context.ts";
import type { CloseGuard } from "#/src/close-guards.ts";

/** @public */
export type ModalCloseGuard = CloseGuard;

/**
 * Asks `guard` before the user closes the Modal around the caller. `false`, or a promise of `false`, keeps it open; the app's own `opened` is never asked about. Returns a function that asks the guards and closes the Modal when each allows it. Outside a Modal it does nothing.
 *
 * @public
 */
export const createModalCloseGuard: (guard?: ModalCloseGuard) => () => void = createCloseGuard;
