import type { OsechiColor } from "@osechi/core";
import {
  answerEscape,
  carrierOf,
  collapsible,
  createAskedValue,
  createBehaviour,
  createNamer,
  createParts,
  createPressOutside,
  createPanelDuration,
  createShownValue,
  defaultsOf,
  type ElementProps,
  extend,
  hearKeysInnermostFirst,
  isEscapeAnswered,
  modAttributes,
  rootVariablesOf,
  varsResolverOf,
  sizeMod,
  stableClass,
  useTheme,
  type VariableProp,
  withDefaults,
  withProps,
  writtenDuration,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createEffect, createUniqueId, untrack, useContext } from "solid-js";
import { expandingStatusLook } from "#/src/expanding-status-look.stylex.ts";
import { expandingStatusVariables } from "#/src/ExpandingStatus.variables.ts";
import { ExpandingStatusDetails } from "#/src/ExpandingStatusDetails.tsx";
import { ExpandingStatusTarget } from "#/src/ExpandingStatusTarget.tsx";
import {
  ExpandingStatusContext,
  type ExpandingStatusPart,
  type ExpandingStatusState,
} from "#/src/internal-expanding-status-context.ts";
import { createStatusSize } from "#/src/internal-expanding-status-size.ts";
import {
  askedFor,
  type EscapePlace,
  type ExpandingStatusAsk,
} from "#/src/internal-expanding-status-states.ts";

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
const raised = "[data-holds-details]";
const pressed = ":has(> button:enabled:active)";
const focused = ":has(> button:focus-visible)";
const forcedColors = "@media (forced-colors: active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const spring =
  "linear(0, 0.054, 0.181, 0.339, 0.499, 0.644, 0.766, 0.862, 0.933, 0.982, 1.013, 1.03, 1.038, 1.038, 1.034, 1.029, 1.023, 1.017, 1.012, 1.007, 1)";
const ink = `var(--expanding-status-text-color, ${tokens["--osechi-color-text"]})`;

const styles = stylex.create({
  root: {
    "--expanding-status-color": "initial",
    "--expanding-status-duration": tokens["--osechi-duration-normal"],
    "--expanding-status-ground": `var(--expanding-status-color, ${tokens["--osechi-color-overlay"]})`,
    "--expanding-status-height": tokens["--osechi-control-height-sm"],
    "--expanding-status-radius": "initial",
    "--expanding-status-surface": "var(--expanding-status-ground)",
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
    zIndex: {
      default: null,
      [raised]: 100,
      [atAnEdge]: 200,
      [`${raised}${atAnEdge}`]: 201,
    },
  },
  surface: {
    "--expanding-status-surface": {
      default: null,
      [pressed]: `color-mix(in oklab, var(--expanding-status-ground) 92%, ${ink})`,
    },
    backgroundColor: "var(--expanding-status-surface)",
    borderRadius: {
      default: `min(var(--expanding-status-radius, 999rem), var(--expanding-status-closed-height, 4rem) / 2)`,
      [opened]: expandingStatusLook.cardRadius,
    },
    bottom: { default: null, [`${measured}${atTheBottom}`]: 0 },
    boxShadow: { default: tokens["--osechi-shadow-sm"], [opened]: tokens["--osechi-shadow-md"] },
    boxSizing: "border-box",
    color: `var(--expanding-status-text-color, ${tokens["--osechi-color-text"]})`,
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
    marginInline: "auto",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", [focused]: "solid" },
    outlineWidth: focusRing.width,
    overflow: { default: null, [`${measured}${raised}`]: "clip" },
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
    width: { default: "fit-content", [measured]: "var(--expanding-status-shown-width)" },
    "::after": {
      borderRadius: "inherit",
      borderStyle: "solid",
      borderWidth: "0.0625rem",
      content: { default: null, [forcedColors]: '""' },
      inset: 0,
      pointerEvents: "none",
      position: "absolute",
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
    onChange?: (opened: boolean) => void;
    /** On unless `false`: a press outside closes the card. A press in a dropdown that renders in a `Portal` is outside too, so give a dropdown in the card `withinPortal={false}`. */
    closeOnClickOutside?: boolean;
    /** On unless `false`: Escape closes the card while the focus is in the component or nowhere. */
    closeOnEscape?: boolean;
    /** The milliseconds in which it grows or shrinks, those of `--osechi-duration-normal` unless given. The content that leaves fades in two fifths of them. Under `prefers-reduced-motion: reduce` nothing travels, and the contents fade in `--osechi-duration-fast`. */
    transitionDuration?: number;
    /** `static` leaves it where it is written. `top` and `bottom` fix it at that edge of the screen, inside the safe area. */
    position?: "static" | "top" | "bottom";
    /** The height while it is closed: a key of the `control-height` scale, `sm` unless given, or a length. A key sets the size of the text and the space beside it too. */
    size?: VariableProp<typeof expandingStatusVariables, "expanding-status-height">;
    /** The corners. Given, it rounds the closed status too, up to half its height. Unless given, the closed status has round ends, and the card has the theme's default radius or else the `3xl` radius, up to 2rem. */
    radius?: VariableProp<typeof expandingStatusVariables, "expanding-status-radius">;
    /** The background: a palette, a palette's shade or any CSS colour. Unless given, `--osechi-color-overlay`, the background of a dropdown. */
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

const rootVariables = rootVariablesOf(expandingStatusVariables, defaults, {
  variables: {
    "expanding-status-duration": ({ transitionDuration }) => writtenDuration(transitionDuration),
    "expanding-status-height": "size",
    "expanding-status-radius": "radius",
  },
});

export function ExpandingStatus(rawProps: ExpandingStatusProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const panelDuration = createPanelDuration();

  const [isOpened, setOpened] = createShownValue<boolean>({
    value: () => props.opened,
    defaultValue: () => props.defaultOpened,
    finalValue: false,
    onChange: (next) => props.onChange?.(next),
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
  const answersEscape = (event: KeyboardEvent, where: EscapePlace) => {
    if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return;
    if (!isEscapeAnswered(event) && ask(where)) answerEscape(event);
  };
  const depth = (useContext(ExpandingStatusContext)?.depth ?? 0) + 1;
  createEffect(isOpened, (open) =>
    open
      ? hearKeysInnermostFirst({
          depth,
          hears: (event) =>
            answersEscape(event, isNowhere(event.target) ? "escape-nowhere" : "escape-elsewhere"),
        })
      : undefined,
  );

  const generatedId = createUniqueId();
  const target = createNamer(() => `${generatedId}-target`);
  const measures = createStatusSize(isOpened);
  const state = (): ExpandingStatusState => ({
    measured: measures.isMeasured(),
    opened: isOpened(),
    position: props.position,
  });
  const size = () => sizeMod(props.size);
  const look = () => [size(), state(), { "holds-details": holdsDetails() }];

  const { root, part } = behaviour.bind(
    createParts(expandingStatusVariables, styles, props, {
      keep: [
        "children",
        "opened",
        "defaultOpened",
        "onChange",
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
        ...rootVariables.variables,
        "expanding-status-duration": ({ transitionDuration }) => panelDuration(transitionDuration),
      },
      mod: look,
      keptStyle: measures.style,
      attributesOf: {
        surface: () => modAttributes(look()),
      },
    }),
    {
      root: {
        slot: "root",
        own: {
          ref: (element: HTMLElement) => {
            measures.setStatus(element);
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
            depth,
            behaviour,
            opened: isOpened,
            ask,
            size,
            state,
            answersEscape,
            target,
            measures,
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
ExpandingStatus.varsResolver = varsResolverOf(expandingStatusVariables, defaults, rootVariables);
ExpandingStatus.extend = extend<ExpandingStatusProps>;
ExpandingStatus.withProps = withProps(ExpandingStatus);
