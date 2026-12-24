import { clamped } from "#/src/internal-number.ts";

/** A place in an element, as a share of its size: `0` to `1` from its start and from its top. */
export type MovePosition = { x: number; y: number };

/**
 * The position with `x` and `y` kept between `0` and `1`, for a position that a key press or a
 * calculation moved, before you give it back to what `createMove` drives.
 *
 * ```ts
 * clampMovePosition({ x: 1.2, y: -0.1 }); // { x: 1, y: 0 }
 * ```
 */
export function clampMovePosition(position: MovePosition): MovePosition {
  return { x: clamped(position.x, 0, 1), y: clamped(position.y, 0, 1) };
}
