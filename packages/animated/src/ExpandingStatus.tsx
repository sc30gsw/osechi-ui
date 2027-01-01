import { createEnv, type OsechiColor } from "@osechi/core";
import {
  carrierOf,
  collapsible,
  createAskedValue,
  createBehaviour,
  createBorderBox,
  createParts,
  createPressOutside,
  createScreenWidth,
  createShownValue,
  defaultsOf,
  type ElementProps,
  extend,
  isEscapeAnswered,
  isNamedSize,
  sizeMod,
  stableClass,
  useTheme,
  type VariableProp,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { isServer, type JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createEffect, createSignal, createUniqueId, untrack } from "solid-js";
import { expandingStatusVariables } from "#/src/ExpandingStatus.variables.ts";
import { ExpandingStatusDetails } from "#/src/ExpandingStatusDetails.tsx";
import { ExpandingStatusTarget } from "#/src/ExpandingStatusTarget.tsx";
import {
  ExpandingStatusContext,
  type ExpandingStatusPart,
  type ExpandingStatusState,
} from "#/src/internal-expanding-status-context.ts";
import { shiftOf } from "#/src/internal-expanding-status-place.ts";
import { askedFor, type ExpandingStatusAsk } from "#/src/internal-expanding-status-states.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    ExpandingStatus: ExpandingStatusProps;
  }
}

const atTheTop = '[data-position="top"]';
const atTheBottom = '[data-position="bottom"]';
const atAnEdge = `:is(${atTheTop}, ${atTheBottom})`;
const measured = "[data-measured]";
const opened = "[data-opened]";
const pressed = ":has(> button:enabled:active)";
const focused = ":has(> button:focus-visible)";
const forcedColors = "@media (forced-colors: active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const spring =
  "linear(0, 0.054, 0.181, 0.339, 0.499, 0.644, 0.766, 0.862, 0.933, 0.982, 1.013, 1.03, 1.038, 1.038, 1.034, 1.029, 1.023, 1.017, 1.012, 1.007, 1)";
const ground = `var(--expanding-status-color, ${tokens["--osechi-color-overlay"]})`;
const ink = `var(--expanding-status-text-color, ${tokens["--osechi-color-text"]})`;

const styles = stylex.create({
  root: {
    "--expanding-status-color": "initial",
    "--expanding-status-duration": tokens["--osechi-duration-normal"],
    "--expanding-status-height": tokens["--osechi-control-height-sm"],
    "--expanding-status-radius": "initial",
    "--expanding-status-text-color": "initial",
    bottom: {
      default: null,
      [atTheBottom]: `calc(${tokens["--osechi-spacing-sm"]} + env(safe-area-inset-bottom, 0px))`,
    },
    boxSizing: "border-box",
    display: { default: "inline-block", [atAnEdge]: "block" },
    height: { default: null, [measured]: "var(--expanding-status-closed-height)" },
    insetInline: { default: null, [atAnEdge]: 0 },
    marginInline: { default: null, [atAnEdge]: "auto" },
    position: { default: "relative", [atAnEdge]: "fixed" },
    top: {
      default: null,
      [atTheTop]: `calc(${tokens["--osechi-spacing-sm"]} + env(safe-area-inset-top, 0px))`,
    },
    verticalAlign: "top",
    width: {
      default: null,
      [atAnEdge]: "fit-content",
      [measured]: "var(--expanding-status-closed-width)",
    },
    zIndex: { default: 1, [atAnEdge]: 200 },
  },
  surface: {
    backgroundColor: {
      default: ground,
      [pressed]: `color-mix(in oklab, ${ground} 92%, ${ink})`,
    },
    borderRadius: {
      default: `min(var(--expanding-status-radius, 999rem), var(--expanding-status-closed-height, 4rem) / 2)`,
      [opened]: `var(--expanding-status-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]})))`,
    },
    bottom: { default: null, [`${measured}${atTheBottom}`]: 0 },
    boxShadow: { default: tokens["--osechi-shadow-sm"], [opened]: tokens["--osechi-shadow-md"] },
    boxSizing: "border-box",
    color: ink,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: {
      default: tokens["--osechi-font-size-sm"],
      '[data-size="xs"]': tokens["--osechi-font-size-xs"],
      '[data-size="md"]': tokens["--osechi-font-size-md"],
      '[data-size="lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="xl"]': tokens["--osechi-font-size-xl"],
    },
    height: { default: null, [measured]: "var(--expanding-status-shown-height)" },
    left: { default: null, [measured]: "calc(50% + var(--expanding-status-shift, 0px))" },
    lineHeight: tokens["--osechi-line-height-sm"],
    outlineColor: {
      default: focusRing.color,
      [forcedColors]: { default: "CanvasText", [focused]: "Highlight" },
    },
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", [focused]: "solid", [forcedColors]: "solid" },
    outlineWidth: focusRing.width,
    overflow: { default: null, "[data-holds-details]": "clip" },
    position: { default: "relative", [measured]: "absolute" },
    scale: { default: null, [pressed]: "0.97" },
    top: { default: null, [`${measured}:not(${atTheBottom})`]: 0 },
    transitionDuration: {
      default: `var(--expanding-status-duration), var(--expanding-status-duration), var(--expanding-status-duration), var(--expanding-status-duration), var(--expanding-status-duration), ${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
      [reducedMotion]: tokens["--osechi-duration-fast"],
    },
    transitionProperty: {
      default: "width, height, border-radius, left, box-shadow, scale, background-color",
      [reducedMotion]: "background-color",
    },
    transitionTimingFunction: {
      default: `${spring}, ${spring}, ${spring}, ${spring}, ${tokens["--osechi-ease-out"]}, ${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}`,
      [reducedMotion]: tokens["--osechi-ease-out"],
    },
    translate: { default: null, [measured]: "-50%" },
    width: {
      default: null,
      [measured]: "var(--expanding-status-shown-width)",
    },
  },
});

export type ExpandingStatusProps = ElementProps<
  "div",
  typeof styles,
  {
    /** `ExpandingStatus.Target` with the short content, then `ExpandingStatus.Details` with the card's. */
    children?: JSX.Element;
    /** Whether the card is open. Giving it makes the component controlled: it opens and closes only when this changes. */
    opened?: boolean;
    /** Whether the card is open at first while `opened` is not given. */
    defaultOpened?: boolean;
    /** Called with the state that a press, Escape or an agent asks for. */
    onOpenedChange?: (opened: boolean) => void;
    /** On unless `false`: a press outside closes the card. A press in a dropdown that renders in a `Portal` is outside too, so give a dropdown in the card `withinPortal={false}`. */
    closeOnClickOutside?: boolean;
    /** On unless `false`: Escape closes the card while the focus is in the component or nowhere. */
    closeOnEscape?: boolean;
    /** The milliseconds of each movement, those of `--osechi-duration-normal` unless given. Under `prefers-reduced-motion: reduce` nothing travels, and the content fades. */
    transitionDuration?: number;
    /** `static` leaves it where it is written. `top` and `bottom` fix it at that edge of the screen, inside the safe area. The open card covers the page and moves nothing. */
    position?: "static" | "top" | "bottom";
    /** The height while it is closed: a key of the `control-height` scale, `sm` unless given, or a length. A key sets the size of the text and the space beside it too. */
    size?: VariableProp<typeof expandingStatusVariables, "expanding-status-height">;
    /** The corners of the card. Unless given they are the theme's default radius, or the `3xl` radius with none, and the closed status has round ends. */
    radius?: VariableProp<typeof expandingStatusVariables, "expanding-status-radius">;
    /** The background: a palette, a palette's shade or any CSS colour. Unless given it is that of an overlay. */
    color?: OsechiColor;
    /** The theme's `autoContrast` unless given. On, the text on `color` is the one that meets its contrast. `false` makes it the theme's white. */
    autoContrast?: boolean;
  },
  ExpandingStatusPart
>;

const defaults = defaultsOf<ExpandingStatusProps>(expandingStatusVariables)({
  closeOnClickOutside: true,
  closeOnEscape: true,
  position: "static",
});

const isNowhere = (target: EventTarget | null) =>
  target === document.body || target === document.documentElement;

const pixels = (length: number) => `${length}px`;

export function ExpandingStatus(rawProps: ExpandingStatusProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const env = createEnv();
  let status: HTMLElement | undefined;

  const [isOpened, setOpened] = createShownValue<boolean>({
    value: () => props.opened,
    defaultValue: () => props.defaultOpened,
    finalValue: false,
    onChange: (next) => props.onOpenedChange?.(next),
  });
  const asked = createAskedValue(isOpened, setOpened);
  const ask = (what: ExpandingStatusAsk) => {
    const next = untrack(() => askedFor(what, asked.now(), props));
    if (next === undefined) return false;
    asked.ask(next);
    return true;
  };

  const behaviour = createBehaviour(collapsible, () => ({
    open: isOpened(),
    onOpenChange: (open, change) => {
      change.cancel();
      if (change.reason === "trigger-press") ask("target-press");
      else asked.ask(open);
    },
  }));
  const holdsDetails = () =>
    isOpened() || behaviour.present("panel", () => ({ keepMounted: false }));

  const outside = createPressOutside(
    () => ask("outside-press"),
    () => isOpened() && props.closeOnClickOutside,
  );
  createEffect(isOpened, (open) => {
    if (!open) return;
    const heard = new AbortController();
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return;
        if (isNowhere(event.target) && !isEscapeAnswered(event)) ask("escape-nowhere");
      },
      heard,
    );
    return () => heard.abort();
  });

  const generatedId = createUniqueId();
  let givenId: () => string | undefined = () => undefined;
  const [targets, setTargets] = createSignal(0, { ownedWrite: true });

  const closed = createBorderBox();
  const card = createBorderBox();
  const screenWidth = createScreenWidth();
  const isMeasured = () => closed.width() > 0;
  const shown = () => (isOpened() && card.width() > 0 ? card : closed);
  const sizeStyle = (): JSX.CSSProperties =>
    isMeasured()
      ? {
          "--expanding-status-closed-height": pixels(closed.height()),
          "--expanding-status-closed-width": pixels(closed.width()),
          "--expanding-status-shown-height": pixels(shown().height()),
          "--expanding-status-shown-width": pixels(shown().width()),
        }
      : {};
  createEffect(
    () => ({
      closedWidth: closed.width(),
      position: props.position,
      screenWidth: screenWidth(),
      shownWidth: shown().width(),
    }),
    ({ shownWidth }) => {
      status?.style.setProperty("--expanding-status-shift", pixels(shiftOf(status, shownWidth)));
    },
  );
  const state = (): ExpandingStatusState => ({
    "data-measured": isMeasured() ? "" : undefined,
    "data-position": props.position,
  });
  const size = () => (isNamedSize(props.size) ? String(props.size) : undefined);

  const { root, part } = behaviour.bind(
    createParts(expandingStatusVariables, styles, props, {
      keep: [
        "children",
        "opened",
        "defaultOpened",
        "onOpenedChange",
        "closeOnClickOutside",
        "closeOnEscape",
        "transitionDuration",
        "position",
        "color",
        "autoContrast",
      ],
      color: {
        filled: { color: "--expanding-status-color", text: "--expanding-status-text-color" },
      },
      variables: {
        "expanding-status-duration": ({ transitionDuration }) => {
          if (env() === "test") return "0ms";
          return transitionDuration === undefined ? undefined : `${transitionDuration}ms`;
        },
        "expanding-status-height": "size",
        "expanding-status-radius": "radius",
      },
      mod: () => [sizeMod(props.size), { measured: isMeasured(), position: props.position }],
      keptStyle: sizeStyle,
      attributesOf: {
        surface: () => ({
          ...state(),
          "data-holds-details": holdsDetails() ? "" : undefined,
          "data-opened": isOpened() ? "" : undefined,
          "data-size": size(),
        }),
      },
    }),
    {
      root: {
        slot: "root",
        own: {
          ref: (element: HTMLElement) => {
            status = element;
            outside(element);
          },
        },
      },
    },
  );

  return (
    <div {...root}>
      <div {...part("surface")}>
        <ExpandingStatusContext
          value={{
            behaviour,
            opened: isOpened,
            ask,
            size,
            state,
            targetId: () => {
              targets();
              return givenId() ?? `${generatedId}-target`;
            },
            nameTarget: (given) => {
              givenId = given;
              if (!isServer) setTargets((count) => count + 1);
            },
            setSummary: closed.ref,
            setDetails: card.ref,
            carried: carrierOf("ExpandingStatus", props, theme, { passesUnstyled: true }),
          }}
        >
          {props.children}
        </ExpandingStatusContext>
      </div>
    </div>
  );
}

ExpandingStatus.Target = ExpandingStatusTarget;
ExpandingStatus.Details = ExpandingStatusDetails;
ExpandingStatus.classes = {
  root: stableClass("ExpandingStatus", "root"),
  surface: stableClass("ExpandingStatus", "surface"),
  target: stableClass("ExpandingStatus", "target"),
  summary: stableClass("ExpandingStatus", "summary"),
  details: stableClass("ExpandingStatus", "details"),
};
ExpandingStatus.extend = extend<ExpandingStatusProps>;
ExpandingStatus.withProps = withProps(ExpandingStatus);
