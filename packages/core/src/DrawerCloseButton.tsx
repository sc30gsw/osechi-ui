import * as stylex from "@stylexjs/stylex";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import { useDrawer } from "#/src/drawer-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { isUnstyled } from "#/src/part-sources.ts";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {
    marginInlineStart: "auto",
  },
});

export type DrawerCloseButtonProps = ElementProps<
  "button",
  typeof styles,
  {
    size?: CloseButtonProps["size"];
    variant?: CloseButtonProps["variant"];
    radius?: CloseButtonProps["radius"];
    iconSize?: CloseButtonProps["iconSize"];
    icon?: CloseButtonProps["icon"];
    disabled?: CloseButtonProps["disabled"];
    children?: CloseButtonProps["children"];
  }
>;

const defaults = defaultsOf<DrawerCloseButtonProps>("DrawerCloseButton")({
  variant: "transparent",
});

export function DrawerCloseButton(rawProps: DrawerCloseButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const drawer = useDrawer("Drawer.CloseButton");
  const carried = drawer.carried({ root: "close" });
  const { root } = drawer.behaviour.bind(
    createParts("DrawerCloseButton", styles, props, {
      keep: ["children", "size", "variant"],
      own: { "aria-label": "Close" },
      carried,
      wraps: [],
    }),
    { root: { slot: "close" } },
  );
  return (
    <CloseButton
      {...root}
      size={props.size}
      variant={props.variant}
      unstyled={isUnstyled(props, carried)}
    >
      {props.children}
    </CloseButton>
  );
}

DrawerCloseButton.classes = { root: stableClass("DrawerCloseButton", "root") };
DrawerCloseButton.extend = extend<DrawerCloseButtonProps>;
DrawerCloseButton.withProps = withProps(DrawerCloseButton);
