import { Popover, PopoverDropdown, type PopoverProps, type PopoverTargetProps } from "@osechi/core";
import {
  callHandler,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  rendersSomething,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import { children, createMemo, Show, untrack } from "solid-js";
import { madeOnce } from "#/src/internal-filter-chip.ts";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import { CrossIcon, PlusIcon } from "#/src/internal-filter-icons.tsx";
import type { DataAttributes } from "#/src/types.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridFilterChip: DataGridFilterChipProps;
  }
}

const canHover = "@media (hover: hover)";
const isOpen = ':not([data-disabled]):has(> [aria-expanded="true"])';

const pressable = {
  WebkitTapHighlightColor: "transparent",
  alignItems: "center",
  appearance: "none",
  backgroundColor: {
    default: "transparent",
    ":active": tokens["--osechi-color-fill"],
    ":hover": { default: null, [canHover]: tokens["--osechi-color-fill"] },
  },
  color: "inherit",
  cursor: tokens["--osechi-cursor-type"],
  display: "inline-flex",
  font: "inherit",
  outlineColor: focusRing.color,
  outlineOffset: focusRing.inside,
  outlineStyle: { default: "none", ":focus-visible": "solid" },
  outlineWidth: focusRing.width,
  touchAction: "manipulation",
} as const;

const styles = stylex.create({
  root: {
    alignItems: "stretch",
    backgroundColor: {
      default: "transparent",
      "[data-active]": tokens["--osechi-color-surface"],
      [isOpen]: tokens["--osechi-color-surface"],
    },
    borderColor: {
      default: tokens["--osechi-color-separator"],
      [isOpen]: focusRing.color,
    },
    borderRadius: tokens["--osechi-radius-lg"],
    borderStyle: { default: "dashed", "[data-active]": "solid", [isOpen]: "solid" },
    borderWidth: "0.0625rem",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    display: "inline-flex",
    flexShrink: 0,
    fontSize: "var(--data-grid-toolbar-font-size)",
    height: "max(1.625rem, var(--data-grid-toolbar-control-height))",
    lineHeight: 1.55,
    maxWidth: "100%",
    opacity: { default: null, "[data-disabled]": 0.5 },
    pointerEvents: { default: null, "[data-disabled]": "none" },
    whiteSpace: "nowrap",
  },
  filterChipControl: {
    ...pressable,
    borderEndEndRadius: { default: "inherit", ":not(:last-child)": 0 },
    borderEndStartRadius: "inherit",
    borderStartEndRadius: { default: "inherit", ":not(:last-child)": 0 },
    borderStartStartRadius: "inherit",
    borderWidth: 0,
    gap: "0.375rem",
    minWidth: "1.5rem",
    overflow: "hidden",
    paddingBlock: 0,
    paddingInline: "0.5rem",
  },
  filterChipLabel: {
    borderInlineEndColor: tokens["--osechi-color-separator"],
    borderInlineEndStyle: { default: "none", ":not(:last-child)": "solid" },
    borderInlineEndWidth: "0.0625rem",
    lineHeight: 1,
    paddingInlineEnd: { default: 0, ":not(:last-child)": "0.4375rem" },
  },
  filterChipOperator: {
    alignItems: "center",
    color: tokens["--osechi-color-muted"],
    display: "inline-flex",
    textTransform: "lowercase",
  },
  filterChipValue: {
    fontWeight: 500,
    maxWidth: "11.25rem",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  filterChipClear: {
    ...pressable,
    aspectRatio: 1,
    borderEndEndRadius: "inherit",
    borderEndStartRadius: 0,
    borderInlineEndWidth: 0,
    borderInlineStartColor: tokens["--osechi-color-separator"],
    borderInlineStartStyle: "solid",
    borderInlineStartWidth: "0.0625rem",
    borderBlockWidth: 0,
    borderStartEndRadius: "inherit",
    borderStartStartRadius: 0,
    flexShrink: 0,
    justifyContent: "center",
    padding: 0,
  },
  filterChipDropdown: {
    display: "flex",
    flexDirection: "column",
    fontSize: {
      default: "0.8125rem",
      '[data-size="xs"]': "0.75rem",
      '[data-size="md"]': "0.875rem",
      '[data-size="lg"]': "0.9375rem",
      '[data-size="xl"]': "1rem",
    },
    gap: "0.5rem",
    minWidth: "12.5rem",
    padding: "0.5rem",
    position: "absolute",
  },
});

export type DataGridFilterChipProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The name of the filter, such as the label of its column. */
    label?: JSX.Element;
    /** How the filter compares, between the label and the value, while the chip is active. */
    operator?: JSX.Element;
    /** What the filter holds, shown while the chip is active. */
    value?: JSX.Element;
    /** Whether the filter is on. Default: whether `value` shows something. */
    active?: boolean;
    /** What stands before the label, a plus while the chip is not active unless given. `null` shows nothing. */
    leftSection?: JSX.Element;
    /** Called when the user presses the clear button, which an active chip has when this is given. */
    onClear?: () => void;
    disabled?: boolean;
    /** The props of the button that holds the label and the value. */
    controlProps?: Omit<ComponentProps<"button">, "children"> & DataAttributes;
    /** The props of the clear button. */
    clearButtonProps?: Omit<ComponentProps<"button">, "children"> & DataAttributes;
    /** The props of the Popover that `children` stand in. */
    popoverProps?: Omit<PopoverProps, "children">;
    /** What edits the filter, in a Popover that the chip opens. Without it the chip is a button. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<DataGridFilterChipProps>("DataGridFilterChip")({});

function isDrawnOnTheServer(
  popover: DataGridFilterChipProps["popoverProps"],
  isDisabled: boolean | undefined,
): boolean {
  if (popover?.withinPortal !== false || isDisabled || popover.disabled) return false;
  return Boolean((popover.opened ?? popover.defaultOpened) || popover.keepMounted);
}

function Editor(props: { readonly made: JSX.Element }) {
  const shown = createMemo(() => madeOnce(props.made));
  return <>{shown()}</>;
}

/** A filter in the toolbar of a `DataGrid`: its name, what it holds, a button that clears it and a Popover that edits it. */
export function DataGridFilterChip(rawProps: DataGridFilterChipProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.FilterChip");
  const value = children(() => props.value);
  const label = children(() => props.label);
  const operator = children(() => props.operator);
  const leftSection = createMemo(() => props.leftSection);
  const showsPlus = () => {
    const given = leftSection();
    return given === undefined && !isActive();
  };
  const editor = createMemo<{ readonly given: JSX.Element } | undefined>(
    () => ({ given: props.children }),
    untrack(() => isDrawnOnTheServer(props.popoverProps, props.disabled))
      ? { loadingValue: undefined }
      : { ssrSource: "client", loadingValue: undefined },
  );
  const hasEditor = () => {
    const made = editor();
    return made === undefined ? "children" in props : rendersSomething(made.given);
  };
  const isActive = () => props.active ?? rendersSomething(value());
  const { root, part } = createParts("DataGridFilterChip", styles, props, {
    keep: [
      "active",
      "children",
      "clearButtonProps",
      "controlProps",
      "disabled",
      "label",
      "leftSection",
      "onClear",
      "operator",
      "popoverProps",
      "value",
    ],
    drawnByComponents: ["filterChipDropdown"],
    mod: () => ({ active: isActive(), disabled: props.disabled }),
    carried: grid.carried({
      root: "filterChip",
      filterChipClear: "filterChipClear",
      filterChipControl: "filterChipControl",
      filterChipDropdown: "filterChipDropdown",
      filterChipLabel: "filterChipLabel",
      filterChipOperator: "filterChipOperator",
      filterChipValue: "filterChipValue",
    }),
  });
  let control: HTMLButtonElement | undefined;
  const content = () => (
    <>
      <Show when={showsPlus()} fallback={leftSection()}>
        <PlusIcon />
      </Show>
      <Show when={rendersSomething(label())}>
        <span {...part("filterChipLabel")}>{label()}</span>
      </Show>
      <Show when={isActive() && rendersSomething(operator())}>
        <span {...part("filterChipOperator")}>{operator()}</span>
      </Show>
      <Show when={isActive() && rendersSomething(value())}>
        <span {...part("filterChipValue")}>{value()}</span>
      </Show>
    </>
  );
  const chipButton = (
    own: () => ComponentProps<"button"> | undefined,
    ...refs: ComponentProps<"button">["ref"][]
  ) => (
    <button
      type="button"
      disabled={props.disabled}
      {...part("filterChipControl", () => own())}
      ref={[
        (element) => {
          control = element;
        },
        untrack(() => props.controlProps?.ref) ?? [],
        ...refs,
      ]}
    >
      {content()}
    </button>
  );
  return (
    <div {...root}>
      <Show when={hasEditor()} fallback={chipButton(() => props.controlProps)}>
        <Popover
          position="bottom-start"
          offset={6}
          trapFocus
          returnFocus
          unstyled={props.unstyled}
          {...props.popoverProps}
          id={props.popoverProps?.id ?? (props.controlProps?.id || undefined)}
          disabled={props.disabled || props.popoverProps?.disabled}
        >
          <Popover.Target {...(props.controlProps as Partial<PopoverTargetProps>)}>
            {(target) =>
              chipButton(
                () => target,
                untrack(() => target.ref),
              )
            }
          </Popover.Target>
          <PopoverDropdown
            {...part("filterChipDropdown", () => ({
              "data-size": grid.size,
              unstyled: props.unstyled,
            }))}
          >
            <Editor made={editor()?.given} />
          </PopoverDropdown>
        </Popover>
      </Show>
      <Show when={isActive() && props.onClear}>
        <button
          type="button"
          aria-label={grid.label("clearFilter")}
          disabled={props.disabled}
          {...part("filterChipClear", () => props.clearButtonProps)}
          onClick={(event) => {
            callHandler(props.clearButtonProps?.onClick, event);
            control?.focus();
            props.onClear?.();
          }}
        >
          <CrossIcon />
        </button>
      </Show>
    </div>
  );
}

DataGridFilterChip.classes = {
  root: stableClass("DataGridFilterChip", "root"),
  filterChipClear: stableClass("DataGridFilterChip", "filterChipClear"),
  filterChipControl: stableClass("DataGridFilterChip", "filterChipControl"),
  filterChipDropdown: stableClass("DataGridFilterChip", "filterChipDropdown"),
  filterChipLabel: stableClass("DataGridFilterChip", "filterChipLabel"),
  filterChipOperator: stableClass("DataGridFilterChip", "filterChipOperator"),
  filterChipValue: stableClass("DataGridFilterChip", "filterChipValue"),
};
DataGridFilterChip.extend = extend<DataGridFilterChipProps>;
DataGridFilterChip.withProps = withProps(DataGridFilterChip);
