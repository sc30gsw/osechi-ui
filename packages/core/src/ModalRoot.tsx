import * as stylex from "@stylexjs/stylex";
import {
  createModalBase,
  ModalContext,
  type ModalPart,
  type ModalRootOwnProps,
} from "#/src/modal-base.ts";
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

const styles = stylex.create({
  root: {
    display: "contents",
  },
});

export type ModalRootProps = ElementProps<
  "div",
  typeof styles,
  ModalRootOwnProps & Partial<Record<DisplayPropName, never>>,
  ModalPart
>;

const defaults = defaultsOf<ModalRootProps>("ModalRoot")({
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
  const { root } = createParts("ModalRoot", styles, props, {
    keep: [
      "children",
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
      ...displayPropNames,
    ],
    hiddenByStyle: base.hiddenByStyle,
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
