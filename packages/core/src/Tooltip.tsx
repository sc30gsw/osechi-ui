import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, Show } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import { callHandler } from "#/src/call-handler.ts";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { floatingLayerLook } from "#/src/floating-layer-look.ts";
import { attachedOnce, attachProps, Panel, soleOf } from "#/src/sole-element.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { createTooltipBase, tooltipDefaults, type TooltipOwnProps } from "#/src/tooltip-base.ts";
import { TooltipGroup } from "#/src/tooltip-group.tsx";
import { type PlacedByTheTooltip, tooltipLook, wrappedWidth } from "#/src/tooltip-look.ts";
import { tooltipVariables } from "#/src/Tooltip.variables.ts";
import { TooltipFloating } from "#/src/TooltipFloating.tsx";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const forcedColors = "@media (forced-colors: active)";

const parts = stylex.create({
  root: {
    pointerEvents: { default: "none", "[data-interactive]": "auto" },
  },
  arrow: {
    backgroundColor: { default: "var(--tooltip-bg)", [forcedColors]: "CanvasText" },
    boxSizing: "border-box",
    zIndex: 1,
  },
});

const own = withSharedLook(tooltipLook, parts);
const styles = withSharedLook(floatingLayerLook, own);

export type TooltipProps = ElementProps<
  "div",
  typeof styles,
  TooltipOwnProps &
    PlacedByTheTooltip & {
      /** The tooltip's background: a palette, a palette's shade or any CSS colour. */
      color?: OsechiColor;
      /** The theme's `autoContrast` unless given. On, the text on `color` is the one that meets its contrast: a palette's own text, or black or white for a shade or any other colour. `false` makes it the theme's white. */
      autoContrast?: boolean;
    }
>;

const defaults = defaultsOf<TooltipProps>(tooltipVariables)(tooltipDefaults);

const refusal =
  "Tooltip takes one element, or a component that renders one, as its child, or an element as its target. Text, a number, a fragment and several elements are not supported.";

const heardOnTheTarget = [
  "onClick",
  "onMouseEnter",
  "onMouseLeave",
  "onMouseMove",
  "onPointerDown",
  "onPointerEnter",
] as const;

const ownKeys = [
  "defaultOpened",
  "openDelay",
  "closeDelay",
  "interactive",
  "closeOnEscape",
  "closeOnClickOutside",
  "disabled",
  "position",
  "offset",
  "inline",
  "hideDetached",
  "withArrow",
  "arrowSize",
  "arrowOffset",
  "arrowRadius",
  "arrowPosition",
  "multiline",
  "zIndex",
  "keepMounted",
  "withinPortal",
  "color",
  "autoContrast",
  "label",
  "children",
  "target",
  "opened",
  "events",
  "onPositionChange",
  "middlewares",
  "portalProps",
  "transitionProps",
  "ref",
  ...heardOnTheTarget,
] as const satisfies readonly (keyof TooltipProps)[];

const rootVariables = rootVariablesOf(tooltipVariables, defaults, {
  variables: { "tooltip-radius": "radius" },
  color: { filled: { color: "--tooltip-bg", text: "--tooltip-color" } },
});

export function Tooltip(rawProps: TooltipProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const base = createTooltipBase(props);
  const { root, part } = base.behaviour.bind(
    createParts(tooltipVariables, styles, props, {
      keep: ownKeys,
      ...rootVariables,
      mod: () => ({
        position: base.floating.position(),
        multiline: props.multiline,
        interactive: base.takesPointer(),
      }),
      keptStyle: () => ({
        ...wrappedWidth(props),
        ...base.panelStyle(),
      }),
      hiddenByStyle: base.floating.detached,
    }),
    {
      root: {
        slot: "content",
        own: { ref: base.floating.setDropdown },
        props: base.contentProps,
        bindsInThePage: {},
      },
    },
  );
  const arrow = part("arrow", () => ({ style: base.arrowStyle() }));

  const attach = (element: Element) => {
    const heard = Object.fromEntries(
      heardOnTheTarget.map((name) => [name, (event: Event) => heardBy(name, event)]),
    );
    attachProps(element, { ...heard, ref: [base.targetRef, props.ref] });
  };
  const heardBy = (name: (typeof heardOnTheTarget)[number], event: Event) => {
    callHandler(props[name], event);
  };

  const isForATarget = createMemo(() => Boolean(props.target));
  const child = children(() => (isForATarget() ? undefined : props.children));
  const target = attachedOnce(
    child,
    () => (isForATarget() ? base.givenTarget() : soleOf(child(), refusal)),
    attach,
  );

  return (
    <>
      {target()}
      <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
        <Show when={base.mounted()}>
          <Panel>
            <div {...root} id={base.panelId()}>
              {props.label}
              <Show when={props.withArrow}>
                <div role="presentation" {...arrow} />
              </Show>
            </div>
          </Panel>
        </Show>
      </OptionalPortal>
    </>
  );
}

Tooltip.Group = TooltipGroup;
Tooltip.Floating = TooltipFloating;
Tooltip.classes = {
  root: stableClass("Tooltip", "root"),
  arrow: stableClass("Tooltip", "arrow"),
};
Tooltip.varsResolver = varsResolverOf(tooltipVariables, defaults, rootVariables);
Tooltip.extend = extend<TooltipProps>;
Tooltip.withProps = withProps(Tooltip);
