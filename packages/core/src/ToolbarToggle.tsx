import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useToolbar } from "#/src/toolbar-context.ts";
import { createToolbarToggle } from "#/src/toolbar-toggle.ts";
import { toolbarToggleLook } from "#/src/toolbar-toggle-look.ts";

const own = stylex.create({ root: {} });

const styles = withSharedLook(toolbarToggleLook, own);

export type ToolbarToggleProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** Whether it is on, which `aria-pressed` tells. The app holds it: turn it over in `onClick`. Without it the toggle is a plain button, as for an action. Only a button may carry `aria-pressed`, so give a root that is a link and takes `active` `role="button"`. */
    active?: boolean;
    /** Takes no press, and no key of the toolbar reaches it. */
    disabled?: boolean;
    /** As wide as its content instead of square. */
    autoWidth?: boolean;
    /** An icon has no text, so name a toggle that holds only an icon with `aria-label`. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<ToolbarToggleProps>("ToolbarToggle")({ component: "button" });

export function ToolbarToggle<T extends ValidComponent = "button">(
  props: ToolbarToggleProps<T>,
): JSX.Element;
export function ToolbarToggle(props: ToolbarToggleProps): JSX.Element;
export function ToolbarToggle(rawProps: ToolbarToggleProps) {
  const props = withDefaults(defaults, rawProps);
  const toolbar = useToolbar("Toolbar.Toggle");
  const toggle = createToolbarToggle(toolbar, props, {
    drawnAs: props,
    active: () => props.active,
    disabled: () => props.disabled === true,
  });
  const { root } = toggle.behaviour.bind(
    createParts("ToolbarToggle", styles, props, {
      ...toggle.options,
      keep: ["active", "autoWidth", "children", "disabled"],
    }),
    { root: toggle.root },
  );
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root} {...toggle.attributes(root.tabindex)}>
      {props.children}
    </Root>
  );
}

ToolbarToggle.classes = { root: stableClass("ToolbarToggle", "root") };
ToolbarToggle.extend = extend<ToolbarToggleProps>;
const generic: <T extends ValidComponent = "button">(props: ToolbarToggleProps<T>) => JSX.Element =
  ToolbarToggle;
ToolbarToggle.withProps = withProps(generic);
