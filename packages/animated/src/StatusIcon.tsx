import type { OsechiColor } from "@osechi/core";
import {
  createBehaviour,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  progress,
  sizeMod,
  stableClass,
  type VariableProp,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createMemo } from "solid-js";
import { statusIconVariables } from "#/src/StatusIcon.variables.ts";
import type { WorkStatus } from "#/src/types.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    StatusIcon: StatusIconProps;
  }
}

const turn = stylex.keyframes({
  from: { transform: "rotate(0deg)" },
  to: { transform: "rotate(360deg)" },
});

const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";
const fade = tokens["--osechi-duration-fast"];
const move = tokens["--osechi-duration-normal"];
const color = "var(--status-icon-color, currentColor)";
const colorOnTheDisc = "var(--status-icon-symbol-color, Canvas)";

const styles = stylex.create({
  root: {
    "--status-icon-color": "var(--osechic-shade-filled)",
    "--status-icon-size": tokens["--osechi-loader-size-md"],
    "--status-icon-symbol-color": "var(--osechic-shade-contrast)",
    display: "inline-flex",
    flexShrink: 0,
    height: "var(--status-icon-size)",
    width: "var(--status-icon-size)",
  },
  svg: {
    display: "block",
    height: "100%",
    width: "100%",
  },
  ring: {
    stroke: { default: color, [forcedColors]: "CanvasText" },
    transitionDuration: fade,
    transitionProperty: { default: "stroke-opacity, stroke", [reducedMotion]: "none" },
  },
  arc: {
    animationDuration: "0.75s",
    animationIterationCount: "infinite",
    animationName: {
      default: null,
      "[data-turns]": { default: turn, [reducedMotion]: "none" },
    },
    animationPlayState: { default: "paused", "[data-shown]": "running" },
    animationTimingFunction: "linear",
    stroke: { default: color, [forcedColors]: "CanvasText" },
    transformBox: "fill-box",
    transformOrigin: "center",
    transitionDelay: {
      default: `0s, ${fade}, 0s`,
      "[data-shown]": "0s",
      "[data-closing]": `${move}, 0s, 0s`,
    },
    transitionDuration: {
      default: `${fade}, 0s, ${fade}`,
      "[data-shown]": `${fade}, ${move}, ${fade}`,
      "[data-closing]:not([data-shown])": `0s, ${move}, ${fade}`,
    },
    transitionProperty: {
      default: "stroke-opacity, stroke-dasharray, stroke",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  disc: {
    fill: { default: color, [forcedColors]: "CanvasText" },
    transitionDelay: { default: "0s", "[data-closing]": `calc(${move} - ${fade}), 0s` },
    transitionDuration: fade,
    transitionProperty: { default: "fill-opacity, fill", [reducedMotion]: "none" },
  },
  symbol: {
    stroke: {
      default: color,
      "[data-on-disc]": colorOnTheDisc,
      [forcedColors]: { default: "CanvasText", "[data-on-disc]": "Canvas" },
    },
    transitionDelay: {
      default: `0s, ${fade}, 0s`,
      "[data-shown]": "0s",
      "[data-closing]": `${move}, ${move}, 0s`,
    },
    transitionDuration: {
      default: `${fade}, 0s, ${fade}`,
      "[data-closing]": `0s, ${move}, ${fade}`,
    },
    transitionProperty: {
      default: "stroke-opacity, stroke-dashoffset, stroke",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
});

export type StatusIconProps = ElementProps<
  "span",
  typeof styles,
  {
    /** How the work stands. A change from `running` to `done` closes the ring and draws the check. Every other change is a short fade, and with `prefers-reduced-motion: reduce` each one shows at once. */
    status: WorkStatus;
    /** What a screen reader reads, such as `"Upload done"`. Leave it out when text beside the icon tells the status: the icon is then hidden from a screen reader. A change of it is not announced. */
    label?: string;
    /** How much of the work is done, from 0 to 100. While `status` is `running` the ring fills to it and does not turn, and with a `label` the icon is a `progressbar`. A value outside that range is drawn and read as its nearest end. */
    value?: number;
    /** Width and height: a key of the `loader-size` scale (`xs` to `xl`), a number of pixels or any CSS length. */
    size?: VariableProp<typeof statusIconVariables, "status-icon-size">;
    /** A palette, a palette's shade or any CSS colour. The primary palette unless given, in every status. */
    color?: OsechiColor;
    children?: never;
  }
>;

const defaults = defaultsOf<StatusIconProps>(statusIconVariables)({});

type Shape =
  | "ring"
  | "dashedRing"
  | "turningArc"
  | "filledArc"
  | "disc"
  | "check"
  | "mark"
  | "cross";
type Scene = WorkStatus | "filling";

const scenes = {
  waiting: { ring: 1 },
  running: { turningArc: 1 },
  filling: { ring: 0.3, filledArc: 1 },
  done: { disc: 1, check: 1 },
  failed: { disc: 1, mark: 1 },
  cancelled: { dashedRing: 1, cross: 1 },
} as const satisfies Record<Scene, Partial<Record<Shape, number>>>;

const whole = 100;
const turningShare = 30;
const undrawn = 12;

const ringShape = {
  cx: 12,
  cy: 12,
  r: 10,
  fill: "none",
  stroke: color,
  "stroke-width": 2,
} as const;
const arcShape = {
  d: "M12 2.4a9.6 9.6 0 1 1 0 19.2a9.6 9.6 0 1 1 0-19.2",
  pathLength: whole,
  fill: "none",
  stroke: color,
  "stroke-width": 2.8,
  "stroke-linecap": "round",
} as const;
const symbolShape = {
  fill: "none",
  "stroke-width": 2.25,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
} as const;

function shareOf(value: number | undefined): number {
  return value === undefined ? 0 : Math.min(Math.max(value, 0), whole);
}

type Change = { readonly scene: Scene; readonly closes: boolean };

function changeTo(scene: Scene, before: Change | undefined): Change {
  if (before?.scene === scene) return before;
  const wasRunning = before?.scene === "running" || before?.scene === "filling";
  return { scene, closes: scene === "done" && wasRunning };
}

export function StatusIcon(rawProps: StatusIconProps) {
  const props = withDefaults(defaults, rawProps);
  const filled = () => shareOf(props.value);
  const isFilling = () => props.status === "running" && props.value !== undefined;
  const change = createMemo<Change>((before) =>
    changeTo(isFilling() ? "filling" : props.status, before),
  );
  const isNamed = () =>
    [props.label, props["aria-label"], props["aria-labelledby"]].some((name) => Boolean(name));
  const behaviour = createBehaviour(
    progress,
    () => ({ value: filled(), getValueLabel: (value) => `${value}%` }),
    () => isFilling() && isNamed(),
  );
  const { root, part } = behaviour.bind(
    createParts(statusIconVariables, styles, props, {
      keep: ["status", "label", "value", "size", "color", "children"],
      variables: { "status-icon-size": "size" },
      color: {
        filled: { color: "--status-icon-color", text: "--status-icon-symbol-color" },
        orPrimary: true,
      },
      mod: () => [{ status: props.status }, sizeMod(props.size)],
      own: {
        get role() {
          return isNamed() ? "img" : undefined;
        },
        get "aria-label"() {
          return props.label;
        },
        get "aria-hidden"() {
          return isNamed() ? undefined : "true";
        },
      },
    }),
    {
      root: {
        slot: "root",
        ours: ["aria-labelledby", "data-complete", "data-progressing", "data-slot"],
        sdkStyle: () => ({}),
      },
    },
  );
  const stateOf = (name: Shape) => ({
    get [name === "disc" ? "fill-opacity" : "stroke-opacity"]() {
      const shown: Partial<Record<Shape, number>> = scenes[change().scene];
      return shown[name] ?? 0;
    },
    get "data-shown"() {
      return name in scenes[change().scene] ? "" : undefined;
    },
    get "data-closing"() {
      return change().closes ? "" : undefined;
    },
  });
  const dashes = (share: number) => `${change().closes ? whole : share} ${whole}`;
  const ring = part("ring");
  const dashedRing = part("ring");
  const turningArc = part("arc");
  const filledArc = part("arc");
  const disc = part("disc");
  const check = part("symbol");
  const mark = part("symbol");
  const cross = part("symbol");
  return (
    <span {...root}>
      <svg
        viewBox="0 0 24 24"
        font-size={`var(--status-icon-size, ${tokens["--osechi-loader-size-md"]})`}
        width="1em"
        height="1em"
        aria-hidden="true"
        {...part("svg")}
      >
        <circle {...ringShape} {...ring} {...stateOf("ring")} />
        <circle
          {...ringShape}
          pathLength={16}
          stroke-dasharray="1"
          stroke-dashoffset={0.5}
          {...dashedRing}
          {...stateOf("dashedRing")}
        />
        <path
          {...arcShape}
          stroke-dasharray={dashes(turningShare)}
          data-turns=""
          {...turningArc}
          {...stateOf("turningArc")}
        />
        <path
          {...arcShape}
          stroke-dasharray={dashes(filled())}
          {...filledArc}
          {...stateOf("filledArc")}
        />
        <circle cx={12} cy={12} r={11} fill={color} {...disc} {...stateOf("disc")} />
        <path
          {...symbolShape}
          d="M7.6 12.5l2.9 2.9 5.9-6.3"
          stroke={colorOnTheDisc}
          pathLength={10}
          stroke-dasharray="10 20"
          stroke-dashoffset={change().scene === "done" ? 0 : undrawn}
          data-on-disc=""
          {...check}
          {...stateOf("check")}
        />
        <path
          {...symbolShape}
          d="M12 6.75v6.25M12 16.75v.01"
          stroke={colorOnTheDisc}
          data-on-disc=""
          {...mark}
          {...stateOf("mark")}
        />
        <path
          {...symbolShape}
          d="M9 9l6 6M15 9l-6 6"
          stroke={color}
          {...cross}
          {...stateOf("cross")}
        />
      </svg>
    </span>
  );
}

StatusIcon.classes = {
  root: stableClass("StatusIcon", "root"),
  svg: stableClass("StatusIcon", "svg"),
  ring: stableClass("StatusIcon", "ring"),
  arc: stableClass("StatusIcon", "arc"),
  disc: stableClass("StatusIcon", "disc"),
  symbol: stableClass("StatusIcon", "symbol"),
};
StatusIcon.extend = extend<StatusIconProps>;
StatusIcon.withProps = withProps(StatusIcon);
