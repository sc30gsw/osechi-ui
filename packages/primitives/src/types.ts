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
 * forwards a prop without reading it at the top of a component. A value whose type is a function
 * cannot travel through it, since it would be called.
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
 * one character it matches, `\\` makes the next character a literal, `?` makes every slot after it
 * optional, and any other character is a literal. In a list, a regular expression is a slot and a
 * string is literals.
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
   * own character, such as `"DD/MM/YYYY"`. `null` and `""` show nothing from the first empty slot on.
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
   * own character, such as `"DD/MM/YYYY"`. `null` and `""` show nothing from the first empty slot on.
   */
  slotChar?: MaybeAccessor<string | null | undefined>;
  /** Shows the empty slots without focus and without a value too. Default `false`. */
  alwaysShowMask?: MaybeAccessor<boolean | undefined>;
  /**
   * Shows the empty slots on focus. Default `true`. With `false` they show from the first change
   * after the focus on, while the field has a value.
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
  /** Called with the raw value and the shown one, each time a user changes the raw value. */
  onChangeRaw?: (rawValue: string, maskedValue: string) => void;
  /** Called with the shown value and the raw one when a change fills the last required slot. */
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
