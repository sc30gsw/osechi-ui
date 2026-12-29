import { createClickOutside } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  latest,
  onCleanup,
  onSettled,
  untrack,
} from "solid-js";
import { callEach } from "#/src/call-each.ts";
import { createFloating, type Floating } from "#/src/create-floating.ts";
import { enterFromWhereItIs, whenSettled } from "#/src/create-layer-motion.ts";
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
import { type Behaviour, createBehaviour, tooltip } from "#/src/headless.ts";
import { hearEscape } from "#/src/hear-escape.ts";
import { isGiven } from "#/src/is-given.ts";
import { escapeOpenModals } from "#/src/modal-escape.ts";
import type { PortalProps } from "#/src/portal.tsx";
import type { VariableProp } from "#/src/style-props.ts";
import { createTooltipFocus } from "#/src/tooltip-focus.ts";
import { useTooltipGroup } from "#/src/tooltip-group.tsx";
import { createTooltipHover } from "#/src/tooltip-hover.ts";
import { createTooltipMotion, type TooltipTransitionProps } from "#/src/tooltip-motion.ts";
import { createTooltipPress } from "#/src/tooltip-press.ts";
import {
  restingTooltip,
  type TooltipAsk,
  tooltipAfter,
  tooltipEvents,
  type TooltipState,
} from "#/src/tooltip-states.ts";
import { createTargetElement, describeWhile, type TooltipTarget } from "#/src/tooltip-target.ts";
import type { tooltipVariables } from "#/src/Tooltip.variables.ts";

/** @public */
export type TooltipEvents = {
  /** On unless `false`: a mouse or a pen on the target opens the tooltip. */
  hover?: boolean;
  /** On unless `false`: focus with a visible ring, as from the keyboard, opens the tooltip at once, whatever `openDelay` is. */
  focus?: boolean;
  /** Off unless `true`: a tap on the target opens the tooltip too, at once, while `hover` is on. */
  touch?: boolean;
  /** Off unless `true`: a press on the target opens and closes the tooltip, by mouse, touch, Enter or Space, and `hover` and `focus` do nothing. */
  click?: boolean;
};

/** @public */
export type TooltipMiddlewares = Omit<FloatingMiddlewares, "size" | "shift"> & {
  /** On unless `false`: the tooltip slides along the target to stay in view, no further than its target. Its padding is 8 unless given. */
  shift?: FloatingMiddlewares["shift"];
};

export type TooltipOwnProps = {
  /** What the tooltip says. */
  label: JSX.Element;
  /** The one element the tooltip is for, or a component that renders one. While the tooltip is shown, the element's `aria-describedby` also names it. */
  children?: JSX.Element;
  /** The element the tooltip is for, in place of `children`, which are then not rendered: the element, a selector for the first element that matches it, or a function that returns the element. A selector is followed as elements come and go. */
  target?: TooltipTarget | null;
  /** Whether the tooltip is shown. Giving it makes the tooltip controlled: the pointer, focus, presses, Escape and agents no longer change it. Once it is `undefined` again, the tooltip is closed until one of them opens it. */
  opened?: boolean;
  /** Whether the tooltip starts shown while `opened` is not given. */
  defaultOpened?: boolean;
  /** Milliseconds from the pointer entering the target to the tooltip opening, 0 unless given. */
  openDelay?: number;
  /** Milliseconds from the pointer leaving to the tooltip closing, 0 unless given. */
  closeDelay?: number;
  /** What opens the tooltip, `{ hover: true, focus: true, touch: false }` unless given. One that is left out keeps that value. */
  events?: TooltipEvents;
  /** On unless `false`: the pointer can move from the target onto the shown tooltip, and it stays. `false` lets the pointer pass through it, and it closes as the pointer leaves the target. */
  interactive?: boolean;
  /** On unless `false`: Escape closes the shown tooltip, wherever the focus is. */
  closeOnEscape?: boolean;
  /** On unless `false`: a press outside the target and the tooltip closes it. */
  closeOnClickOutside?: boolean;
  /** Shows no tooltip, whatever `opened` is. Without `opened`, one that was shown stays closed once `disabled` is off again. */
  disabled?: boolean;
  /** The side of the target the tooltip is on, `top` unless given, and the end it lines up with. In a right-to-left `DirectionProvider`, `left` and `right` change places, and `start` and `end` follow the direction. */
  position?: FloatingPosition;
  /** The pixels between the target and the tooltip, 5 unless given. A number grows by half of `arrowSize` while there is an arrow; an object is taken as it is. */
  offset?: number | FloatingOffsets;
  /** Called with the position the tooltip is at, each time it is another one: when it flips, when it flips back and when `position` changes while it is shown. */
  onPositionChange?: (position: FloatingPosition) => void;
  /** Which corrections of its place the tooltip takes: `flip` and `shift` unless given. The padding of `shift` is 8 unless given. */
  middlewares?: TooltipMiddlewares;
  /** Off unless `true`: on a target whose text wraps, the tooltip is placed beside one line of it instead of beside the box around all of them. */
  inline?: boolean;
  /** On unless `false`: the shown tooltip is hidden while its target is scrolled out of view. */
  hideDetached?: boolean;
  /** Draws an arrow that points at the target. */
  withArrow?: boolean;
  /** The arrow's width and height in pixels. */
  arrowSize?: number;
  /** The pixels between the arrow and the corner of the tooltip it is near. */
  arrowOffset?: number;
  /** The radius of the arrow's tip in pixels. */
  arrowRadius?: number;
  /** Where the arrow is on a tooltip that lines up with an end of its target: `side` puts it `arrowOffset` from the corner, `center` at the middle of the target, and `merge` makes it a triangle on the corner itself. On a tooltip with no `start` or `end` it is always at the middle of the target. */
  arrowPosition?: FloatingArrowPosition;
  /** Off unless `true`: the text wraps, in a tooltip no wider than 20rem or the page unless `w` or `maw` is given. Without it the tooltip is one line, however long. */
  multiline?: boolean;
  /** The tooltip's corners, `--tooltip-radius`: a key of the `radius` scale, a number of pixels or any CSS length; unless given, the theme's default radius, or with none the `xl` radius up to 2rem. */
  radius?: VariableProp<typeof tooltipVariables, "tooltip-radius">;
  /** The tooltip's `z-index`, 300 unless given. The shown tooltip is in the top layer, over the page whatever its `z-index`. */
  zIndex?: string | number;
  /** Keeps the tooltip in the document while it is closed. */
  keepMounted?: boolean;
  /** On unless `false`: the tooltip renders in a `Portal`, out of the element it is written in. The server writes nothing of a tooltip in a portal. */
  withinPortal?: boolean;
  /** The props of that `Portal`. */
  portalProps?: Omit<PortalProps, "children">;
  /** How the tooltip enters and leaves. Unless given, it grows out of its target in 150 milliseconds and leaves in 100. */
  transitionProps?: TooltipTransitionProps;
};

export const tooltipDefaults = {
  defaultOpened: false,
  openDelay: 0,
  closeDelay: 0,
  interactive: true,
  closeOnEscape: true,
  closeOnClickOutside: true,
  disabled: false,
  position: "top",
  offset: 5,
  inline: false,
  hideDetached: true,
  withArrow: false,
  arrowSize: 4,
  arrowOffset: 5,
  arrowRadius: 0,
  arrowPosition: "side",
  multiline: false,
  zIndex: 300,
  keepMounted: false,
  withinPortal: true,
} as const;

type TooltipInput = Readonly<
  WithDefaults<TooltipOwnProps, typeof tooltipDefaults> & { readonly id?: unknown }
>;

type SlotProps = NonNullable<Parameters<Behaviour<typeof tooltip>["present"]>[1]>;

export type TooltipBase = {
  readonly behaviour: Behaviour<typeof tooltip>;
  readonly floating: Floating;
  readonly mounted: () => boolean;
  readonly takesPointer: () => boolean;
  readonly contentProps: SlotProps;
  readonly givenTarget: () => HTMLElement | undefined;
  readonly targetRef: unknown;
  readonly panelId: () => string;
  readonly panelStyle: () => JSX.CSSProperties;
  readonly arrowStyle: () => JSX.CSSProperties;
};

const writtenOnTheTarget = ["type", "id", "role", "tabindex"];

const shiftPadding = 8;

function shiftWithRoom(
  shift: TooltipMiddlewares["shift"] = true,
): NonNullable<TooltipMiddlewares["shift"]> {
  if (shift === false) return false;
  return shift === true
    ? { padding: shiftPadding }
    : { ...shift, padding: shift.padding ?? shiftPadding };
}

export function createTooltipBase(props: TooltipInput): TooltipBase {
  let disposed = false;
  const generatedId = createUniqueId();
  const panelId = () => (typeof props.id === "string" ? props.id : generatedId);
  const direction = createDirection().dir;
  const group = useTooltipGroup();
  const controlled = () => isGiven(props.opened);

  const givenTarget = createTargetElement(() => props.target);
  const hasNoTarget = () => {
    const element = givenTarget();
    return Boolean(props.target) && element === undefined;
  };
  const targetSeen = createMemo((before: { readonly found: boolean } | undefined) => ({
    found: before?.found === true || !hasNoTarget(),
    lost: before?.found === true && hasNoTarget(),
  }));
  const isOff = () => props.disabled || targetSeen().lost;
  const keepsNothing = () => isOff() || controlled();

  let now: TooltipState = {
    ...restingTooltip,
    opened: untrack(() => props.defaultOpened && !props.disabled),
  };
  const [ownOpened, setOwnOpened] = createSignal(
    (before: boolean = now.opened) => {
      const rests = keepsNothing();
      return !rests && before;
    },
    { ownedWrite: true },
  );
  const [movesOn, setMovesOn] = createSignal(false, { ownedWrite: true });
  const wanted = () => !props.disabled && !hasNoTarget() && (props.opened ?? ownOpened());
  const shown = () => latest(wanted) && wanted();
  const [lingers, setLingers] = createSignal(
    (before: boolean = false) => {
      const isShown = shown();
      return before || isShown;
    },
    {
      ownedWrite: true,
    },
  );

  const floating = createFloating({
    opened: shown,
    rightToLeft: () => direction() === "rtl",
    position: () => positionIn(direction(), props.position),
    offset: () => props.offset,
    middlewares: () => ({
      flip: props.middlewares?.flip,
      shift: shiftWithRoom(props.middlewares?.shift),
      inline: props.middlewares?.inline ?? props.inline,
    }),
    arrow: createMemo(() =>
      props.withArrow ? { size: props.arrowSize, offset: props.arrowOffset } : undefined,
    ),
    asWideAsTarget: () => false,
    keepsSide: () => false,
    hidesDetached: () => props.hideDetached,
    positionChanged: (position) => untrack(() => props.onPositionChange)?.(position),
  });

  const delayFor = (change: "open" | "close", touch: boolean): number => {
    if (touch) return 0;
    if (group === null) return change === "open" ? props.openDelay : props.closeDelay;
    if (change === "close") return group.closeDelay();
    return group.isWarm() ? 0 : group.openDelay();
  };

  let waiting: ReturnType<typeof setTimeout> | undefined;

  const waitFor = (next: TooltipState, delay: number) => {
    clearTimeout(waiting);
    if (next.waits !== undefined) waiting = setTimeout(() => ask("delay-ends"), delay);
  };

  const member = { close: () => ask("group-moves-on") };

  const land = (next: TooltipState, touch = false, afterItsDelay = false) => {
    const before = now;
    if (next === before) return;
    now = next;
    if (next.waits !== before.waits) {
      waitFor(next, next.waits === undefined ? 0 : delayFor(next.waits, touch));
      if (next.waits === "open") group?.waits(member);
    }
    if (next.opened === before.opened) return;
    if (next.opened) group?.opened(member, afterItsDelay);
    else group?.closed(member);
  };

  const ask = (what: TooltipAsk, touch = false) => {
    if (disposed) return;
    const next = untrack(() =>
      tooltipAfter(what, now, {
        controlled: controlled(),
        disabled: isOff(),
        ...tooltipEvents(props.events ?? {}),
        openDelays: delayFor("open", touch) > 0,
        closeDelays: delayFor("close", touch) > 0,
        closeOnEscape: props.closeOnEscape,
        closeOnClickOutside: props.closeOnClickOutside,
      }),
    );
    if (next.opened !== now.opened) {
      setMovesOn(next.opened ? (group?.isWarm() ?? false) : what === "group-moves-on");
      setOwnOpened(next.opened);
    }
    untrack(() => land(next, touch, what === "delay-ends"));
  };

  onCleanup(() => {
    disposed = true;
    clearTimeout(waiting);
    group?.closed(member);
  });

  createEffect(keepsNothing, (rests) => {
    if (rests) land(restingTooltip);
  });
  createEffect(floating.target, (target, before) => {
    if (before !== undefined && before !== target) ask("target-goes");
  });
  onSettled(() => {
    if (now.opened) group?.opened(member, false);
  });

  createTooltipHover({
    floating,
    shown,
    interactive: () => props.interactive,
    heedsTouch: () => props.events?.touch ?? false,
    closesSoon: () => now.waits === "close",
    entered: (touch) => ask("pointer-enters", touch),
    moved: (touch, event) => {
      const hears = untrack(
        () => !controlled() && !isOff() && tooltipEvents(props.events ?? {}).opensOnHover,
      );
      if (hears && group?.isFirstToHear(event) !== false) ask("pointer-moves", touch);
    },
    left: (touch) => ask("pointer-leaves", touch),
  });
  createTooltipFocus({
    floating,
    arrived: () => ask("focus-arrives"),
    left: () => ask("focus-leaves"),
  });
  createTooltipPress(
    floating.target,
    () => props.events?.click ?? false,
    () => ask("press"),
  );
  createClickOutside(
    () => ask("outside-press"),
    ["pointerdown"],
    () => [floating.target(), floating.dropdown()],
    () => shown() && !controlled(),
  );
  createEffect(
    () => shown() && !controlled(),
    (listens) => {
      if (listens) return hearEscape(() => ask("escape"));
      return undefined;
    },
  );
  describeWhile(shown, floating.target, panelId);

  const reopening = enterFromWhereItIs(shown, floating.dropdown);
  const settled = whenSettled(shown, (open) => {
    const ended = open ? props.transitionProps?.onEntered : props.transitionProps?.onExited;
    callEach([open ? undefined : () => setLingers(false), ended]);
  });

  const behaviour = createBehaviour(tooltip, () => ({
    open: shown(),
    type: "description" as const,
    onOpenChangeComplete: (open) => {
      if (!open) reopening.hasLeft();
      if (!disposed) settled(open);
    },
    onOpenChange: (open, details) => {
      details.cancel();
      if (details.reason === "escape-key") escapeOpenModals(details.event);
      else if (details.source === "agent") ask(open ? "agent-open" : "agent-close");
    },
  }));

  const ofTheTarget: { readonly ref?: unknown } = {};
  const { root: trigger } = behaviour.bind(
    { root: ofTheTarget, part: () => ({}) },
    {
      root: {
        slot: "trigger",
        own: { ref: floating.setTarget },
        hears: () => false,
        bindsInThePage: { leaving: writtenOnTheTarget },
      },
    },
  );

  const motion = createTooltipMotion(
    () => props.transitionProps,
    () => sideOf(floating.position()),
    movesOn,
    shown,
  );

  return {
    behaviour,
    floating,
    mounted: createMemo(() => props.keepMounted || shown() || lingers()),
    takesPointer: () => props.interactive && shown(),
    contentProps: floating.contentProps,
    givenTarget,
    targetRef: untrack(() => trigger.ref),
    panelId,
    panelStyle: () => ({
      ...motion(),
      ...(props.withArrow &&
        mergedCornerStyle({
          position: floating.position(),
          arrowPosition: props.arrowPosition,
          rightToLeft: floating.rightToLeft(),
        })),
      "z-index": props.zIndex,
    }),
    arrowStyle: () =>
      floatingArrowStyle({
        position: floating.position(),
        arrowPosition: props.arrowPosition,
        size: props.arrowSize,
        offset: props.arrowOffset,
        radius: props.arrowRadius,
        rightToLeft: floating.rightToLeft(),
      }),
  };
}
