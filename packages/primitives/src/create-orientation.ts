import { accessUntracked } from "#/src/internal-access.ts";
import { lookUp } from "#/src/internal-browser-api.ts";
import { createBrowserValue, mapBrowserValue, readOn } from "#/src/internal-browser-value.ts";
import type { BrowserValue, ReadOnce } from "#/src/types.ts";

export type OrientationOptions = {
  /** The loading value of `angle`. Default `0`. */
  defaultAngle?: ReadOnce<number | undefined>;
  /** The loading value of `type`. Default `"landscape-primary"`. */
  defaultType?: ReadOnce<OrientationType | undefined>;
};

export type OrientationReturn = {
  /** How many degrees the screen is turned from its natural orientation. */
  angle: BrowserValue<number>;
  /** Which way the screen is held, such as `"portrait-primary"`. */
  type: BrowserValue<OrientationType>;
};

/**
 * The angle and the type of the screen's orientation, `screen.orientation`, read again on every
 * `change` of it. The options give their loading values, which stay where the browser has no
 * `screen.orientation`.
 *
 * ```tsx
 * const orientation = createOrientation();
 * return <Show when={orientation.type().startsWith("portrait")}>Turn your device.</Show>;
 * ```
 */
export function createOrientation(options?: OrientationOptions): OrientationReturn {
  const loadingValue = {
    angle: accessUntracked(options?.defaultAngle) ?? 0,
    type: accessUntracked(options?.defaultType) ?? "landscape-primary",
  };
  const orientation = createBrowserValue<{ angle: number; type: OrientationType }>(
    readOn(
      () => lookUp(lookUp(window, "screen"), "orientation"),
      ["change"],
      (current) => ({ angle: current.angle, type: current.type }),
    ),
    { loadingValue },
  );
  return {
    angle: mapBrowserValue(orientation, ({ angle }) => angle),
    type: mapBrowserValue(orientation, ({ type }) => type),
  };
}
