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
import * as stylex from "@stylexjs/stylex";
import { Show } from "solid-js";
import { deviceFrameVariables } from "#/src/DeviceFrame.variables.ts";

const shortSideHundredth = "min(1cqi, 1cqi / (var(--df-ratio)))";

const styles = stylex.create({
  root: {
    "--df-bezel": {
      default: "3.5",
      '[data-device="tablet"]': "4",
      '[data-device="browser"]': "0",
    },
    "--df-corner": {
      default: "13",
      '[data-device="tablet"]': "6",
      '[data-device="browser"]': "2.5",
    },
    "--df-screen-corner": {
      default: "9.5",
      '[data-device="tablet"]': "2",
      '[data-device="browser"]': "0",
    },
    containerType: "inline-size",
    width: "100%",
  },
  frame: {
    "--df-unit": shortSideHundredth,
    aspectRatio: "var(--df-ratio)",
    backgroundColor: tokens["--osechi-color-gray-3"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: "calc(var(--df-corner) * var(--df-unit))",
    borderStyle: "solid",
    borderWidth: "0.0625rem",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":has(> :focus-visible)": "solid" },
    outlineWidth: focusRing.width,
    overflow: "hidden",
    padding: "calc(var(--df-bezel) * var(--df-unit))",
    position: "relative",
    width: "100%",
  },
  bar: {
    backgroundColor: tokens["--osechi-color-surface-tertiary"],
    borderBlockEndColor: "transparent",
    borderBlockEndStyle: "solid",
    borderBlockEndWidth: "0.0625rem",
    flexShrink: 0,
    paddingBlock: "calc(1.5 * var(--df-unit))",
  },
  address: {
    backgroundColor: tokens["--osechi-color-surface"],
    borderRadius: "calc(1.5 * var(--df-unit))",
    color: tokens["--osechi-color-text"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "max(0.625rem, 2.5 * var(--df-unit))",
    lineHeight: 1.6,
    marginInline: "auto",
    minHeight: "1lh",
    overflow: "hidden",
    paddingInline: "calc(2 * var(--df-unit))",
    textAlign: "center",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    width: "50%",
  },
  screen: {
    backgroundColor: tokens["--osechi-color-body"],
    borderRadius: "calc(var(--df-screen-corner) * var(--df-unit))",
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
      '[data-camera="pill"]': "24",
    },
    backgroundColor: tokens["--osechi-color-gray-3"],
    borderColor: "transparent",
    borderRadius: "calc(2.5 * var(--df-unit))",
    borderStyle: "solid",
    borderWidth: "0.0625rem",
    boxSizing: "border-box",
    height: {
      default: "calc(5 * var(--df-unit))",
      '[data-orientation="landscape"]': "calc(var(--df-camera-length) * var(--df-unit))",
    },
    insetBlockEnd: { default: null, '[data-orientation="landscape"]': 0 },
    insetBlockStart: {
      default: "calc(6 * var(--df-unit))",
      '[data-orientation="landscape"]': 0,
    },
    insetInlineEnd: { default: 0, '[data-orientation="landscape"]': "auto" },
    insetInlineStart: {
      default: 0,
      '[data-orientation="landscape"]': "calc(6 * var(--df-unit))",
    },
    margin: "auto",
    pointerEvents: "none",
    position: "absolute",
    width: {
      default: "calc(var(--df-camera-length) * var(--df-unit))",
      '[data-orientation="landscape"]': "calc(5 * var(--df-unit))",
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
    /** An `img` or a `video` that is a direct child covers the screen. Anything else scrolls in it, a child with `position: fixed` too: for a bar that stays, use `position: sticky`. Not every browser scrolls it with the keyboard unless it takes focus: give `attributes={{ screen: { tabindex: 0 } }}` when nothing in it does. */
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

const rootVariables = rootVariablesOf(deviceFrameVariables, defaults, {
  variables: { "df-ratio": (props) => ratioOf(props.device, props.orientation) },
});

export function DeviceFrame(rawProps: DeviceFrameProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(deviceFrameVariables, styles, props, {
    keep: ["device", "orientation", "address", "camera", "colorScheme", "children"],
    ...rootVariables,
    mod: () => ({ device: props.device }),
  });
  const camera = part("camera");
  return (
    <div {...root}>
      <div data-osechi-color-scheme={props.colorScheme} {...part("frame")}>
        <Show when={props.device === "browser"}>
          <div aria-hidden="true" {...part("bar")}>
            <div {...part("address")}>{props.address}</div>
          </div>
        </Show>
        <div {...part("screen")}>{props.children}</div>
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
