import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import { children, createMemo, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { qrSymbolOf } from "#/src/encode-qr.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { qrPathOf, quietZoneOf } from "#/src/qr-path.ts";
import type { QRCodeErrorCorrectionLevel } from "#/src/qr-versions.ts";
import { qrCodeVariables } from "#/src/QRCode.variables.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--qr-color": "var(--osechi-color-black, #000)",
    "--qr-size": "10rem",
    backgroundColor: "var(--osechi-color-white, #fff)",
    display: "block",
    forcedColorAdjust: "none",
    height: "var(--qr-size)",
    lineHeight: 0,
    minWidth: "var(--qr-size)",
    position: "relative",
    width: "var(--qr-size)",
  },
  svg: {
    display: "block",
    fill: "var(--qr-color)",
    height: "100%",
    shapeRendering: "crispEdges",
    width: "100%",
  },
  logo: {
    alignItems: "center",
    backgroundColor: "inherit",
    borderRadius: tokens["--osechi-radius-sm"],
    boxSizing: "border-box",
    display: "flex",
    height: "25%",
    inset: 0,
    justifyContent: "center",
    margin: "auto",
    overflow: "hidden",
    padding: "0.25rem",
    pointerEvents: "none",
    position: "absolute",
    width: "25%",
  },
});

export type QRCodeProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What a scanner reads: a link or any text. It is also the accessible name of the code unless `aria-label` gives another. One too long for a QR code at its `errorCorrectionLevel` draws an empty square. */
    value: string;
    /** The width and the height, `160` unless given: a number of pixels or any CSS length. */
    size?: VariableProp<typeof qrCodeVariables, "qr-size">;
    /** How much of the code can be damaged or covered while it still reads, from `"L"` (7%) to `"H"` (30%). A higher level draws more and smaller modules. */
    errorCorrectionLevel?: QRCodeErrorCorrectionLevel;
    /** The colour of the dark modules: a palette, a shade of one such as `"blue.9"`, or any CSS colour. Keep it dark, since the background is white in both schemes. Black unless given. */
    color?: OsechiColor;
    /** The empty border a scanner needs, counted in modules, `4` unless given. */
    margin?: number;
    /** Covers the middle of the code, such as with an image, which shows whole there. One inside another element, such as `picture`, needs a size of its own. Give `errorCorrectionLevel="H"` with it, since a scanner has to do without what it covers. A code with few modules, as a short value draws, or one with a wide `margin` can fail even then: make the logo smaller through `styles`, and try it with a scanner. */
    logo?: JSX.Element;
    /** The accessible name of the code, `value` unless given. */
    "aria-label"?: ComponentProps<"div">["aria-label"];
    /** Not accepted: the code is drawn from `value`. */
    children?: never;
  }
>;

const defaults = defaultsOf<QRCodeProps>(qrCodeVariables)({
  errorCorrectionLevel: "M",
});

const rootVariables = rootVariablesOf(qrCodeVariables, defaults, {
  variables: { "qr-color": "color", "qr-logo-fit": () => "contain", "qr-size": "size" },
});

export function QRCode(rawProps: QRCodeProps) {
  const props = withDefaults(defaults, rawProps);
  const symbol = createMemo(() => qrSymbolOf(props.value, props.errorCorrectionLevel));
  const quietZone = () => quietZoneOf(props.margin);
  const side = () => (symbol()?.side ?? 0) + quietZone() * 2;
  const path = createMemo(() => {
    const drawn = symbol();
    return drawn && qrPathOf(drawn, quietZone());
  });
  const logo = children(() => props.logo);
  const { root, part } = createParts(qrCodeVariables, styles, props, {
    keep: [
      "aria-label",
      "aria-labelledby",
      "children",
      "errorCorrectionLevel",
      "logo",
      "margin",
      "value",
    ],
    ...rootVariables,
    mod: () => sizeMod(props.size),
  });
  return (
    <div {...root}>
      <svg
        role="img"
        aria-label={props["aria-label"] ?? props.value}
        aria-labelledby={props["aria-labelledby"]}
        viewBox={`0 0 ${side()} ${side()}`}
        {...part("svg")}
      >
        <Show when={path()}>{(drawn) => <path d={drawn()} />}</Show>
      </svg>
      <Show when={rendersSomething(logo())}>
        <div {...part("logo")} data-logo="">
          {logo()}
        </div>
      </Show>
    </div>
  );
}

QRCode.classes = {
  root: stableClass("QRCode", "root"),
  svg: stableClass("QRCode", "svg"),
  logo: stableClass("QRCode", "logo"),
};
QRCode.varsResolver = varsResolverOf(qrCodeVariables, defaults, rootVariables);
QRCode.extend = extend<QRCodeProps>;
QRCode.withProps = withProps(QRCode);
