import * as stylex from "@stylexjs/stylex";
import {
  createModalBase,
  ModalContext,
  type ModalPart,
  modalRootDefaults,
  type ModalRootOwnProps,
} from "#/src/modal-base.ts";
import {
  carrierOf,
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

const defaults = defaultsOf<ModalRootProps>("ModalRoot")(modalRootDefaults);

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
          carried: carrierOf("ModalRoot", props, theme, true),
        }}
      >
        {props.children}
      </ModalContext>
    </div>
  );
}

ModalRoot.extend = extend<ModalRootProps>;
ModalRoot.withProps = withProps(ModalRoot);
