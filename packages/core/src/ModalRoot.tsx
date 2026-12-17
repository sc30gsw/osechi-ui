import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import {
  createModalBase,
  ModalContext,
  type ModalPart,
  type ModalRootOwnProps,
} from "#/src/modal-base.ts";
import { modalRootVariables } from "#/src/ModalRoot.variables.ts";
import {
  type CarriedStyling,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { type DisplayPropName, displayPropNames } from "#/src/style-prop-table.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--mb-padding": "initial",
    "--mb-shadow": "initial",
    "--mb-z-index": "200",
    "--modal-radius": "initial",
    "--modal-size": tokens["--osechi-modal-size-md"],
    "--modal-x-offset": "5vw",
    "--modal-y-offset": "5dvh",
    display: "contents",
  },
});

export type ModalRootProps = ElementProps<
  "div",
  typeof styles,
  ModalRootOwnProps & Partial<Record<DisplayPropName, never>>,
  ModalPart
>;

const defaults = defaultsOf<ModalRootProps>(modalRootVariables)({
  closeOnEscape: true,
  closeOnClickOutside: true,
  trapFocus: true,
  returnFocus: true,
  lockScroll: true,
  keepMounted: false,
  keepMountedMode: "activity",
});

export function ModalRoot(rawProps: ModalRootProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const base = createModalBase(props);
  const { root } = createParts(modalRootVariables, styles, props, {
    variables: {
      "modal-size": (given) => (given.size === "auto" ? "fit-content" : given.size),
      "modal-radius": "radius",
      "mb-padding": "padding",
      "mb-shadow": "shadow",
      "mb-z-index": "zIndex",
      "modal-y-offset": "yOffset",
      "modal-x-offset": "xOffset",
    },
    mod: () => [sizeMod(props.size), { centered: props.centered, fullScreen: props.fullScreen }],
    keep: [
      "children",
      "size",
      "centered",
      "fullScreen",
      "opened",
      "onClose",
      "stackId",
      "closeOnEscape",
      "closeOnClickOutside",
      "trapFocus",
      "returnFocus",
      "lockScroll",
      "keepMounted",
      "keepMountedMode",
      "transitionProps",
      "onEnterTransitionEnd",
      "onExitTransitionEnd",
      ...displayPropNames,
    ],
    hiddenByStyle: base.hiddenByStyle,
    keptStyle: base.motion,
  });
  return (
    <div {...root}>
      <ModalContext
        value={{
          ...base,
          unstyled: () => props.unstyled === true,
          carried: (parts) => ({
            component: "ModalRoot",
            from: props as CarriedStyling["from"],
            parts,
            theme,
            passesUnstyled: true,
          }),
        }}
      >
        {props.children}
      </ModalContext>
    </div>
  );
}

ModalRoot.extend = extend<ModalRootProps>;
ModalRoot.withProps = withProps(ModalRoot);
