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

/**
 * The pattern a masked value follows. In a string, each character that `tokens` names is a slot for
 * one character it matches, `\\` makes the next character a literal, `?` makes everything after it
 * optional, and any other character is a literal. A field that shows no empty slots ends before its
 * optional part while that holds no character. In a list, a regular expression is a slot and a string
 * is literals.
 */
export type MaskPattern = string | readonly (string | RegExp)[];

/** What one character of a mask string stands for: `{ h: /[0-9a-f]/ }`. */
export type MaskTokens = Readonly<Record<string, RegExp>>;

export type MaskFormat = {
  /** The pattern, such as `"(999) 999-9999"`. */
  mask: MaskPattern;
  /**
   * Tokens added to the default ones, or in place of them: `9` a digit, `a` a letter, `A` an
   * uppercase letter, `*` a letter or a digit, `#` a digit, `+` or `-`.
   */
  tokens?: MaskTokens;
  /**
   * What an empty slot shows, `"_"` by default. A longer string gives each position of the mask its
   * own character, such as `"DD/MM/YYYY"`. `null` and `""` show nothing after the value, and a space
   * for a slot that the value passed over.
   */
  slotChar?: string | null;
};

export type MaskFormatOptions = MaskFormat & {
  /** Gives another mask, tokens or slot character for a raw value, such as one per card brand. */
  modify?: (rawValue: string) => Partial<MaskFormat> | undefined;
  /** Changes each character that comes in before its slot tests it. */
  transform?: (char: string) => string;
};

export type MaskOptions = {
  /** The pattern, such as `"(999) 999-9999"`. A change of it fits the value again. */
  mask: MaybeAccessor<MaskPattern>;
  /** Tokens added to the default ones, or in place of them, as `formatMask` takes them. */
  tokens?: MaybeAccessor<MaskTokens | undefined>;
  /**
   * What an empty slot shows, `"_"` by default. A longer string gives each position of the mask its
   * own character, such as `"DD/MM/YYYY"`. `null` and `""` show nothing after the value, and a space
   * for a slot that the value passed over.
   */
  slotChar?: MaybeAccessor<string | null | undefined>;
  /** Shows the empty slots without focus and without a value too. Default `false`. */
  alwaysShowMask?: MaybeAccessor<boolean | undefined>;
  /**
   * Shows the empty slots on focus. Default `true`. With `false` they show with focus only while the
   * field has a value.
   */
  showMaskOnFocus?: MaybeAccessor<boolean | undefined>;
  /** Clears a value that is not complete when the field loses focus. Default `false`. */
  autoClear?: MaybeAccessor<boolean | undefined>;
  /**
   * Whether the field has `aria-invalid="true"`. Left out, the attribute stays what the consumer
   * wrote.
   */
  invalid?: MaybeAccessor<boolean | undefined>;
  /** Gives another mask, tokens or slot character for a raw value, such as one per card brand. */
  modify?: (rawValue: string) => Partial<MaskFormat> | undefined;
  /** Changes each character that comes in, once, before its slot tests it. */
  transform?: (char: string) => string;
  /** Called with the raw value and the shown one, each time a user or `reset` changes the raw value. */
  onChangeRaw?: (rawValue: string, maskedValue: string) => void;
  /**
   * Called with the text that shows without focus and the raw value when a change fills the last
   * required slot.
   */
  onComplete?: (maskedValue: string, rawValue: string) => void;
};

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

/**
 * What a debounced or throttled setter takes: the next value, or a function that returns it from
 * the value as it is when the request takes effect.
 */
export type PacedStateRequest<T> = T | ((current: T) => T);

/**
 * The effect of `createDebouncedEffect` and `createThrottledEffect`. The function it may return is
 * called before its next run and when the owner is disposed.
 */
export type PacedEffect<T> = (value: T) => void | (() => void);

/** The options of `createDebouncedState` and `createDebouncedValue`. */
export type DebounceOptions = {
  /** Take the first change at once, instead of after the wait. Default `false`. */
  leading?: MaybeAccessor<boolean | undefined>;
};

/** The system `createOs` finds; `"undetermined"` when the user agent names none of the others. */
export type OperatingSystem =
  | "undetermined"
  | "macos"
  | "ios"
  | "windows"
  | "android"
  | "linux"
  | "chromeos";

export type StorageReadOptions<T> = {
  /** The key the value is stored under. */
  key: string;
  /** The value where the storage holds none, or refuses to be read. */
  defaultValue?: ReadOnce<T>;
  /**
   * Turns the stored text into the value. Default `JSON.parse`, and the text itself where that
   * refuses it. An `undefined` it returns counts as no stored value.
   */
  deserialize?: (text: string) => T;
};

export type StorageWriteOptions<T> = {
  key: string;
  /** The value to store. An `undefined` removes the entry. */
  value: T;
  /** Turns the value into the text that is stored. Default `JSON.stringify`. */
  serialize?: (value: T) => string;
};

export type StorageRemoveOptions = {
  key: string;
};

export type StorageOptions<T> = {
  /**
   * The key the value is stored under. A change of it moves to the value of the new key. While it
   * is still loading the value waits, and `setValue` and `removeValue` throw Solid's
   * `NotReadyError` and change nothing. While Solid holds a change of it back for async work, both
   * act on the old key, and a change of that key, by them or by another hook, shows here only if
   * the key goes back to it.
   */
  key: MaybeAccessor<string>;
  /**
   * The value where the storage holds none, which is then stored. Read again when `key` changes,
   * when the value is removed and when it is set to `undefined`. Where it is needed and still
   * loading, the value waits for it.
   */
  defaultValue?: ReadAtReset<T>;
  /**
   * Whether a change made by another hook or another tab is followed. Default `true`, also while
   * it is still loading.
   */
  sync?: MaybeAccessor<boolean>;
  /** Turns a value into the text to store. Default `JSON.stringify`. */
  serialize?: (value: T) => string;
  /**
   * Turns the stored text into the value. Default `JSON.parse`, and the text itself where that
   * refuses it. An `undefined` it returns counts as no stored value.
   */
  deserialize?: (text: string) => T;
};

export type StorageReturn<T> = [
  value: BrowserValue<T>,
  setValue: (value: T | undefined | ((previous: T) => T | undefined)) => void,
  removeValue: () => void,
];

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

/**
 * The size of a splitter's pane. A number or a `%` string is flexible: it shares the space the
 * fixed panes leave. A `px` or `rem` string is fixed: it stays the same when the container resizes.
 */
export type SplitterPaneSize = number | `${number}%` | `${number}px` | `${number}rem`;

/** One pane of a splitter. A bare number is a percentage of the container. */
export type SplitterPanel = {
  /** The first size of the pane. */
  defaultSize: SplitterPaneSize;
  /** The smallest size, `0` by default. */
  min?: SplitterPaneSize;
  /** The largest size, no limit by default. */
  max?: SplitterPaneSize;
  /** Whether the pane can collapse to a size of 0, `false` by default. */
  collapsible?: boolean;
  /** The size below which a resize collapses the pane, `min` by default. */
  collapseThreshold?: SplitterPaneSize;
};

/** A pane with its sizes in the one unit a resize is computed in, percentages or pixels. */
export type SplitterResolvedPanel = {
  readonly defaultSize: number;
  readonly min: number;
  readonly max: number;
  readonly collapsible: boolean;
  readonly collapseThreshold: number;
};

export type SplitterRedistributeInput = {
  /** The sizes before the resize, in percentages, or in pixels in pixel mode. */
  sizes: number[];
  /** The panes, in the unit of `sizes`. */
  panels: readonly SplitterResolvedPanel[];
  /** The handle that moves, between the panes `handleIndex` and `handleIndex + 1`. */
  handleIndex: number;
  /** How far it moves, in the unit of `sizes`. A positive one grows the pane before the handle. */
  delta: number;
};

/** Which panes give the space a growing pane takes, or a function that returns the new sizes. */
export type SplitterRedistribute =
  | "nearest"
  | "equal"
  | ((input: SplitterRedistributeInput) => readonly number[]);

export type SplitterOptions = {
  /** The panes, two or more, in the order the page shows them. */
  panels: MaybeAccessor<readonly SplitterPanel[]>;
  /** The axis the panes lie along, `horizontal` by default. */
  orientation?: MaybeAccessor<"horizontal" | "vertical" | undefined>;
  /** While it reads anything but `undefined`, the sizes are controlled and these are they. */
  sizes?: Accessor<readonly SplitterPaneSize[] | undefined>;
  /** Called with the requested sizes, in the units that `sizes` of the splitter describes. */
  onSizeChange?: (sizes: readonly SplitterPaneSize[]) => void;
  /** Called when a drag of a handle first moves it. A press alone calls nothing. */
  onResizeStart?: (handleIndex: number) => void;
  /** Called when the drag ends, with the sizes it leaves. */
  onResizeEnd?: (handleIndex: number, sizes: readonly SplitterPaneSize[]) => void;
  /**
   * Called for each `collapsible` pane that a drag, a key, a double click or a command collapses or
   * expands, before `onSizeChange`. A size given by `setSizes` or `sizes` does not call it, and
   * neither does a container too small to leave the pane any room.
   */
  onCollapseChange?: (panelIndex: number, collapsed: boolean) => void;
  /**
   * Where a growing pane takes space from. Only its neighbour gives by default. `nearest` goes on
   * to the panes behind the neighbour once it is at its `min`, and `equal` takes the same amount
   * from each pane on that side. In each of the three a `collapsible` neighbour asked to go under
   * its `collapseThreshold` collapses, and with `nearest` and `equal` the panes behind it give what
   * the handle still asks for. A function returns the new sizes itself. It is read at each resize,
   * so pass a getter, `get redistribute() { return props.redistribute; }`, to change it.
   */
  redistribute?: SplitterRedistribute;
  /** How far an arrow key moves a handle, `1` by default, a percentage of the container. */
  step?: MaybeAccessor<SplitterPaneSize | undefined>;
  /** How far an arrow key moves it while Shift is pressed, `10` by default. */
  shiftStep?: MaybeAccessor<SplitterPaneSize | undefined>;
  /**
   * The text direction, by default the one the element of `ref` has on the page. With `rtl` a
   * horizontal splitter grows leftwards.
   */
  dir?: MaybeAccessor<"ltr" | "rtl" | undefined>;
  /** Whether a double click on a handle resets its two panes, `true` by default. */
  resetOnDoubleClick?: MaybeAccessor<boolean | undefined>;
  /** Whether the handles work, `true` by default. */
  enabled?: MaybeAccessor<boolean | undefined>;
};

export type SplitterHandleInput = {
  /** The handle between the panes `index` and `index + 1`. */
  index: number;
  /** Turns this handle off: no drag, no key and no double click. */
  disabled?: boolean;
};

export type SplitterHandleProps = {
  ref: RefSetter<HTMLElement>;
  role: "separator";
  /** The way the handle's own line runs: `vertical` between panes that lie side by side. */
  "aria-orientation": "horizontal" | "vertical";
  "aria-valuenow": number;
  "aria-valuemin": number;
  "aria-valuemax": number;
  "aria-disabled": "true" | undefined;
  tabindex: 0 | -1;
  onPointerDown: (event: PointerEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onDblClick: () => void;
  "data-active": "" | undefined;
  "data-orientation": "horizontal" | "vertical";
  "data-index": number;
  "data-disabled": "" | undefined;
};

export type SplitterReturn<E extends Element> = {
  /** Goes on the element that holds the panes and the handles. */
  ref: RefSetter<E>;
  /**
   * The size of each pane, in the unit of its `defaultSize`, until `setSizes` or the controlled
   * `sizes` give it one in another unit, which it then keeps.
   */
  sizes: Accessor<readonly SplitterPaneSize[]>;
  /**
   * Whether a resize is computed in pixels, because a pane, a step or a current size is in `px` or
   * `rem`. A pane sized in percent then shows its share of the space the others leave.
   */
  pixelMode: Accessor<boolean>;
  /** Whether each pane is collapsed: a `collapsible` one whose size is `0`. */
  collapsed: Accessor<readonly boolean[]>;
  /** The handle that is dragged, or `-1`. */
  activeHandle: Accessor<number>;
  /**
   * The attributes, the ref and the handlers of a handle. Spread the result in JSX, as in
   * `<div {...splitter.getHandleProps({ index: 0 })} />`: it reads the current values, so a result
   * kept in a variable does not change.
   */
  getHandleProps: (input: SplitterHandleInput) => SplitterHandleProps;
  /**
   * The flex styles that give the pane at this index its size, whatever it holds. Put them on the
   * pane inside a flex container, as in `<div style={splitter.getPaneStyle(0)} />`, with an
   * `overflow` for what a small pane has no room for.
   */
  getPaneStyle: (panelIndex: number) => JSX.CSSProperties;
  /** Asks for these sizes, one for each pane. */
  setSizes: (sizes: readonly SplitterPaneSize[]) => void;
  /**
   * Collapses a `collapsible` pane. Its space goes to the nearest open panes, the one before it
   * first, each up to its `max`. Nothing changes when they cannot hold all of it.
   */
  collapse: (panelIndex: number) => void;
  /**
   * Gives a collapsed pane the size it had, or its `defaultSize`, within its `min` and `max`. The
   * space comes from the panes that got it and then from the nearest ones, each down to its `min`.
   * With a size in `px` or `rem`, a pane sized in percent first takes the room that no pane uses.
   * Nothing changes when all of that is less than the `min` of the pane.
   */
  expand: (panelIndex: number) => void;
  toggleCollapse: (panelIndex: number) => void;
  /** Gives the two panes of a handle their default ratio, within the space they have together. */
  reset: (handleIndex: number) => void;
};

/**
 * How long to wait between two repeats, in milliseconds, or a function of how many times the hold
 * has run its callback.
 */
export type HoldRepeatInterval = number | ((count: number) => number | undefined);

/**
 * A hold repeats only while both `delay` and `interval` give a number. Both are read after each
 * run, so a change of them counts from the next wait. While one is loading, the hold does not
 * repeat.
 */
export type HoldRepeatOptions = {
  /** How long to wait after the first run before the second one, in milliseconds. */
  delay?: MaybeAccessor<number | undefined>;
  /** How long to wait between the runs that follow. */
  interval?: HoldRepeatInterval;
  /** Called before the first run. A `stop` in it prevents that run. */
  onStart?: () => void;
  /** Not called when the owner is disposed or a new `start` replaces the hold. */
  onStop?: () => void;
};
