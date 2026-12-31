/**
 * Does nothing, for a callback that is required and not needed.
 *
 * @public
 */
export function noop(): void {}

type KeyHandler = (event: KeyboardEvent) => void;

/** @public */
export type CloseOnEscapeOptions = {
  /** Off, a key goes to `onKeyDown`. On unless given. */
  active?: boolean;
  /** Called after the callback at each Escape, such as to give the focus back. */
  onTrigger?: () => void;
  /** The handler of the keys while `active` is off or no callback is given. */
  onKeyDown?: KeyHandler;
};

/**
 * A handler for `onKeyDown` that calls `callback` when the key is Escape. It reads `active` once, so make it in the JSX: `onKeyDown={closeOnEscape(close, { active: opened() })}`.
 *
 * @public
 */
export function closeOnEscape(
  callback: KeyHandler | undefined,
  { active = true, onTrigger, onKeyDown = noop }: CloseOnEscapeOptions = {},
): KeyHandler {
  if (callback === undefined || !active) return onKeyDown;
  return (event) => {
    if (event.key !== "Escape") return;
    callback(event);
    onTrigger?.();
  };
}
