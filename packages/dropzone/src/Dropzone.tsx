import { LoadingOverlay, Progress, VisuallyHidden } from "@osechi/core";
import {
  bindSlot,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  withProps,
  withDefaults,
  rootVariablesOf,
  varsResolverOf,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { variantColors } from "@osechi/core/authoring/variant-colors.stylex";
import { isServer, type JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { merge, onSettled, runWithOwner, Show, untrack, useContext } from "solid-js";
import { dropzoneVariables } from "#/src/Dropzone.variables.ts";
import { DropzoneFullScreen } from "#/src/DropzoneFullScreen.tsx";
import {
  DropzoneAccept,
  DropzoneIdle,
  DropzoneReject,
  DropzoneUploading,
} from "#/src/dropzone-status.tsx";
import { createDropzone } from "#/src/internal-dropzone.ts";
import {
  DropzoneCarrier,
  DropzoneContext,
  type DropzoneShown,
} from "#/src/internal-dropzone-context.ts";
import { dropzoneOwnKeys, type DropzoneOwnProps } from "#/src/internal-dropzone-props.ts";

const opensOnClick =
  "[data-activate-on-click]:not([data-loading], [data-uploading], [data-disabled])";
const canPress = `${opensOnClick}:not([data-accept], [data-reject])`;
const loadsWithoutFocusInside = "[data-loading]:not(:has(:focus-visible))";
const dragged = ":is([data-accept], [data-reject])";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    "--dropzone-radius": `var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]}))`,
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    backgroundColor: {
      default: tokens["--osechi-color-surface"],
      [`${canPress}:hover:not(:active)`]: {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-surface-secondary"],
      },
      [`${canPress}:active`]: tokens["--osechi-color-surface-tertiary"],
      [dragged]: variantColors.background,
    },
    borderColor: {
      default: tokens["--osechi-color-muted"],
      [dragged]: "transparent",
      "[data-uploading]": primaryColors["6"],
      '[data-accept][data-variant="light"]': variantColors.color,
    },
    borderRadius: "var(--dropzone-radius)",
    borderStyle: { default: "dashed", [dragged]: "solid" },
    borderWidth: "0.0625rem",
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
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "background-color, border-color", [reducedMotion]: "none" },
    transitionTimingFunction: "ease",
    userSelect: "none",
  },
  inner: {
    WebkitUserSelect: "none",
    opacity: { default: null, [loadsWithoutFocusInside]: 0 },
    pointerEvents: { default: "none", "[data-enable-pointer-events]": "auto" },
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "opacity", [reducedMotion]: "none" },
    userSelect: "none",
  },
  progressWrapper: {
    bottom: "0.375rem",
    insetInline: tokens["--osechi-spacing-md"],
    pointerEvents: "none",
    position: "absolute",
  },
  progress: {},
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

const paint = { variants: ["filled", "light"], default: "light" } as const;

const rootVariables = rootVariablesOf(dropzoneVariables, defaults, {
  variables: { "dropzone-radius": "radius" },
});

export function Dropzone(rawProps: DropzoneProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const upload = () => (typeof props.progress === "number" ? { value: props.progress } : undefined);
  const uploading = () => typeof props.progress === "number";
  const works = () => props.loading === true || uploading();
  const takesFiles = () => !props.disabled && !works();
  const zone = createDropzone(
    merge(props, {
      get takesFiles() {
        return takesFiles();
      },
    }),
  );
  const shown = (): DropzoneShown => (uploading() ? "uploading" : zone.shown());
  const needsAFile = () => (props.inputProps?.required ?? false) !== false;
  const isAButton = () =>
    !works() && !needsAFile() && props.activateOnClick && props.activateOnKeyboard;
  const role = () => props.role ?? (isAButton() ? "button" : "presentation");
  const givesOpen = untrack(() => props.openRef);
  if (!isServer) runWithOwner(null, () => givesOpen?.(zone.open));
  const { root, part } = createParts(dropzoneVariables, styles, props, {
    ...rootVariables,
    color: {
      ...paint,
      painted: () =>
        shown() === "reject"
          ? { color: props.rejectColor, variant: props.variant }
          : { color: props.acceptColor, variant: props.variant },
    },
    carried: useContext(DropzoneCarrier) ?? undefined,
    keep: [...dropzoneOwnKeys, "autoFocus", "variant", "children"],
    drawnByComponents: ["progress"],
    own: {
      get role() {
        return role();
      },
      get "aria-busy"() {
        return works() ? "true" : undefined;
      },
      get "aria-disabled"() {
        return props.disabled && role() === "button" ? "true" : undefined;
      },
    },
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
        if (props.disabled || !props.activateOnKeyboard) return undefined;
        return works() ? -1 : 0;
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
        aria-busy="false"
        loadingLabel={props.loadingLabel}
        overlayProps={{ radius: "var(--dropzone-radius)" }}
        unstyled={props.unstyled}
        loaderProps={props.loaderProps}
      />
      <VisuallyHidden>
        <input
          type="file"
          tabindex="-1"
          aria-label="file upload"
          hidden={role() === "button" && !needsAFile()}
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
      <Show when={upload()}>
        {(shownUpload) => (
          <div {...part("progressWrapper")}>
            <Progress
              aria-label="Upload progress"
              size="sm"
              unstyled={props.unstyled}
              {...part("progress", () => props.progressProps)}
              value={shownUpload().value}
            />
          </div>
        )}
      </Show>
    </div>
  );
}

Dropzone.Accept = DropzoneAccept;
Dropzone.Reject = DropzoneReject;
Dropzone.Idle = DropzoneIdle;
Dropzone.Uploading = DropzoneUploading;
Dropzone.FullScreen = DropzoneFullScreen;
Dropzone.classes = {
  root: stableClass("Dropzone", "root"),
  inner: stableClass("Dropzone", "inner"),
  progressWrapper: stableClass("Dropzone", "progressWrapper"),
  progress: stableClass("Dropzone", "progress"),
};
Dropzone.varsResolver = varsResolverOf(dropzoneVariables, defaults, {
  ...rootVariables,
  color: {
    ...paint,
    painted: ({ acceptColor, variant }: DropzoneProps) => ({ color: acceptColor, variant }),
  },
});
Dropzone.extend = extend<DropzoneProps>;
Dropzone.withProps = withProps(Dropzone);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    Dropzone: DropzoneProps;
  }
}
