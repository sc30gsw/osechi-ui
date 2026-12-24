import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

/**
 * An option that can change: the value itself, or an accessor that a primitive reads where it uses
 * it, so `() => props.max` stays live. A value whose type is a function cannot travel through it,
 * since it would be called.
 */
export type MaybeAccessor<T> = T | Accessor<T>;

declare const browserValue: unique symbol;

/**
 * An accessor of a value only the browser knows, such as whether a media query matches or the size
 * of an element. On the server, and while the page hydrates, it reads its loading value, so the
 * markup the server sent and the hydrated page agree. It reads the browser's value from the first
 * flush after hydration, and at once on a page that the browser renders alone. A value of an
 * element reads it only once its ref has an element and the owner's effects run. The brand is a
 * type only, so a plain accessor is not a `BrowserValue`.
 */
export type BrowserValue<T> = Accessor<T> & { readonly [browserValue]: T };

/**
 * An argument read once, untracked, when the primitive is created. Its name starts with `initial`,
 * `default` or `final`. It takes the value itself or an accessor, so `() => props.defaultValue`
 * forwards a prop without reading it at the top of a component. The accessor's value must be ready
 * by then: one that is still loading throws, and no `Loading` above waits for it. A value whose type
 * is a function cannot travel through it, since it would be called.
 */
export type ReadOnce<T> = T | Accessor<T>;

/**
 * An argument read like a `ReadOnce` one, and read again by the primitive's `reset`, as of the last
 * flush. A change of it does nothing until then.
 */
export type ReadAtReset<T> = T | Accessor<T>;

/**
 * The size and position of an element's box, as a resize observer reports them. `x`, `y`, `top`,
 * `left`, `bottom` and `right` are those of the content box, from `contentRect`. `width` and
 * `height` are the physical width and height of the box the observer watches, in any writing mode.
 */
export type ObserverRect = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly top: number;
  readonly left: number;
  readonly bottom: number;
  readonly right: number;
};

/**
 * The ref an element primitive returns. Put it on one element, alone or in a ref array:
 * `<div ref={[props.ref, trap]}>`. The primitive works on the latest element the page got through
 * the ref. It lets go of that element, and works on none until the next one arrives, once every
 * branch that gave it is gone, such as a `<Show>` that closes or a row a `<For>` drops, or once the
 * primitive's owner is disposed. An element that one branch hands to the next in one update stays.
 *
 * A ref called outside every branch, as in an event handler, an effect callback or `onSettled`,
 * keeps its element until the next such call. An element that code takes out of the page by hand,
 * as with `element.remove()`, stays too, since no branch went. `createEventListener` differs, as
 * its own doc says: its ref can be on several elements at once.
 */
export type RefSetter<E extends Element> = (element: E) => void;

/**
 * The options of `addEventListener`: `true` means `capture`. A primitive that takes them with an
 * event type reads both live. A change of the type, `capture`, `passive`, `once` or `signal` moves
 * the listener, removed with the options it was added with. Options equal by value, such as an
 * accessor that returns a new object each time, keep it in place, with no gap and no duplicate.
 * The listener is the function passed, so read anything that changes inside it.
 */
export type ListenerOptions = boolean | AddEventListenerOptions;

/** Each option is read when a key is pressed. */
export type HotkeyItemOptions = {
  /** Whether a match prevents the key's default action. Default `true`. */
  preventDefault?: boolean;
  /**
   * Compare the physical key, `event.code`, instead of the character, `event.key`, so a shortcut
   * survives a change of keyboard layout. `a` or `KeyA` then matches the code `KeyA`, and `1` or
   * `Digit1` matches `Digit1`, but not `Numpad1`.
   */
  usePhysicalKeys?: boolean;
};

/**
 * A hotkey, the handler it runs and its options: `["mod+K", openSearch]`. The hotkey is
 * case-insensitive and joins with `+` any of the modifiers `alt`, `ctrl`, `meta`, `shift` and
 * `mod`, which is Ctrl or Meta, to one key. A key is a character or a name such as `escape`
 * (`esc`), `enter`, `space`, `tab`, `backspace`, `delete`, `arrowup` (`up`), `plus` (`[plus]`),
 * `minus`, `asterisk` or `slash`. Of two keys the first counts, so `mod+S+A` is `mod+S`, and an
 * empty first key, as in `mod++S`, names no key and never matches.
 *
 * Each item whose hotkey matches runs, in the order of the list, and prevents the key's default
 * unless its options say otherwise. Matching is exact: every modifier the key carries must be
 * named, and every one named must be pressed, except `mod`, which takes Ctrl or Meta. A key whose
 * default is already prevented, or one pressed while an input method composes text, so confirming
 * a candidate with Enter, runs no item.
 */
export type HotkeyItem = readonly [
  hotkey: string,
  handler: (event: KeyboardEvent) => void,
  options?: HotkeyItemOptions,
];

/** The system `createOs` finds; `"undetermined"` when the user agent names none of the others. */
export type OperatingSystem =
  | "undetermined"
  | "macos"
  | "ios"
  | "windows"
  | "android"
  | "linux"
  | "chromeos";

/** Current transition state of `createCollapse` or `createHorizontalCollapse`. */
export type CollapseState = "entering" | "entered" | "exiting" | "exited";

/** Inline styles of the panel, keyed by CSS property name, such as `box-sizing`. */
export type CollapseStyle = JSX.CSSProperties;

export type CollapseOptions = {
  /** Whether the collapsible content is expanded. */
  expanded: MaybeAccessor<boolean>;
  /**
   * Transition duration in milliseconds; calculated from content size when omitted. With `0` the
   * panel changes at once: `onTransitionStart` is not called, and `onTransitionEnd` is.
   */
  transitionDuration?: MaybeAccessor<number | undefined>;
  /** Transition timing function; defaults to `ease`. */
  transitionTimingFunction?: MaybeAccessor<string | undefined>;
  /** Called when a transition ends, after `state` and the panel's styles have changed. */
  onTransitionEnd?: () => void;
  /**
   * Called when `expanded` changes, before `state` and the panel's styles change. Not called when
   * `transitionDuration` is `0`.
   */
  onTransitionStart?: () => void;
  /**
   * When `true`, the collapsed panel keeps its box, with a size of 0, instead of `display: none`.
   * The content stays in the DOM either way.
   */
  keepMounted?: MaybeAccessor<boolean | undefined>;
};

export type CollapsePropsInput = {
  /** Inline styles that win over `box-sizing: border-box` and give way to the collapse styles. */
  style?: CollapseStyle;
  /** Called with the panel element, once for each element. */
  ref?: RefSetter<HTMLElement>;
};

export type CollapseProps = {
  "aria-hidden": "true" | "false";
  inert: boolean;
  ref: RefSetter<HTMLElement>;
  onTransitionEnd: (event: TransitionEvent) => void;
  onTransitionCancel: (event: TransitionEvent) => void;
  style: CollapseStyle;
};

export type CollapseReturn = {
  /** Current collapse transition state. */
  state: Accessor<CollapseState>;
  /**
   * Returns the attributes, styles, ref and transition handlers of the panel element. Spread its
   * result in JSX, as in `<div {...collapse.getCollapseProps()} />`: it reads the current values, so
   * a result kept in a variable does not change.
   */
  getCollapseProps: (input?: CollapsePropsInput) => CollapseProps;
};

/** What a drag is doing, as its handler gets it. Each pair is `[x, y]`, in pixels. */
export type DragState = {
  /** Where the pointer is in the viewport. */
  readonly xy: readonly [x: number, y: number];
  /** Where the pointer went down. */
  readonly initial: readonly [x: number, y: number];
  /** How far the pointer is from where it went down, along the allowed axis. */
  readonly movement: readonly [x: number, y: number];
  /**
   * How far the pointer moved since the event before, along the allowed axis. It is `movement` on a
   * release before `threshold`.
   */
  readonly delta: readonly [x: number, y: number];
  /** `movement` without its sign. */
  readonly distance: readonly [x: number, y: number];
  /** The sign of `delta`: `-1`, `0` or `1`. */
  readonly direction: readonly [x: number, y: number];
  /**
   * The speed of the last move, in pixels per millisecond, without a sign. It is `0` on a release
   * more than 100 milliseconds after that move or before `threshold`, and on a cancel.
   */
  readonly velocity: readonly [x: number, y: number];
  /** How long the pointer has been down, in milliseconds. */
  readonly elapsedTime: number;
  /** Whether this is the first call of the gesture. */
  readonly first: boolean;
  /** Whether this is the last call of the gesture. */
  readonly last: boolean;
  /** Whether the drag goes on after this call. */
  readonly active: boolean;
  /** Whether the gesture was a tap. Only `filterTaps` makes it `true`. */
  readonly tap: boolean;
  /** Whether the browser ended the gesture, as when it scrolls the page instead. */
  readonly canceled: boolean;
  /** Ends the current gesture, and the handler is not called for it again. */
  readonly cancel: () => void;
  /** The pointer event behind this call. */
  readonly event: PointerEvent;
};

/** Where a floating window is: how far its left and top edges are from the viewport's, in pixels. */
export type FloatingWindowPosition = { readonly x: number; readonly y: number };

/**
 * How far a floating window is from edges of the viewport, in pixels. `left` wins over `right`, and
 * `top` over `bottom`.
 */
export type FloatingWindowEdges = {
  readonly top?: number;
  readonly left?: number;
  readonly right?: number;
  readonly bottom?: number;
};
