const elevations = { app: 100, modal: 200, popover: 300, overlay: 400, max: 9999 } as const;

/** @public */
export type OsechiElevation = keyof typeof elevations;

/**
 * The `z-index` the library's parts take: `app` 100, `modal` 200, `popover` 300, `overlay` 400 and `max` 9999. An open Modal, Drawer or Popover is in the browser's top layer, over all of these.
 *
 * @public
 */
export function getDefaultZIndex(level: OsechiElevation): number {
  return elevations[level];
}
