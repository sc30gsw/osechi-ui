import type { JSX } from "@solidjs/web";
import {
  createParts,
  rootVariablesOf,
  varsResolverOf,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { writingDirection } from "@osechi/core/authoring/writing-direction.stylex";
import * as stylex from "@stylexjs/stylex";
import { For, Show } from "solid-js";
import { deviceFrameVariables } from "#/src/DeviceFrame.variables.ts";
import {
  AddressLock,
  type BrowserTool,
  endTools,
  startTools,
  ToolIcon,
} from "#/src/internal-browser-tools.tsx";

const shortSideHundredth = "min(1cqi, 1cqi / (var(--df-ratio)))";

const startButton = "linear-gradient(90deg, var(--df-line), var(--df-metal) 30%, var(--df-shade))";
const endButton = "linear-gradient(-90deg, var(--df-line), var(--df-metal) 30%, var(--df-shade))";
const seam = "linear-gradient(var(--df-line), var(--df-line))";
const reach = "0.85 * var(--df-unit)";
const buttonDepth = `calc(${reach} + 0.0625rem)`;
const seamInset = "max(10%, calc(var(--df-corner) * var(--df-unit)))";
const seamLength = "calc(1.1 * var(--df-unit)) 0.42%";
const seamSizes = `${seamLength}, ${seamLength}, ${seamLength}, ${seamLength}`;
const seams = `${seam}, ${seam}, ${seam}, ${seam}`;
const seamPlaces = `left calc(${reach}) top ${seamInset}, left calc(${reach}) bottom ${seamInset}, right calc(${reach}) top ${seamInset}, right calc(${reach}) bottom ${seamInset}`;
const frameWidth = "(100cqi - 2 * var(--df-reach-inline))";

const lens =
  "#5b6fc4 0, #26305f calc(0.35 * var(--df-unit)), #0d1024 calc(0.8 * var(--df-unit)), #1b1c22 calc(1.5 * var(--df-unit)), #000 calc(1.7 * var(--df-unit))";
const tabletLens =
  "#3d4b8c 0, #10142b calc(0.35 * var(--df-unit)), #1b1c22 calc(0.6 * var(--df-unit)), transparent calc(0.7 * var(--df-unit))";
const turned = "scaleX(var(--df-flip)) rotate(var(--df-turn))";

const styles = stylex.create({
  root: {
    "--df-bezel": {
      default: "3.1",
      '[data-device="android"]': "2.6",
      '[data-device="tablet"]': "4",
      '[data-device="browser"]': "0",
    },
    "--df-corner": {
      default: "16.5",
      '[data-device="android"]': "10",
      '[data-device="tablet"]': "6.5",
      '[data-device="browser"]': "2.5",
    },
    "--df-screen-corner": {
      default: "13.5",
      '[data-device="android"]': "7.6",
      '[data-device="tablet"]': "3",
    },
    "--df-across": {
      default: `calc(${frameWidth})`,
      '[data-orientation="landscape"]': `calc(${frameWidth} / (var(--df-ratio)))`,
    },
    "--df-along": {
      default: `calc(${frameWidth} / (var(--df-ratio)))`,
      '[data-orientation="landscape"]': `calc(${frameWidth})`,
    },
    "--df-flip": { default: "1", [`:where(${writingDirection.rightToLeft})`]: "-1" },
    "--df-reach-block": { default: "0px", '[data-orientation="landscape"]': `(${reach})` },
    "--df-reach-inline": {
      default: `(${reach})`,
      '[data-orientation="landscape"]': "0px",
      '[data-device="browser"]': "0px",
    },
    "--df-turn": { default: "0deg", '[data-orientation="landscape"]': "-90deg" },
    "--df-unit": shortSideHundredth,
    containerType: "inline-size",
    width: "100%",
  },
  frame: {
    "--df-line": `color-mix(in oklab, #4a4844 88%, ${tokens["--osechi-color-body"]})`,
    "--df-metal": `color-mix(in oklab, #b4b0a8 62%, ${tokens["--osechi-color-body"]})`,
    "--df-shade": `color-mix(in oklab, #6b6862 78%, ${tokens["--osechi-color-body"]})`,
    alignSelf: "start",
    aspectRatio: "var(--df-ratio)",
    backgroundClip: "padding-box, border-box",
    backgroundColor: {
      default: "var(--df-line)",
      '[data-device="browser"]': tokens["--osechi-color-surface"],
    },
    backgroundImage: {
      default: "linear-gradient(#050506, #050506), none",
      '[data-device="browser"]': "none",
    },
    borderColor: {
      default: "transparent",
      '[data-device="browser"]': tokens["--osechi-color-border"],
    },
    borderRadius: "calc(var(--df-corner) * var(--df-unit))",
    borderStyle: "solid",
    borderWidth: "0.0625rem",
    boxShadow: {
      default:
        "inset 0 0 0 calc(0.22 * var(--df-unit)) var(--df-shade), inset 0 0 0 calc(0.75 * var(--df-unit)) var(--df-metal), inset 0 0 calc(0.5 * var(--df-unit)) calc(0.85 * var(--df-unit)) var(--df-shade), inset 0 0 0 calc(1.1 * var(--df-unit)) var(--df-line), 0 calc(2.5 * var(--df-unit)) calc(9 * var(--df-unit)) calc(-2 * var(--df-unit)) rgb(0 0 0 / 0.28)",
      '[data-device="browser"]':
        "0 calc(1.5 * var(--df-unit)) calc(6 * var(--df-unit)) calc(-2 * var(--df-unit)) rgb(0 0 0 / 0.2)",
    },
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    overflow: { default: null, '[data-device="browser"]': "hidden" },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":has(> :focus-visible)": "solid" },
    outlineWidth: focusRing.width,
    padding: {
      default: "calc(var(--df-bezel) * var(--df-unit) - 0.0625rem)",
      '[data-device="browser"]': 0,
    },
    marginBlock: "calc(var(--df-reach-block))",
    marginInline: "calc(var(--df-reach-inline))",
    position: "relative",
    width: "calc(100% - 2 * var(--df-reach-inline))",
    "::before": {
      backgroundImage: {
        default: `${startButton}, ${startButton}, ${startButton}, ${endButton}, ${seams}`,
        '[data-device="android"]': `${endButton}, ${endButton}, ${seams}`,
        '[data-device="tablet"]': `radial-gradient(circle at 50% calc(2.3 * var(--df-unit)), ${tabletLens}), ${endButton}, ${endButton}`,
      },
      backgroundPosition: {
        default: `0 18%, 0 27.6%, 0 37.3%, 100% 32.8%, ${seamPlaces}`,
        '[data-device="android"]': `100% 24%, 100% 39%, ${seamPlaces}`,
        '[data-device="tablet"]': "0 0, 100% 9%, 100% 15.5%",
      },
      backgroundRepeat: "no-repeat",
      backgroundSize: {
        default: `${buttonDepth} 3.8%, ${buttonDepth} 7.4%, ${buttonDepth} 7.4%, ${buttonDepth} 11.8%, ${seamSizes}`,
        '[data-device="android"]': `${buttonDepth} 11.8%, ${buttonDepth} 6.6%, ${seamSizes}`,
        '[data-device="tablet"]': `auto, ${buttonDepth} 5.2%, ${buttonDepth} 5.2%`,
      },
      content: { default: '""', '[data-device="browser"]': "none" },
      height: "calc(var(--df-along) - 0.0625rem)",
      left: "50%",
      pointerEvents: "none",
      position: "absolute",
      top: "50%",
      transform: `translate(-50%, -50%) ${turned}`,
      width: `calc(var(--df-across) + 2 * ${reach} - 0.0625rem)`,
    },
  },
  bar: {
    alignItems: "center",
    backgroundColor: tokens["--osechi-color-surface"],
    borderBlockEndColor: tokens["--osechi-color-border"],
    borderBlockEndStyle: "solid",
    borderBlockEndWidth: "0.0625rem",
    borderStartEndRadius: "calc(var(--df-corner) * var(--df-unit) - 0.0625rem)",
    borderStartStartRadius: "calc(var(--df-corner) * var(--df-unit) - 0.0625rem)",
    color: tokens["--osechi-color-muted"],
    display: "flex",
    flexShrink: 0,
    fontSize: "min(5cqi, max(0.6875rem, 1.5cqi))",
    gap: "0.9em",
    overflow: "hidden",
    paddingBlock: "0.6em",
    paddingInline: "1.1em",
  },
  tool: {
    display: {
      default: "flex",
      '[data-room="some"]': { default: "none", "@container (width >= 14rem)": "flex" },
      '[data-room="wide"]': { default: "none", "@container (width >= 30rem)": "flex" },
    },
    flexShrink: 0,
    transform: {
      default: null,
      "[data-turns]": { default: null, [`:where(${writingDirection.rightToLeft})`]: "scaleX(-1)" },
    },
  },
  field: {
    alignItems: "center",
    backgroundColor: tokens["--osechi-color-default"],
    borderRadius: "0.5em",
    color: tokens["--osechi-color-text"],
    display: "flex",
    flexGrow: 1,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "min(0.91em, max(0.625rem, 0.7em))",
    gap: "0.4em",
    justifyContent: "center",
    lineHeight: 2.2,
    minHeight: "1lh",
    minWidth: 0,
    overflow: "hidden",
    paddingInline: "0.8em",
  },
  address: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  screen: {
    "--osechi-input-edge": "initial",
    "--osechi-input-fill": "initial",
    "--osechi-input-grey-ground": "initial",
    backgroundColor: tokens["--osechi-color-body"],
    borderRadius: {
      default: "calc(var(--df-screen-corner) * var(--df-unit))",
      '[data-device="browser"]':
        "0 0 calc(var(--df-corner) * var(--df-unit)) calc(var(--df-corner) * var(--df-unit))",
    },
    color: tokens["--osechi-color-text"],
    contain: "layout",
    flexBasis: 0,
    flexGrow: 1,
    minHeight: 0,
    outlineStyle: "none",
    overflow: "auto",
  },
  camera: {
    "--df-camera-length": { default: "5", '[data-camera="pill"]': "29" },
    "--df-camera-width": { default: "5", '[data-camera="pill"]': "8.5" },
    "--df-lens": { default: "50%", '[data-camera="pill"]': "calc(100% - 4.25 * var(--df-unit))" },
    backgroundColor: "#000",
    backgroundImage: `radial-gradient(circle at var(--df-lens) 50%, ${lens})`,
    borderColor: "transparent",
    borderRadius: "calc(4.25 * var(--df-unit))",
    borderStyle: "solid",
    borderWidth: "0.0625rem",
    boxSizing: "border-box",
    height: "calc(var(--df-camera-width) * var(--df-unit))",
    insetBlockEnd: { default: null, '[data-orientation="landscape"]': 0 },
    insetBlockStart: {
      default: "calc(6.2 * var(--df-unit))",
      '[data-orientation="landscape"]': 0,
    },
    insetInlineEnd: { default: 0, '[data-orientation="landscape"]': "auto" },
    insetInlineStart: {
      default: 0,
      '[data-orientation="landscape"]':
        "calc((6.2 + (var(--df-camera-width) - var(--df-camera-length)) / 2) * var(--df-unit))",
    },
    margin: "auto",
    pointerEvents: "none",
    position: "absolute",
    transform: turned,
    width: "calc(var(--df-camera-length) * var(--df-unit))",
  },
});

export type DeviceFrameProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What is drawn around the content. `android` is a phone with every button on one side, tighter corners and a thinner edge around its screen. The frame and its buttons fill the width they are given, and its corners and edges scale with that width. Only the width sizes it, not `h`. Give it `w` in a parent that is as wide as its content. */
    device?: "phone" | "android" | "tablet" | "browser";
    /** How a phone or a tablet is held. A browser window has one shape. */
    orientation?: "portrait" | "landscape";
    /** The text in the address field of a browser window. Screen readers do not announce it. */
    address?: string;
    /** The opening in the screen of a phone. It lies over the content and takes no press. */
    camera?: "none" | "dot" | "pill";
    /** The scheme of the frame and of what is in it, over the one of the page. */
    colorScheme?: "light" | "dark";
    /** An `img` or a `video` that is a direct child covers the screen. A length in `cqi` in it grows with the frame. Anything else scrolls in it, a child with `position: fixed` too: for a bar that stays, use `position: sticky`. Not every browser scrolls it with the keyboard unless it takes focus: give `attributes={{ screen: { tabindex: 0 } }}` when nothing in it does. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<DeviceFrameProps>(deviceFrameVariables)({
  camera: "dot",
  device: "phone",
  orientation: "portrait",
});

const portraitRatios = { phone: 9 / 19, android: 9 / 19, tablet: 3 / 4 };
const browserRatio = 16 / 10;

function ratioOf(
  device: NonNullable<DeviceFrameProps["device"]>,
  orientation: DeviceFrameProps["orientation"],
) {
  if (device === "browser") return browserRatio;
  return orientation === "landscape" ? 1 / portraitRatios[device] : portraitRatios[device];
}

const rootVariables = rootVariablesOf(deviceFrameVariables, defaults, {
  variables: { "df-ratio": (props) => ratioOf(props.device, props.orientation) },
});

export function DeviceFrame(rawProps: DeviceFrameProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(deviceFrameVariables, styles, props, {
    keep: ["device", "orientation", "address", "camera", "colorScheme", "children"],
    ...rootVariables,
    mod: () => ({
      device: props.device,
      orientation: props.device === "browser" ? undefined : props.orientation,
    }),
  });
  const isPhone = () => props.device === "phone" || props.device === "android";
  const camera = part("camera");
  const drawTool = (tool: BrowserTool) => (
    <span data-room={tool.room} data-turns={tool.turnsWithText ? "" : undefined} {...part("tool")}>
      <ToolIcon tool={tool} />
    </span>
  );
  return (
    <div {...root}>
      <div
        data-osechi-color-scheme={props.colorScheme}
        data-device={props.device}
        {...part("frame")}
      >
        <Show when={props.device === "browser"}>
          <div aria-hidden="true" {...part("bar")}>
            <For each={startTools}>{drawTool}</For>
            <div {...part("field")}>
              <Show when={props.address}>
                <AddressLock />
              </Show>
              <span dir="ltr" {...part("address")}>
                {props.address}
              </span>
            </div>
            <For each={endTools}>{drawTool}</For>
          </div>
        </Show>
        <div data-device={props.device} {...part("screen")}>
          {props.children}
        </div>
        <Show when={isPhone() && props.camera !== "none"}>
          <div
            aria-hidden="true"
            data-camera={props.camera}
            data-orientation={props.orientation}
            {...camera}
          />
        </Show>
      </div>
    </div>
  );
}

DeviceFrame.classes = {
  root: stableClass("DeviceFrame", "root"),
  frame: stableClass("DeviceFrame", "frame"),
  bar: stableClass("DeviceFrame", "bar"),
  tool: stableClass("DeviceFrame", "tool"),
  field: stableClass("DeviceFrame", "field"),
  address: stableClass("DeviceFrame", "address"),
  screen: stableClass("DeviceFrame", "screen"),
  camera: stableClass("DeviceFrame", "camera"),
};
DeviceFrame.varsResolver = varsResolverOf(deviceFrameVariables, defaults, rootVariables);
DeviceFrame.extend = extend<DeviceFrameProps>;
DeviceFrame.withProps = withProps(DeviceFrame);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DeviceFrame: DeviceFrameProps;
  }
}
