import { LoadingOverlay, type OsechiColor, VisuallyHidden } from "@osechi/core";
import {
  bindSlot,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  withProps,
  withDefaults,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { variantColors } from "@osechi/core/authoring/variant-colors.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { merge, onSettled, runWithOwner, untrack, useContext } from "solid-js";
import { dropzoneVariables } from "#/src/Dropzone.variables.ts";
import { DropzoneFullScreen } from "#/src/DropzoneFullScreen.tsx";
import { DropzoneAccept, DropzoneIdle, DropzoneReject } from "#/src/dropzone-status.tsx";
import { createDropzone } from "#/src/internal-dropzone.ts";
import { DropzoneCarrier, DropzoneContext } from "#/src/internal-dropzone-context.ts";
import { dropzoneOwnKeys, type DropzoneOwnProps } from "#/src/internal-dropzone-props.ts";

const opensOnClick = "[data-activate-on-click]:not([data-loading], [data-disabled])";
const canPress = `${opensOnClick}:not([data-accept], [data-reject])`;
const pressed = `${canPress}:active`;
const loadsWithoutFocusInside = "[data-loading]:not(:has(:focus-visible))";
const dragged = ":is([data-accept], [data-reject])";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const corners = `var(--dropzone-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]})))`;

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    backgroundColor: {
      default: tokens["--osechi-color-surface"],
      [`${canPress}:hover`]: {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-surface-secondary"],
      },
      [pressed]: tokens["--osechi-color-surface-secondary"],
      [dragged]: variantColors.background,
    },
    borderColor: {
      default: "transparent",
      '[data-accept][data-variant="light"]': variantColors.color,
    },
    borderRadius: corners,
    borderStyle: "solid",
    borderWidth: "1px",
    boxShadow: { default: tokens["--osechi-shadow-xs"], "[data-disabled]": "none" },
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      [dragged]: variantColors.color,
      "[data-disabled]": tokens["--osechi-color-muted"],
    },
    cursor: { default: "default", [opensOnClick]: "pointer", "[data-disabled]": "not-allowed" },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: tokens["--osechi-spacing-md"],
    position: "relative",
    transform: { default: null, [pressed]: "scale(0.985)" },
    transitionDuration: `300ms, ${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color, border-color",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-out"]}, ease, ease`,
    userSelect: "none",
    "::before": {
      content: { default: null, [pressed]: '""' },
      inset: "-1%",
      position: "absolute",
      zIndex: -1,
    },
  },
  inner: {
    WebkitUserSelect: "none",
    opacity: { default: null, [loadsWithoutFocusInside]: 0 },
    pointerEvents: { default: "none", "[data-enable-pointer-events]": "auto" },
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "opacity", [reducedMotion]: "none" },
    userSelect: "none",
  },
});

export type DropzoneProps = ElementProps<
  "div",
  typeof styles,
  DropzoneOwnProps & {
    /** Focuses the `Dropzone` when it comes on the page. */
    autoFocus?: boolean;
  }
>;

const defaults = defaultsOf<DropzoneProps>(dropzoneVariables)({
  rejectColor: "red",
  variant: "light",
  multiple: true,
  activateOnClick: true,
  activateOnDrag: true,
  activateOnKeyboard: true,
  dragEventsBubbling: true,
  preventDropOnDocument: true,
  useFsAccessApi: false,
});

export function Dropzone(rawProps: DropzoneProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const takesFiles = () => !props.disabled && !props.loading;
  const zone = createDropzone(
    merge(props, {
      get takesFiles() {
        return takesFiles();
      },
    }),
  );
  const { shown } = zone;
  const givesOpen = untrack(() => props.openRef);
  runWithOwner(null, () => givesOpen?.(zone.open));
  const { root, part } = createParts(dropzoneVariables, styles, props, {
    color: {
      variants: ["filled", "light"],
      default: "light",
      color: (): OsechiColor | undefined => {
        if (shown() === "reject") return props.rejectColor;
        return props.acceptColor;
      },
    },
    carried: useContext(DropzoneCarrier) ?? undefined,
    keep: [...dropzoneOwnKeys, "autoFocus", "variant", "children"],
    variables: { "dropzone-radius": "radius" },
    own: { role: "presentation" },
    mod: () => ({
      [shown()]: true,
      disabled: props.disabled,
      loading: props.loading,
      activateOnClick: props.activateOnClick,
    }),
  });
  let element: HTMLDivElement | undefined;
  onSettled(() => {
    if (props.autoFocus && takesFiles()) element?.focus();
  });
  const bound = bindSlot(
    root,
    merge(zone.rootHandlers, {
      ref: (given: HTMLDivElement) => {
        element = given;
      },
      get tabindex() {
        return takesFiles() && props.activateOnKeyboard ? 0 : undefined;
      },
    }),
    (attributes) => attributes,
  );
  const input = bindSlot(
    merge(() => props.inputProps ?? {}),
    merge(zone.inputHandlers, { ref: zone.inputRef }),
    (attributes) => attributes,
  );
  return (
    <div {...root} {...bound}>
      <LoadingOverlay
        visible={props.loading}
        overlayProps={{ radius: corners }}
        unstyled={props.unstyled}
        loaderProps={props.loaderProps}
      />
      <VisuallyHidden>
        <input
          type="file"
          tabindex="-1"
          aria-label="file upload"
          accept={zone.accept()}
          multiple={props.multiple}
          disabled={!takesFiles()}
          {...input}
          name={props.name ?? props.inputProps?.name}
        />
      </VisuallyHidden>
      <div
        {...part("inner")}
        data-enable-pointer-events={props.enablePointerEvents ? "" : undefined}
        data-loading={props.loading ? "" : undefined}
      >
        <DropzoneContext value={shown}>
          <DropzoneCarrier value={null}>{props.children}</DropzoneCarrier>
        </DropzoneContext>
      </div>
    </div>
  );
}

Dropzone.Accept = DropzoneAccept;
Dropzone.Reject = DropzoneReject;
Dropzone.Idle = DropzoneIdle;
Dropzone.FullScreen = DropzoneFullScreen;
Dropzone.classes = {
  root: stableClass("Dropzone", "root"),
  inner: stableClass("Dropzone", "inner"),
};
Dropzone.extend = extend<DropzoneProps>;
Dropzone.withProps = withProps(Dropzone);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Dropzone: DropzoneProps;
  }
}
