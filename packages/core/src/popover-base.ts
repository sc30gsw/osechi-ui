import { createClickOutside, createFocusReturn, createFocusTrap } from "@osechi/primitives";
import { type JSX, isServer } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  flush,
  merge,
  latest,
  onCleanup,
  untrack,
} from "solid-js";
import { createShownValue, whileFlushing } from "#/src/shown-value.ts";
import { callEach } from "#/src/call-each.ts";
import { createFloating, type Floating, type FloatingPoint } from "#/src/create-floating.ts";
import {
  createLayerMotion,
  createLayerTiming,
  createOpenSinceMount,
  createSettled,
  enterFromWhereItIs,
  layerTransitionWith,
} from "#/src/create-layer-motion.ts";
import type { WithDefaults } from "#/src/defaults.ts";
import { createDirection } from "#/src/direction.tsx";
import {
  type FloatingArrowPosition,
  floatingArrowStyle,
  mergedCornerStyle,
} from "#/src/floating-arrow.ts";
import type { FloatingMiddlewares } from "#/src/floating-middlewares.ts";
import {
  type FloatingOffsets,
  type FloatingPosition,
  positionIn,
  sideOf,
} from "#/src/floating-position.ts";
import { type Behaviour, createBehaviour, popover } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import { growsFromTheTarget, type LayerTransitionStyles } from "#/src/layer-motion.ts";
import { answerEscape, escapeOpenModals, isEscapeAnswered } from "#/src/modal-escape.ts";
import type { OverlayProps } from "#/src/Overlay.tsx";
import { usePopoverGroup } from "#/src/popover-group.tsx";
import { answerTo, isShown, type PopoverAsk } from "#/src/popover-states.ts";
import type { PortalProps } from "#/src/portal.tsx";
import type { popoverDropdownVariables } from "#/src/PopoverDropdown.variables.ts";
import { cssValue, type ScaleKey, type VariableProp } from "#/src/style-props.ts";
import { hearSwallowedPresses } from "#/src/swallowed-press.ts";
import type { TransitionName } from "#/src/transitions.ts";

/** @public */
export type PopoverTransitionProps = {
  /** A named transition, growing out of the target unless given, or the styles of one: the `opacity`, `transform` and `transform-origin` of its `in` and `out` sides, those of both in `common`, and the properties it transitions. */
  transition?: TransitionName | LayerTransitionStyles;
  /** The enter transition's length in milliseconds, 150 unless given. */
  duration?: number;
  /** The exit transition's length in milliseconds; `duration` unless given, and 100 when neither is. */
  exitDuration?: number;
  /** `--osechi-ease-smooth` unless given. */
  timingFunction?: string;
  /** Milliseconds to wait before the enter transition starts. */
  enterDelay?: number;
  /** Milliseconds to wait before the exit transition starts. */
  exitDelay?: number;
  /** Called once the enter transition has run, before `onEnterTransitionEnd`. */
  onEntered?: () => void;
  /** Called once the exit transition has run, before `onExitTransitionEnd`. */
  onExited?: () => void;
};

export type PopoverOwnProps = {
  /** Whether the dropdown is open. Giving it makes the Popover controlled: a press on the target then does nothing, and `onChange` asks for the change of a dismissal. */
  opened?: boolean;
  /** Whether the dropdown starts open while `opened` is not given. */
  defaultOpened?: boolean;
  /** Called with the state a press on the target, a right click on `Popover.ContextMenu`, a press outside, Escape or the opening of another `Popover` of its `Popover.Group` asks for. A change the app makes to `opened` does not call it. */
  onChange?: (opened: boolean) => void;
  /** Called each time the dropdown opens, whoever opens it. */
  onOpen?: () => void;
  /** Called each time the dropdown closes, whoever closes it. */
  onClose?: () => void;
  /** Called when a press outside or Escape closes the dropdown, or asks a controlled one to close. */
  onDismiss?: () => void;
  /** A Popover with `disabled` shows no dropdown, whatever `opened` is, a press on its target does nothing, and a right click on its `Popover.ContextMenu` shows the browser's menu. */
  disabled?: boolean;
  /** The side of the target the dropdown is on, and the end it lines up with. In a right-to-left `DirectionProvider`, `left` and `right` change places, and `start` and `end` follow the direction. */
  position?: FloatingPosition;
  /** The pixels between the target and the dropdown, 8 unless given. A number grows by half of `arrowSize` while there is an arrow; an object is taken as it is. */
  offset?: number | FloatingOffsets;
  /** Which corrections of its place the dropdown takes: `flip` and `shift` unless given. */
  middlewares?: FloatingMiddlewares;
  /** Called with the position the dropdown is at, each time it is another one: when it flips, when it flips back and when `position` changes while it is open. */
  onPositionChange?: (position: FloatingPosition) => void;
  /** On unless `false`: an open dropdown keeps the side it opened on. The next opening chooses again. `false` lets it flip each time its side loses its room. */
  preventPositionChangeWhenVisible?: boolean;
  /** On unless `false`: the open dropdown is hidden while its target is scrolled out of view. */
  hideDetached?: boolean;
  /** The dropdown's width: that of its content unless given, `target` for the width of the target, a number of pixels or any CSS length. */
  width?: number | "target" | (string & {});
  /** The dropdown's corners, `--popover-radius`: a key of the `radius` scale, a number of pixels or any CSS length; unless given, the theme's default radius, or with none the `3xl` radius up to 2rem. */
  radius?: VariableProp<typeof popoverDropdownVariables, "popover-radius">;
  /** The dropdown's shadow, `--popover-shadow`: a key of the `shadow` scale or any CSS box-shadow. */
  shadow?: VariableProp<
    typeof popoverDropdownVariables,
    "popover-shadow",
    ScaleKey<"shadow"> | (string & {})
  >;
  /** The dropdown's `z-index`, 300 unless given. The open dropdown is in the top layer, over the page whatever its `z-index`. */
  zIndex?: string | number;
  /** Draws an arrow that points at the target. */
  withArrow?: boolean;
  /** The arrow's width and height in pixels. */
  arrowSize?: number;
  /** The pixels between the arrow and the corner of the dropdown it is near, 24 unless given. */
  arrowOffset?: number;
  /** The radius of the arrow's tip in pixels. */
  arrowRadius?: number;
  /** Where the arrow is on a dropdown that lines up with an end of its target: `side` puts it `arrowOffset` from the corner, `center` at the middle of the target, and `merge` makes it a triangle on the corner itself. On a dropdown with no `start` or `end` it is always at the middle of the target. */
  arrowPosition?: FloatingArrowPosition;
  /** Draws an overlay over the page under the open dropdown. */
  withOverlay?: boolean;
  /** The props of that `Overlay`. */
  overlayProps?: OverlayProps;
  /** On unless `false`: a press outside the target and the dropdown closes it. A press in the portaled dropdown of a Popover inside this one is outside. */
  closeOnClickOutside?: boolean;
  /** The events that count as a press outside, `mousedown` and `touchstart` unless given. */
  clickOutsideEvents?: readonly (keyof DocumentEventMap)[];
  /** Hears those events in the capture phase, so an element that stops their propagation does not hide them. */
  clickOutsideCapture?: boolean;
  /** On unless `false`: Escape pressed in the dropdown closes it and gives focus back. An `onKeyDown` of `Popover.Dropdown` that prevents its default keeps it open, and a handler inside the dropdown does not. Escape pressed anywhere else, the target included, leaves it open. */
  closeOnEscape?: boolean;
  /** Moves focus into the open dropdown, to the element with `data-autofocus` or the first that takes it, and keeps Tab inside. */
  trapFocus?: boolean;
  /** Gives focus back to where it was, each time the dropdown closes, unless its `Popover.Group` closes it for another one. With `opened`, the app has to close it in the same update for that. Focus that the user or a handler has moved to another element outside the dropdown stays there. */
  returnFocus?: boolean;
  /** Keeps the dropdown in the document while it is closed. */
  keepMounted?: boolean;
  /** How a kept closed dropdown is hidden: `activity` by its `hidden` attribute, `display-none` also by `display: none` in its style. */
  keepMountedMode?: KeepMountedMode;
  /** On unless `false`: the dropdown renders in a `Portal`, out of the element it is written in. The server writes nothing of a dropdown in a portal. An open dropdown is over the page either way. */
  withinPortal?: boolean;
  /** The props of that `Portal`. */
  portalProps?: Omit<PortalProps, "children">;
  /** How the dropdown enters and leaves. Unless given, it grows out of its target from 90% of its size in 150 milliseconds and leaves in 100. */
  transitionProps?: PopoverTransitionProps;
  /** Called once the enter transition has run. A Popover that mounts open runs none. */
  onEnterTransitionEnd?: () => void;
  /** Called once the exit transition has run. */
  onExitTransitionEnd?: () => void;
  /** The target's id, and the start of the dropdown's, which ends in `-dropdown`. */
  id?: string;
  /** On unless `false`: the dropdown is a dialog named by its target, and the target says so with its ARIA attributes. */
  withRoles?: boolean;
};

export const popoverDefaults = {
  position: "bottom",
  offset: 8,
  width: "max-content",
  arrowSize: 7,
  arrowOffset: 24,
  arrowRadius: 0,
  arrowPosition: "side",
  closeOnClickOutside: true,
  clickOutsideCapture: false,
  closeOnEscape: true,
  withinPortal: true,
  keepMounted: false,
  keepMountedMode: "activity",
  trapFocus: false,
  returnFocus: false,
  withRoles: true,
  withArrow: false,
  withOverlay: false,
  hideDetached: true,
  preventPositionChangeWhenVisible: true,
  disabled: false,
  zIndex: 300,
} as const;

const outsideEvents = ["mousedown", "touchstart"] as const;

const defaultTiming = { duration: 150, exitDuration: 100 } as const;

const overlayDuration = 250;

type PopoverInput = Readonly<
  WithDefaults<PopoverOwnProps, typeof popoverDefaults> & { variant?: string }
>;

type SlotProps = NonNullable<Parameters<Behaviour<typeof popover>["present"]>[1]>;

export type PopoverBase = {
  readonly behaviour: Behaviour<typeof popover>;
  readonly floating: Floating;
  readonly opened: () => boolean;
  readonly shown: () => boolean;
  readonly mountsDropdown: () => boolean;
  readonly hiddenByStyle: () => boolean;
  readonly contentProps: SlotProps;
  readonly setDropdown: (element: HTMLElement) => void;
  readonly keyPressed: (event: KeyboardEvent) => void;
  readonly opensAt: (point: FloatingPoint) => void;
  readonly takesContextPresses: (area: HTMLElement) => () => void;
  readonly targetId: () => string;
  readonly dropdownId: () => string;
  readonly nameDropdown: (given: () => string | undefined) => void;
  readonly nameOf: (label: () => unknown) => () => string | undefined;
  readonly look: PopoverInput;
  readonly dropdownStyle: () => JSX.CSSProperties;
  readonly arrowStyle: () => JSX.CSSProperties;
  readonly overlayTiming: () => { readonly duration: number; readonly exitDuration: number };
};

const innermostDropdown = new WeakMap<Event, HTMLElement>();

function isInAModalInside(dropdown: HTMLElement | undefined, target: EventTarget | null): boolean {
  const modal = target instanceof Element && target.closest('[aria-modal="true"]');
  return modal instanceof Element && !modal.contains(dropdown ?? null);
}

const isFocusLost = () =>
  document.activeElement === null || document.activeElement === document.body;

const closesAtOnce = (open: () => boolean) => () => latest(open) && open();

export function createPopoverBase(props: PopoverInput): PopoverBase {
  let disposed = false;
  onCleanup(() => {
    disposed = true;
  });
  const generatedId = createUniqueId();
  const targetId = () => props.id ?? generatedId;
  const [named, setNamed] = createSignal<{ readonly id: () => string | undefined }>(
    { id: () => undefined },
    { ownedWrite: true },
  );
  const dropdownId = () => named().id() ?? `${targetId()}-dropdown`;
  const direction = createDirection().dir;
  const [openedOnceLoaded, setOpened, controlled] = createShownValue({
    value: () => props.opened,
    defaultValue: () => props.defaultOpened,
    finalValue: false,
    onChange: (next: boolean) => untrack(() => props.onChange)?.(next),
  });
  const opened = closesAtOnce(openedOnceLoaded);
  const shown = closesAtOnce(() => isShown(openedOnceLoaded(), props.disabled));

  const transition = () => layerTransitionWith(defaultTiming, props.transitionProps);
  const timing = createLayerTiming(transition);
  const movesAtOnce = (opens: boolean) =>
    timing.durationOf(opens) === 0 && timing.delayOf(opens) === undefined;
  const transitionEnds = (opens: boolean) =>
    opens
      ? [props.transitionProps?.onEntered, props.onEnterTransitionEnd]
      : [props.transitionProps?.onExited, props.onExitTransitionEnd];
  let awaitsTheEndOf: boolean | undefined;

  let toldAfterTheRequest: (() => void)[] | undefined;
  let wasOpen: boolean | undefined;
  createEffect(opened, (isOpen) => {
    const changes = wasOpen !== undefined && wasOpen !== isOpen;
    wasOpen = isOpen;
    if (!changes) return;
    const told = untrack(() => {
      const endsAtOnce = !props.disabled && movesAtOnce(isOpen);
      awaitsTheEndOf = props.disabled || endsAtOnce ? undefined : isOpen;
      return [...(endsAtOnce ? transitionEnds(isOpen) : []), isOpen ? props.onOpen : props.onClose];
    });
    const tell = () => callEach(told);
    if (toldAfterTheRequest === undefined) tell();
    else toldAfterTheRequest.push(tell);
  });

  const floating = createFloating({
    opened: shown,
    rightToLeft: () => direction() === "rtl",
    position: () => positionIn(direction(), props.position),
    offset: () => props.offset,
    middlewares: () => props.middlewares,
    arrow: () =>
      props.withArrow ? { size: props.arrowSize, offset: props.arrowOffset } : undefined,
    asWideAsTarget: () => props.width === "target",
    keepsSide: () => props.preventPositionChangeWhenVisible,
    hidesDetached: () => props.hideDetached,
    positionChanged: (position) => untrack(() => props.onPositionChange)?.(position),
  });

  const reopening = enterFromWhereItIs(shown, floating.dropdown);

  let closedByGroup = false;
  const giveFocusBack = createFocusReturn({
    opened: shown,
    shouldReturnFocus: () => props.returnFocus && !closedByGroup,
    surface: floating.dropdown,
  });

  const trap = createFocusTrap(() => shown() && props.trapFocus);

  const ask = (what: PopoverAsk): boolean => {
    const { asksFor, dismisses, returnsFocus } = untrack(() =>
      answerTo(what, latest(openedOnceLoaded), {
        controlled: controlled(),
        disabled: disposed || props.disabled,
        closeOnEscape: props.closeOnEscape,
        closeOnClickOutside: props.closeOnClickOutside,
      }),
    );
    if (asksFor === undefined) return false;
    const outer = toldAfterTheRequest;
    const later = outer ?? [];
    toldAfterTheRequest = later;
    const focused = document.activeElement;
    const returnFocus = () => {
      if (document.activeElement === focused || isFocusLost()) giveFocusBack();
    };
    callEach([
      () => setOpened(asksFor),
      dismisses ? untrack(() => props.onDismiss) : undefined,
      returnsFocus ? returnFocus : undefined,
      () => {
        toldAfterTheRequest = outer;
        if (outer === undefined) callEach(later);
      },
    ]);
    return true;
  };

  const group = usePopoverGroup();
  const member = {
    close: () => {
      closedByGroup = untrack(() => whileFlushing(() => ask("group-close")));
      queueMicrotask(() => {
        if (untrack(shown)) closedByGroup = false;
      });
    },
  };
  createEffect(createMemo(shown), (isOpen) => {
    if (!isOpen) return;
    closedByGroup = false;
    group?.opened(member);
    return () => group?.left(member);
  });

  const contextAreas = new Set<EventTarget>();
  const isContextPress = (event: Event) =>
    event instanceof MouseEvent &&
    event.button === 2 &&
    event.composedPath().some((node) => contextAreas.has(node));

  const pressedOutside = (press: Event) => {
    if (isContextPress(press) || !ask("outside-press") || !untrack(() => props.returnFocus)) return;
    setTimeout(() => {
      if (isFocusLost() && !untrack(shown)) giveFocusBack();
    });
  };
  const outsideEventsAsked = () => [...(props.clickOutsideEvents ?? outsideEvents)];
  const inside = () => {
    const target = floating.target();
    const area = floating.area();
    return target === undefined && area !== undefined
      ? [floating.dropdown()]
      : [target, floating.dropdown()];
  };

  createClickOutside(
    pressedOutside,
    outsideEventsAsked,
    inside,
    shown,
    () => props.clickOutsideCapture,
  );

  createEffect(
    () => shown() && outsideEventsAsked().includes("mousedown"),
    (hears) => {
      if (!hears) return;
      return hearSwallowedPresses((press) => {
        const path: readonly unknown[] = press.composedPath();
        const isInside = untrack(inside).some((node) => path.includes(node));
        if (isInside) return;
        const [target, dropdown] = untrack(() => [floating.target(), floating.dropdown()] as const);
        const holdsFocus = () => dropdown?.contains(document.activeElement) === true;
        const heldFocus = holdsFocus();
        callEach([() => pressedOutside(press), flush]);
        if (heldFocus && (holdsFocus() || isFocusLost()) && !untrack(shown)) {
          target?.focus({ preventScroll: true });
        }
      });
    },
  );

  const [hasLeft, setHasLeft] = createSignal<boolean>((before) => !shown() && (before ?? true), {
    ownedWrite: true,
  });

  const ended = createSettled(shown, (open) => {
    if (!open) setHasLeft(true);
    const isAwaited = awaitsTheEndOf === open;
    awaitsTheEndOf = undefined;
    if (isAwaited) callEach(transitionEnds(open));
  });

  const behaviour = createBehaviour(popover, () => ({
    open: shown(),
    onOpenChangeComplete: (open) => {
      if (!open) reopening.hasLeft();
      ended(open);
    },
    onOpenChange: (open, details) => {
      details.cancel();
      const { reason, event } = details;
      if (reason === "trigger-press") ask("target-press");
      else if (reason === "back") ask("back");
      else if (reason === "imperative") ask(open ? "agent-open" : "agent-close");
      else if (reason === "escape-key") escapeOpenModals(event);
    },
  }));

  const keyPressed = (event: KeyboardEvent) => {
    if (disposed || event.key !== "Escape" || event.isComposing || isEscapeAnswered(event)) return;
    if (isInAModalInside(untrack(floating.dropdown), event.target)) return;
    if (ask("escape-inside")) answerEscape(event);
  };

  const contentProps = () =>
    merge(floating.contentProps(), {
      get keepMounted() {
        return props.keepMounted;
      },
      initialFocus: "none" as const,
      finalFocus: "none" as const,
    });

  const motion = createLayerMotion(
    () => ({ transition: growsFromTheTarget(sideOf(floating.position())), ...transition() }),
    createOpenSinceMount(shown),
    timing,
  );

  return {
    behaviour,
    floating,
    opened,
    shown,
    mountsDropdown: createMemo(() => !props.disabled && behaviour.present("content", contentProps)),
    hiddenByStyle: () =>
      floating.detached() ||
      (props.keepMounted && props.keepMountedMode === "display-none" && !shown() && hasLeft()),
    contentProps,
    setDropdown: (element) => {
      floating.setDropdown(element);
      trap(element);
      element.addEventListener(
        "keydown",
        (event) => {
          if (event.key !== "Escape" || !untrack(() => shown() && props.closeOnEscape)) return;
          innermostDropdown.set(event, element);
          setTimeout(() => {
            if (innermostDropdown.get(event) === element) keyPressed(event);
          });
        },
        { capture: true },
      );
    },
    keyPressed,
    opensAt: (point) => {
      floating.pointAt(point);
      ask("context-press");
    },
    takesContextPresses: (area) => {
      contextAreas.add(area);
      return () => contextAreas.delete(area);
    },
    targetId,
    dropdownId,
    nameDropdown: (id) => {
      if (!isServer) setNamed({ id });
    },
    nameOf: (label) => () => {
      const given = label();
      return given === undefined ? targetId() : undefined;
    },
    look: props,
    dropdownStyle: () => {
      const room = floating.room();
      return {
        ...motion(),
        ...(props.withArrow &&
          mergedCornerStyle({
            position: floating.position(),
            arrowPosition: props.arrowPosition,
            rightToLeft: floating.rightToLeft(),
          })),
        width:
          props.width === "target"
            ? "var(--anchor-width)"
            : String(cssValue({ kind: "length" }, props.width)),
        "z-index": props.zIndex,
        ...(room && { "max-width": `${room.width}px`, "max-height": `${room.height}px` }),
      };
    },
    arrowStyle: () =>
      floatingArrowStyle({
        position: floating.position(),
        arrowPosition: props.arrowPosition,
        size: props.arrowSize,
        offset: props.arrowOffset,
        radius: props.arrowRadius,
        rightToLeft: floating.rightToLeft(),
      }),
    overlayTiming: () => {
      const given = props.transitionProps;
      if (given === undefined) return defaultTiming;
      const duration = given.duration ?? overlayDuration;
      return { duration, exitDuration: given.exitDuration ?? duration };
    },
  };
}
