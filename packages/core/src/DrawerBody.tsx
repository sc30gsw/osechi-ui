import * as stylex from "@stylexjs/stylex";
import { useDrawer } from "#/src/drawer-context.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const padding = `var(--mb-padding, calc(1.5 * ${tokens["--osechi-spacing-md"]}))`;
const roomForFocusRing = `min(${focusRing.width} + ${focusRing.outside}, ${padding} / 2)`;

const styles = stylex.create({
  root: {
    "--scrollarea-scrollbar-z-index": "initial",
    color: tokens["--osechi-color-muted"],
    flex: "0 0 auto",
    fontSize: tokens["--osechi-font-size-sm"],
    lineHeight: 1.43,
    padding,
    paddingBottom: {
      default: roomForFocusRing,
      ":last-child": padding,
    },
    paddingTop: {
      default: roomForFocusRing,
      ":first-child": padding,
    },
  },
});

export type DrawerBodyProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<DrawerBodyProps>("DrawerBody")({});

export function DrawerBody(rawProps: DrawerBodyProps) {
  const props = withDefaults(defaults, rawProps);
  const drawer = useDrawer("Drawer.Body");
  const id = drawer.body.add(() => props.id);
  const { root } = drawer.behaviour.bind(
    createParts("DrawerBody", styles, props, {
      keep: ["children"],
      own: {
        get id() {
          return id();
        },
      },
      carried: drawer.carried({ root: "body" }),
    }),
    { root: { slot: "description" } },
  );
  return <div {...root}>{props.children}</div>;
}

DrawerBody.classes = { root: stableClass("DrawerBody", "root") };
DrawerBody.extend = extend<DrawerBodyProps>;
DrawerBody.withProps = withProps(DrawerBody);
