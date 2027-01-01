import * as stylex from "@stylexjs/stylex";
import type { JSX, ValidComponent } from "@solidjs/web";
import { untrack } from "solid-js";
import { TellAgentContext } from "#/src/agent-fields.ts";
import { disabledMark, isNativeButton } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import { isWrapped } from "#/src/carried-styling.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { giveRef } from "#/src/give-ref.ts";
import { usePagination } from "#/src/pagination-context.ts";
import { paginationLook } from "#/src/pagination-look.stylex.ts";
import { unlessGivenOnRoot } from "#/src/part-attributes.ts";
import { isUnstyled } from "#/src/part-sources.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { UnstyledButton } from "#/src/UnstyledButton.tsx";

const overUnstyledButton = ":nth-child(n)";

const halfTheGapTo = (side: string) => `calc((${paginationLook.controlSize} - ${side}) / 2)`;

const beyondAControlUnder = (side: string) => `min(0px, ${halfTheGapTo(side)})`;

const forcedColors = "@media (forced-colors: active)";

const styles = stylex.create({
  root: {
    WebkitUserSelect: "none",
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      ":hover:not([data-disabled], [data-active])": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default-hover"],
      },
      ":active:not([data-disabled], [data-active])": tokens["--osechi-color-default-hover"],
      "[data-active]": paginationLook.activeBackground,
      "[data-active]:active:not([data-disabled])": paginationLook.activePressed,
    },
    borderStyle: { default: null, "[data-active]": { default: null, [forcedColors]: "solid" } },
    borderWidth: { default: null, [forcedColors]: "0.125rem" },
    borderColor: { default: null, [forcedColors]: "Highlight" },
    borderRadius: `var(--pagination-control-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    color: {
      default: "inherit",
      "[data-active]": "var(--pagination-active-color, inherit)",
    },
    cursor: { default: null, "[data-disabled]": "not-allowed" },
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: { default: null, [overUnstyledButton]: paginationLook.fontSize },
    fontWeight: tokens["--osechi-font-weight-medium"],
    height: paginationLook.controlSize,
    justifyContent: "center",
    lineHeight: 1,
    minWidth: paginationLook.controlSize,
    opacity: { default: null, "[data-disabled]": statuses.disabledOpacity },
    paddingInline: {
      default: null,
      "[data-with-padding]": `calc(${paginationLook.controlSize} / 4)`,
    },
    position: "relative",
    transform: { default: null, ":active:not([data-disabled])": shrinks.to97 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}`,
    userSelect: "none",
    "::after": {
      content: '""',
      inset: beyondAControlUnder(targetSize.minimum),
      insetBlock: {
        default: null,
        [paginationLook.onATouchScreen]: beyondAControlUnder(paginationLook.fingerSize),
      },
      insetInline: {
        default: null,
        [paginationLook.onATouchScreen]: `min(-0.125rem, ${halfTheGapTo(targetSize.minimum)})`,
      },
      position: "absolute",
    },
  },
});

export type PaginationControlProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** Paints the control as the active page and gives it `aria-current="page"`. */
    active?: boolean;
    /** Leaves room beside the content, as a page number needs; `false` suits an icon. */
    withPadding?: boolean;
    disabled?: boolean;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<PaginationControlProps>("PaginationControl")({
  component: "button",
  withPadding: true,
});

export function PaginationControl<T extends ValidComponent = "button">(
  props: PaginationControlProps<T>,
): JSX.Element;
export function PaginationControl(props: PaginationControlProps): JSX.Element;
export function PaginationControl(rawProps: PaginationControlProps) {
  const props = withDefaults(defaults, rawProps);
  const context = usePagination("Pagination.Control");
  const disabled = () => props.disabled || context.disabled();
  const marked = () => disabled() || disabledMark(props);
  const carried = context.carried(untrack(() => isWrapped(props)) ? {} : { root: "control" });
  const { root } = createParts("PaginationControl", styles, props, {
    keep: ["active", "children", "disabled", "onClick", "withPadding"],
    mod: () => ({
      active: props.active,
      disabled: marked(),
      "with-padding": props.withPadding,
    }),
    own: {
      get "aria-current"() {
        return props.active ? unlessGivenOnRoot(props, "aria-current", "page" as const) : undefined;
      },
    },
    carried,
    isPressable: () => !marked(),
    wraps: [],
  });
  const refuseWhileDisabled = (event: Event) => {
    if (!disabled()) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const ref = (element: HTMLElement) => {
    element.addEventListener("click", refuseWhileDisabled);
    element.addEventListener("auxclick", refuseWhileDisabled);
    giveRef(root.ref, element);
  };
  const onClick = (event: MouseEvent) => {
    refuseWhileDisabled(event);
    if (!disabled()) callHandler(props.onClick, event);
  };
  return (
    <TellAgentContext value={null}>
      <UnstyledButton
        {...root}
        ref={ref}
        component={props.component}
        renderRoot={props.renderRoot}
        disabled={isNativeButton(props) && disabled()}
        aria-disabled={!isNativeButton(props) && disabled() ? "true" : root["aria-disabled"]}
        onClick={onClick}
        unstyled={isUnstyled(props, carried)}
      >
        {props.children}
      </UnstyledButton>
    </TellAgentContext>
  );
}

PaginationControl.classes = { root: stableClass("PaginationControl", "root") };
PaginationControl.extend = extend<PaginationControlProps>;
const generic: <T extends ValidComponent = "button">(
  props: PaginationControlProps<T>,
) => JSX.Element = PaginationControl;
PaginationControl.withProps = withProps(generic);
