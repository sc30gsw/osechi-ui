import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, omit, Show, untrack } from "solid-js";
import { carrierOf } from "#/src/carried-styling.ts";
import { hearEscape } from "#/src/hear-escape.ts";
import { HoverCardContext, type HoverCardPart } from "#/src/hover-card-context.ts";
import { createHoverCardKeys } from "#/src/hover-card-keys.ts";
import { HoverCardGroup, useHoverCardGroup } from "#/src/hover-card-group.tsx";
import { HoverCardTarget } from "#/src/hover-card-target.tsx";
import { HoverCardDropdown } from "#/src/HoverCardDropdown.tsx";
import { createHoverOpener } from "#/src/hover-opener.ts";
import { answerEscape, isEscapeAnswered } from "#/src/modal-escape.ts";
import { createOptionsOnceLoaded } from "#/src/options-once-loaded.ts";
import type { StylesApiProps } from "#/src/part-props.ts";
import { givenPartStyles } from "#/src/part-sources.ts";
import { defaultsOf, extend, type WithDefaults, withDefaults, withProps } from "#/src/parts.ts";
import type { PopoverOwnProps } from "#/src/popover-base.ts";
import { usePopover } from "#/src/popover-context.ts";
import { Popover } from "#/src/popover.tsx";
import { stableClass } from "#/src/stable-class.ts";
import { classesOf } from "#/src/styles-api.ts";
import { useTheme } from "#/src/theme-context.ts";
import { createTooltipFocus } from "#/src/tooltip-focus.ts";
import { createTooltipHover } from "#/src/tooltip-hover.ts";
import { tooltipEvents } from "#/src/tooltip-states.ts";
import { describeWhile } from "#/src/tooltip-target.ts";

/** @public */
export type HoverCardEvents = {
  /** On unless `false`: a mouse or a pen on the target opens the card. */
  hover?: boolean;
  /** On unless `false`: focus with a visible ring, as from the keyboard, opens the card at once, whatever `openDelay` is. */
  focus?: boolean;
  /** Off unless `true`: a tap on the target opens the card too, at once, while `hover` is on. */
  touch?: boolean;
};

type HoverCardOwnProps = Omit<
  PopoverOwnProps,
  | "clickOutsideEvents"
  | "closeOnEscape"
  | "defaultOpened"
  | "onChange"
  | "opened"
  | "returnFocus"
  | "withRoles"
> & {
  /** Whether the card starts open. */
  initiallyOpened?: boolean;
  /** Milliseconds from the pointer entering the target to the card opening, 0 unless given. A `HoverCard.Group` has its own. */
  openDelay?: number;
  /** Milliseconds from the pointer leaving the target or the card to the card closing, 150 unless given. A `HoverCard.Group` has its own. */
  closeDelay?: number;
  /** What opens the card, `{ hover: true, focus: true, touch: false }` unless given. One that is left out keeps that value. */
  events?: HoverCardEvents;
  /** Keeps the card open while the pointer goes from the target to it, however slowly. Set it when the card holds links or buttons. Without it the pointer has `closeDelay` to get there. */
  interactive?: boolean;
  /** What the card is to its target. With `dialog` the target says what it opens with `aria-haspopup`, `aria-expanded` and `aria-controls`. With `tooltip`, for a card that only describes the target, the target names the open card in `aria-describedby`. */
  role?: "dialog" | "tooltip";
  /** On unless `false`: the target and the card have the ARIA attributes of `role`. */
  withRoles?: boolean;
  /** On unless `false`: Escape closes the card, wherever the focus is. Pressed inside the card, it gives focus back to where it was. */
  closeOnEscape?: boolean;
  /** Gives focus back to where it was each time the card closes. It does nothing while `focus` of `events` is on, as focus on the target would open the card again. */
  returnFocus?: boolean;
};

/** @public */
export type HoverCardProps = HoverCardOwnProps &
  Omit<
    StylesApiProps<{ readonly [Part in HoverCardPart]: unknown }, HoverCardOwnProps>,
    "mod" | "size"
  > & {
    /** `HoverCard.Target` and `HoverCard.Dropdown`. */
    children?: JSX.Element;
  };

const hoverCardDefaults = {
  closeDelay: 150,
  closeOnEscape: true,
  initiallyOpened: false,
  interactive: false,
  openDelay: 0,
  returnFocus: false,
  role: "dialog",
  withRoles: true,
} as const;

const defaults = defaultsOf<HoverCardProps>("HoverCard")(hoverCardDefaults);

const outsideEvents = ["pointerdown"] as const;

const ownKeys = [
  "attributes",
  "children",
  "classes",
  "closeDelay",
  "events",
  "initiallyOpened",
  "interactive",
  "openDelay",
  "role",
  "styles",
  "vars",
] as const;

type LoadedHoverCardProps = WithDefaults<HoverCardProps, typeof hoverCardDefaults>;

type Opener = ReturnType<typeof createHoverOpener>;

const eventsOf = (card: LoadedHoverCardProps) => tooltipEvents({ ...card.events, click: false });

function closeWithoutItsTarget(
  shown: () => boolean,
  target: () => HTMLElement | undefined,
  close: () => void,
): void {
  createEffect(target, (element, before) => {
    if (before !== undefined && before !== element) close();
  });
  createEffect(
    () => (shown() ? target() : undefined),
    (element) => {
      if (element === undefined) return;
      const observer = new IntersectionObserver(() => {
        if (element.getClientRects().length === 0) close();
      });
      observer.observe(element);
      return () => observer.disconnect();
    },
  );
}

function Provided(props: {
  readonly card: LoadedHoverCardProps;
  readonly opener: Opener;
}): JSX.Element {
  const theme = useTheme();
  const group = useHoverCardGroup();
  const { opener, card } = untrack(() => props);
  const { ask, now } = opener;
  const { floating, shown, dropdownId } = usePopover("HoverCard");
  const describes = () => card.withRoles && card.role === "tooltip";
  const holdsTheKeyboard = () => {
    const focused = document.activeElement;
    return (
      focused?.matches(":focus-visible") === true &&
      untrack(
        () =>
          eventsOf(card).opensOnFocus &&
          [floating.target(), floating.dropdown()].some((part) => part?.contains(focused)),
      )
    );
  };

  createTooltipHover({
    floating,
    shown,
    interactive: () => card.interactive,
    holdsOnThePanel: () => true,
    heedsTouch: () => card.events?.touch ?? false,
    closesSoon: () => now().waits === "close",
    entered: (touch) => ask("pointer-enters", touch),
    moved: (touch, event) => {
      const hears = untrack(() => eventsOf(card).opensOnHover);
      if (hears && group?.isFirstToHear(event) !== false) ask("pointer-moves", touch);
    },
    left: (touch) => {
      if (!now().opened || !holdsTheKeyboard()) ask("pointer-leaves", touch);
    },
  });
  createHoverCardKeys({ floating, shown, trapsFocus: () => card.trapFocus ?? false });
  createTooltipFocus({
    floating,
    arrived: () => ask("focus-arrives"),
    left: () => ask("focus-leaves"),
  });
  createEffect(
    () => shown() && card.closeOnEscape,
    (listens) => {
      if (!listens) return;
      return hearEscape(
        (event) => {
          const isInside = untrack(floating.dropdown)?.contains(document.activeElement);
          if (isInside === true || !now().opened || isEscapeAnswered(event)) return;
          answerEscape(event);
          ask("escape");
          untrack(() => card.onDismiss)?.();
        },
        { beforeThePage: true },
      );
    },
  );
  closeWithoutItsTarget(shown, floating.target, () => ask("target-goes"));
  describeWhile(() => shown() && describes(), floating.target, dropdownId);

  return (
    <HoverCardContext
      value={{
        describes,
        carried: carrierOf("HoverCard", card, theme, { passesUnstyled: true }),
      }}
    >
      {card.children}
    </HoverCardContext>
  );
}

function LoadedHoverCard(props: LoadedHoverCardProps): JSX.Element {
  const theme = useTheme();
  const [opened, setOpened] = createSignal(
    untrack(() => props.initiallyOpened),
    { ownedWrite: true },
  );
  const opener = createHoverOpener({
    startsOpen: untrack(opened),
    group: useHoverCardGroup(),
    openDelay: () => props.openDelay,
    closeDelay: () => props.closeDelay,
    settings: () => ({
      controlled: false,
      disabled: false,
      ...eventsOf(props),
      closeOnEscape: true,
      closeOnClickOutside: true,
    }),
    turns: setOpened,
  });
  return (
    <Popover
      {...omit(props, ...ownKeys)}
      attributes={{ overlay: props.attributes?.overlay }}
      classes={{
        overlay: [HoverCard.classes.overlay, classesOf(props.classes, theme(), props).overlay],
      }}
      styles={{ overlay: givenPartStyles(props, theme()).overlay }}
      clickOutsideEvents={outsideEvents}
      opened={opened()}
      returnFocus={props.returnFocus && !eventsOf(props).opensOnFocus}
      withRoles={props.withRoles && props.role === "dialog"}
      onChange={(next) => opener.ask(next ? "agent-open" : "escape")}
    >
      <Provided card={props} opener={opener} />
    </Popover>
  );
}

/** @public */
export function HoverCard(rawProps: HoverCardProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const optionsOnceLoaded = createOptionsOnceLoaded(props);
  return (
    <Show when={optionsOnceLoaded()}>
      <LoadedHoverCard {...props} />
    </Show>
  );
}

HoverCard.Target = HoverCardTarget;
HoverCard.Dropdown = HoverCardDropdown;
HoverCard.Group = HoverCardGroup;
HoverCard.classes = {
  dropdown: stableClass("HoverCard", "dropdown"),
  arrow: stableClass("HoverCard", "arrow"),
  overlay: stableClass("HoverCard", "overlay"),
};
HoverCard.extend = extend<HoverCardProps>;
HoverCard.withProps = withProps(HoverCard);
