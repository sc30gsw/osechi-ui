import type { JSX } from "@solidjs/web";
import {
  createParts,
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

const buttonAcross = "linear-gradient(90deg, var(--df-line), var(--df-metal) 30%, var(--df-shade))";
const buttonBack = "linear-gradient(-90deg, var(--df-line), var(--df-metal) 30%, var(--df-shade))";
const buttonDown = "linear-gradient(var(--df-line), var(--df-metal) 30%, var(--df-shade))";
const buttonUp = "linear-gradient(0deg, var(--df-line), var(--df-metal) 30%, var(--df-shade))";
const seam = "linear-gradient(var(--df-line), var(--df-line))";
const glass = "linear-gradient(#050506, #050506)";
const buttonDepth = "calc(0.8 * var(--df-unit))";
const rimDepth = "calc(1.1 * var(--df-unit))";

const lens =
  "#5b6fc4 0, #26305f calc(0.35 * var(--df-unit)), #0d1024 calc(0.8 * var(--df-unit)), #1b1c22 calc(1.5 * var(--df-unit)), #000 calc(1.7 * var(--df-unit))";
const tabletLens =
  "#3d4b8c 0, #10142b calc(0.35 * var(--df-unit)), #1b1c22 calc(0.6 * var(--df-unit)), transparent calc(0.7 * var(--df-unit))";

const styles = stylex.create({
  root: {
    "--df-bezel": {
      default: "3.1",
      '[data-device="tablet"]': "4",
      '[data-device="browser"]': "0",
    },
    "--df-corner": {
      default: "16.5",
      '[data-device="tablet"]': "6.5",
      '[data-device="browser"]': "2.5",
    },
    "--df-screen-corner": {
      default: "13.5",
      '[data-device="tablet"]': "3",
    },
    containerType: "inline-size",
    width: "100%",
  },
  frame: {
    "--df-line": `color-mix(in oklab, #4a4844 88%, ${tokens["--osechi-color-body"]})`,
    "--df-metal": `color-mix(in oklab, #b4b0a8 62%, ${tokens["--osechi-color-body"]})`,
    "--df-shade": `color-mix(in oklab, #6b6862 78%, ${tokens["--osechi-color-body"]})`,
    "--df-unit": shortSideHundredth,
    aspectRatio: "var(--df-ratio)",
    backgroundClip: "padding-box, padding-box, border-box",
    backgroundColor: {
      default: "var(--df-line)",
      '[data-shape="browser"]': tokens["--osechi-color-surface"],
    },
    backgroundImage: {
      default: `none, ${glass}, none`,
      '[data-shape="browser"]': "none",
      '[data-shape="tablet"]': `radial-gradient(circle at 50% calc(2.3 * var(--df-unit)), ${tabletLens}), ${glass}, none`,
      '[data-shape="tablet-landscape"]': {
        default: `radial-gradient(circle at calc(2.3 * var(--df-unit)) 50%, ${tabletLens}), ${glass}, none`,
        [`:where(${writingDirection.rightToLeft})`]: `radial-gradient(circle at calc(100% - 2.3 * var(--df-unit)) 50%, ${tabletLens}), ${glass}, none`,
      },
    },
    borderColor: {
      default: "transparent",
      '[data-shape="browser"]': tokens["--osechi-color-border"],
    },
    borderRadius: "calc(var(--df-corner) * var(--df-unit))",
    borderStyle: "solid",
    borderWidth: "0.0625rem",
    boxShadow: {
      default:
        "inset 0 0 0 calc(0.22 * var(--df-unit)) var(--df-shade), inset 0 0 0 calc(0.75 * var(--df-unit)) var(--df-metal), inset 0 0 calc(0.5 * var(--df-unit)) calc(0.85 * var(--df-unit)) var(--df-shade), inset 0 0 0 calc(1.1 * var(--df-unit)) var(--df-line), 0 calc(2.5 * var(--df-unit)) calc(9 * var(--df-unit)) calc(-2 * var(--df-unit)) rgb(0 0 0 / 0.28)",
      '[data-shape="browser"]':
        "0 calc(1.5 * var(--df-unit)) calc(6 * var(--df-unit)) calc(-2 * var(--df-unit)) rgb(0 0 0 / 0.2)",
    },
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":has(> :focus-visible)": "solid" },
    outlineWidth: focusRing.width,
    padding: {
      default: "calc(var(--df-bezel) * var(--df-unit) - 0.0625rem)",
      '[data-shape="browser"]': 0,
    },
    position: "relative",
    width: "100%",
    "::before": {
      backgroundImage: {
        default: null,
        '[data-shape="phone"]': `${buttonAcross}, ${buttonAcross}, ${buttonAcross}, ${seam}, ${seam}`,
        '[data-shape="phone-landscape"]': `${buttonUp}, ${buttonUp}, ${buttonUp}, ${seam}, ${seam}`,
      },
      backgroundPosition: {
        default: null,
        '[data-shape="phone"]': "0 18%, 0 27.6%, 0 37.3%, 100% 10%, 100% 90%",
        '[data-shape="phone-landscape"]': "18% 100%, 27.6% 100%, 37.3% 100%, 10% 0, 90% 0",
      },
      backgroundRepeat: "no-repeat",
      backgroundSize: {
        default: null,
        '[data-shape="phone"]': `${buttonDepth} 3.8%, ${buttonDepth} 7.4%, ${buttonDepth} 7.4%, ${rimDepth} 0.42%, ${rimDepth} 0.42%`,
        '[data-shape="phone-landscape"]': `3.8% ${buttonDepth}, 7.4% ${buttonDepth}, 7.4% ${buttonDepth}, 0.42% ${rimDepth}, 0.42% ${rimDepth}`,
      },
      content: {
        default: null,
        '[data-shape="phone"]': '""',
        '[data-shape="phone-landscape"]': '""',
      },
      height: { default: "auto", '[data-shape="phone-landscape"]': "calc(1.9 * var(--df-unit))" },
      insetBlockEnd: {
        default: "-0.0625rem",
        '[data-shape="phone-landscape"]': "calc(-0.85 * var(--df-unit))",
      },
      insetBlockStart: { default: "-0.0625rem", '[data-shape="phone-landscape"]': "auto" },
      insetInlineEnd: { default: "auto", '[data-shape="phone-landscape"]': "-0.0625rem" },
      insetInlineStart: {
        default: "calc(-0.85 * var(--df-unit))",
        '[data-shape="phone-landscape"]': "-0.0625rem",
      },
      pointerEvents: "none",
      position: "absolute",
      transform: { default: null, [`:where(${writingDirection.rightToLeft})`]: "scaleX(-1)" },
      width: { default: "calc(1.9 * var(--df-unit))", '[data-shape="phone-landscape"]': "auto" },
    },
    "::after": {
      backgroundImage: {
        default: null,
        '[data-shape="phone"]': `${buttonBack}, ${seam}, ${seam}`,
        '[data-shape="phone-landscape"]': `${buttonDown}, ${seam}, ${seam}`,
        '[data-shape="tablet"]': `${buttonBack}, ${buttonBack}`,
        '[data-shape="tablet-landscape"]': `${buttonDown}, ${buttonDown}`,
      },
      backgroundPosition: {
        default: null,
        '[data-shape="phone"]': "100% 32.8%, 0 10%, 0 90%",
        '[data-shape="phone-landscape"]': "32.8% 0, 10% 100%, 90% 100%",
        '[data-shape="tablet"]': "100% 9%, 100% 15.5%",
        '[data-shape="tablet-landscape"]': "9% 0, 15.5% 0",
      },
      backgroundRepeat: "no-repeat",
      backgroundSize: {
        default: null,
        '[data-shape="phone"]': `${buttonDepth} 11.8%, ${rimDepth} 0.42%, ${rimDepth} 0.42%`,
        '[data-shape="phone-landscape"]': `11.8% ${buttonDepth}, 0.42% ${rimDepth}, 0.42% ${rimDepth}`,
        '[data-shape="tablet"]': `${buttonDepth} 5.2%`,
        '[data-shape="tablet-landscape"]': `5.2% ${buttonDepth}`,
      },
      content: { default: '""', '[data-shape="browser"]': "none" },
      height: {
        default: "auto",
        '[data-shape="phone-landscape"]': "calc(1.9 * var(--df-unit))",
        '[data-shape="tablet-landscape"]': "calc(1.9 * var(--df-unit))",
      },
      insetBlockEnd: {
        default: "-0.0625rem",
        '[data-shape="phone-landscape"]': "auto",
        '[data-shape="tablet-landscape"]': "auto",
      },
      insetBlockStart: {
        default: "-0.0625rem",
        '[data-shape="phone-landscape"]': "calc(-0.85 * var(--df-unit))",
        '[data-shape="tablet-landscape"]': "calc(-0.85 * var(--df-unit))",
      },
      insetInlineEnd: {
        default: "calc(-0.85 * var(--df-unit))",
        '[data-shape="phone-landscape"]': "-0.0625rem",
        '[data-shape="tablet-landscape"]': "-0.0625rem",
      },
      insetInlineStart: {
        default: "auto",
        '[data-shape="phone-landscape"]': "-0.0625rem",
        '[data-shape="tablet-landscape"]': "-0.0625rem",
      },
      pointerEvents: "none",
      position: "absolute",
      transform: { default: null, [`:where(${writingDirection.rightToLeft})`]: "scaleX(-1)" },
      width: {
        default: "calc(1.9 * var(--df-unit))",
        '[data-shape="phone-landscape"]': "auto",
        '[data-shape="tablet-landscape"]': "auto",
      },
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
    fontSize: "max(0.6875rem, 1.5cqi)",
    gap: "0.9em",
    paddingBlock: "0.6em",
    paddingInline: "1.1em",
  },
  tool: {
    display: {
      default: "flex",
      '[data-room="wide"]': { default: "none", "@container (width >= 30rem)": "flex" },
    },
    flexShrink: 0,
    transform: {
      default: null,
      "[data-turns]": { default: null, [`:where(${writingDirection.rightToLeft})`]: "scaleX(-1)" },
    },
  },
  address: {
    backgroundColor: tokens["--osechi-color-default"],
    borderRadius: "0.5em",
    color: tokens["--osechi-color-text"],
    flexGrow: 1,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "max(0.625rem, 0.7em)",
    lineHeight: 2.2,
    minHeight: "1lh",
    minWidth: 0,
    overflow: "hidden",
    paddingInline: "0.8em",
    textAlign: "center",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  screen: {
    backgroundColor: tokens["--osechi-color-body"],
    borderRadius: {
      default: "calc(var(--df-screen-corner) * var(--df-unit))",
      '[data-shape="browser"]':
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
    "--df-camera-length": {
      default: "5",
      '[data-camera="pill"]': "29",
    },
    "--df-camera-width": {
      default: "5",
      '[data-camera="pill"]': "8.5",
    },
    "--df-lens": {
      default: "50%",
      '[data-camera="pill"]': "calc(100% - 4.25 * var(--df-unit))",
    },
    backgroundColor: "#000",
    backgroundImage: {
      default: `radial-gradient(circle at var(--df-lens) 50%, ${lens})`,
      '[data-orientation="landscape"]': `radial-gradient(circle at 50% calc(100% - var(--df-lens)), ${lens})`,
    },
    borderRadius: "calc(4.25 * var(--df-unit))",
    boxSizing: "border-box",
    height: {
      default: "calc(var(--df-camera-width) * var(--df-unit))",
      '[data-orientation="landscape"]': "calc(var(--df-camera-length) * var(--df-unit))",
    },
    insetBlockEnd: { default: null, '[data-orientation="landscape"]': 0 },
    insetBlockStart: {
      default: "calc(6.2 * var(--df-unit))",
      '[data-orientation="landscape"]': 0,
    },
    insetInlineEnd: { default: 0, '[data-orientation="landscape"]': "auto" },
    insetInlineStart: {
      default: 0,
      '[data-orientation="landscape"]': "calc(6.2 * var(--df-unit))",
    },
    margin: "auto",
    pointerEvents: "none",
    position: "absolute",
    width: {
      default: "calc(var(--df-camera-length) * var(--df-unit))",
      '[data-orientation="landscape"]': "calc(var(--df-camera-width) * var(--df-unit))",
    },
  },
});

export type DeviceFrameProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What is drawn around the content. The frame fills the width it is given, and its corners and edges scale with that width. Only the width sizes it, not `h`. Give it `w` in a parent that is as wide as its content. */
    device?: "phone" | "tablet" | "browser";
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

const portraitRatios = { phone: 9 / 19, tablet: 3 / 4 };
const browserRatio = 16 / 10;

function ratioOf(
  device: NonNullable<DeviceFrameProps["device"]>,
  orientation: DeviceFrameProps["orientation"],
) {
  if (device === "browser") return browserRatio;
  return orientation === "landscape" ? 1 / portraitRatios[device] : portraitRatios[device];
}

export function DeviceFrame(rawProps: DeviceFrameProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(deviceFrameVariables, styles, props, {
    keep: ["device", "orientation", "address", "camera", "colorScheme", "children"],
    variables: { "df-ratio": () => ratioOf(props.device, props.orientation) },
    mod: () => ({ device: props.device }),
  });
  const camera = part("camera");
  const shape = () =>
    props.device !== "browser" && props.orientation === "landscape"
      ? `${props.device}-landscape`
      : props.device;
  const drawTool = (tool: BrowserTool) => (
    <span
      data-room={tool.needsRoom ? "wide" : undefined}
      data-turns={tool.turnsWithText ? "" : undefined}
      {...part("tool")}
    >
      <ToolIcon tool={tool} />
    </span>
  );
  return (
    <div {...root}>
      <div data-osechi-color-scheme={props.colorScheme} data-shape={shape()} {...part("frame")}>
        <Show when={props.device === "browser"}>
          <div aria-hidden="true" {...part("bar")}>
            <For each={startTools}>{drawTool}</For>
            <div {...part("address")}>
              <Show when={props.address}>
                <AddressLock />
                {props.address}
              </Show>
            </div>
            <For each={endTools}>{drawTool}</For>
          </div>
        </Show>
        <div data-shape={shape()} {...part("screen")}>
          {props.children}
        </div>
        <Show when={props.device === "phone" && props.camera !== "none"}>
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
  address: stableClass("DeviceFrame", "address"),
  screen: stableClass("DeviceFrame", "screen"),
  camera: stableClass("DeviceFrame", "camera"),
};
DeviceFrame.extend = extend<DeviceFrameProps>;
DeviceFrame.withProps = withProps(DeviceFrame);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DeviceFrame: DeviceFrameProps;
  }
}
