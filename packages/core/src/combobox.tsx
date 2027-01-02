import type { JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";
import { ComboboxChevron } from "#/src/ComboboxChevron.tsx";
import { ComboboxClearButton } from "#/src/ComboboxClearButton.tsx";
import { ComboboxContext, type ComboboxPart } from "#/src/combobox-context.ts";
import { ComboboxHiddenInput } from "#/src/combobox-hidden-input.tsx";
import type { ComboboxSize } from "#/src/combobox-sizes.ts";
import type { ComboboxDropdownEventSource, ComboboxStore } from "#/src/combobox-store.ts";
import {
  ComboboxDropdownTarget,
  ComboboxEventsTarget,
  ComboboxTarget,
} from "#/src/combobox-targets.tsx";
import { ComboboxDropdown } from "#/src/ComboboxDropdown.tsx";
import { ComboboxEmpty } from "#/src/ComboboxEmpty.tsx";
import { ComboboxFooter } from "#/src/ComboboxFooter.tsx";
import { ComboboxGroup } from "#/src/ComboboxGroup.tsx";
import { ComboboxHeader } from "#/src/ComboboxHeader.tsx";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { ComboboxOption, type ComboboxOptionProps } from "#/src/ComboboxOption.tsx";
import { ComboboxOptions } from "#/src/ComboboxOptions.tsx";
import { ComboboxSearch } from "#/src/ComboboxSearch.tsx";
import { createCombobox } from "#/src/create-combobox.ts";
import type { FloatingMiddlewares } from "#/src/floating-middlewares.ts";
import type { InputContext } from "#/src/input-offsets.ts";
import { carrierOf, defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import type { StylesApiProps } from "#/src/part-props.ts";
import type { PopoverOwnProps } from "#/src/popover-base.ts";
import { Popover } from "#/src/popover.tsx";
import { PopoverScrollArea } from "#/src/PopoverScrollArea.tsx";
import { stableClass } from "#/src/stable-class.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";
import { comboboxDropdownVariables } from "#/src/ComboboxDropdown.variables.ts";
import { comboboxOptionsVariables } from "#/src/ComboboxOptions.variables.ts";
import { comboboxLength } from "#/src/combobox-sizes.ts";
import { useTheme } from "#/src/theme-context.ts";

type DecidedByTheStore =
  | "opened"
  | "defaultOpened"
  | "onChange"
  | "closeOnClickOutside"
  | "closeOnEscape"
  | "clickOutsideEvents"
  | "trapFocus"
  | "id"
  | "withRoles";

type ComboboxOwnProps = Omit<PopoverOwnProps, DecidedByTheStore | "onClose"> & {
  /** The store of `createCombobox` or `createVirtualizedCombobox`. The Combobox keeps one of its own unless given. */
  store?: ComboboxStore | null;
  /** Called with the `value` and the props of the option that is pressed, or that Enter submits in a `createCombobox` store. Close the dropdown here. */
  onOptionSubmit?: (value: ComboboxOptionValue, optionProps: ComboboxOptionProps) => void;
  /** Called when a press outside, Escape in the dropdown, the browser's back or an agent asks to close it. The store's `onDropdownClose` also hears the closes asked for through the store. */
  onClose?: () => void;
  /** The text size and the padding of the options: `xs` to `xl`, a number of pixels or any CSS length, `sm` unless given. */
  size?: ComboboxSize;
  /** The padding of the dropdown, a number of pixels or any CSS length. */
  dropdownPadding?: string | number;
  /** Drops the selection of the keys when the pointer comes over an option. */
  resetSelectionOnOptionHover?: boolean;
  /** The targets and `Combobox.Search` answer no key. Escape in the dropdown still closes it, and a press on an option still submits it. */
  readOnly?: boolean;
  /** `viewport` keeps the dropdown on its side and no higher than the room it has there. Give the list `max-height: var(--combobox-floating-options-max-height)` and `overflow: auto`. */
  floatingHeight?: "viewport";
};

/** @public */
export type ComboboxProps = ComboboxOwnProps &
  Omit<
    StylesApiProps<
      { readonly [Part in ComboboxPart]: unknown },
      ComboboxOwnProps,
      InputContext | undefined
    >,
    "mod" | "size"
  > & {
    /** The target and `Combobox.Dropdown`. */
    children?: JSX.Element;
  };

const defaults = defaultsOf<ComboboxProps>("Combobox")({
  keepMounted: true,
  keepMountedMode: "display-none",
  readOnly: false,
  resetSelectionOnOptionHover: false,
  size: "sm",
  width: "target",
  withinPortal: true,
});

const optionVariables = rootVariablesOf(comboboxOptionsVariables, defaults, {
  variables: {
    "combobox-option-fz": "size",
    "combobox-option-padding": ({ size }) => comboboxLength(size, "optionPadding"),
  },
});
const resolveOptions = varsResolverOf(
  comboboxOptionsVariables,
  defaults,
  optionVariables,
  "options",
);
const resolveDropdown = varsResolverOf(
  comboboxDropdownVariables,
  defaults,
  rootVariablesOf(comboboxDropdownVariables, defaults, {
    variables: { ...optionVariables.variables, "combobox-padding": "dropdownPadding" },
  }),
  "dropdown",
);

const appearsAtOnce = { duration: 0, transition: "fade" } as const;

const roomToTheEdge = 10;

function heldInTheViewport(given: FloatingMiddlewares | undefined): FloatingMiddlewares {
  const size = typeof given?.size === "object" ? given.size : {};
  const isGiven = given?.size !== undefined && given.size !== false;
  return {
    ...given,
    flip: false,
    size: {
      ...size,
      padding: size.padding ?? roomToTheEdge,
      apply: (room) => {
        const { style } = room.elements.floating;
        style.setProperty("--combobox-floating-max-height", `${room.availableHeight}px`);
        if (size.apply !== undefined) size.apply(room);
        else if (isGiven) {
          style.maxWidth = `${room.availableWidth}px`;
          style.maxHeight = `${room.availableHeight}px`;
        }
      },
    },
  };
}

const ownKeys = [
  "attributes",
  "children",
  "classes",
  "dropdownPadding",
  "floatingHeight",
  "middlewares",
  "onClose",
  "onOptionSubmit",
  "readOnly",
  "resetSelectionOnOptionHover",
  "size",
  "store",
  "styles",
  "transitionProps",
  "vars",
] as const;

/** @public */
export function Combobox(rawProps: ComboboxProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const ownStore = createCombobox();
  const store = untrack(() => props.store) ?? ownStore;
  let closedBy: ComboboxDropdownEventSource = "unknown";
  return (
    <ComboboxContext
      value={{
        store,
        size: () => props.size,
        dropdownPadding: () => props.dropdownPadding,
        floatingHeight: () => props.floatingHeight,
        readOnly: () => props.readOnly,
        resetsOnOptionHover: () => untrack(() => props.resetSelectionOnOptionHover),
        submit: (value, option) => untrack(() => props.onOptionSubmit)?.(value, option),
        heardEscapeInTheDropdown: () => {
          closedBy = "keyboard";
          setTimeout(() => {
            closedBy = "unknown";
          });
        },
        carried: carrierOf("Combobox", props, theme, { passesUnstyled: true }),
      }}
    >
      <Popover
        {...omit(props, ...ownKeys)}
        opened={store.dropdownOpened()}
        transitionProps={props.transitionProps ?? appearsAtOnce}
        middlewares={
          props.floatingHeight === "viewport"
            ? heldInTheViewport(props.middlewares)
            : props.middlewares
        }
        onChange={(opened) => {
          if (opened) return;
          props.onClose?.();
          store.closeDropdown(closedBy);
        }}
        withRoles={false}
      >
        {props.children}
      </Popover>
    </ComboboxContext>
  );
}

Combobox.Target = ComboboxTarget;
Combobox.EventsTarget = ComboboxEventsTarget;
Combobox.DropdownTarget = ComboboxDropdownTarget;
Combobox.Dropdown = ComboboxDropdown;
Combobox.ScrollArea = PopoverScrollArea;
Combobox.Options = ComboboxOptions;
Combobox.Option = ComboboxOption;
Combobox.Group = ComboboxGroup;
Combobox.Search = ComboboxSearch;
Combobox.Empty = ComboboxEmpty;
Combobox.Header = ComboboxHeader;
Combobox.Footer = ComboboxFooter;
Combobox.Chevron = ComboboxChevron;
Combobox.ClearButton = ComboboxClearButton;
Combobox.HiddenInput = ComboboxHiddenInput;
Combobox.classes = {
  options: stableClass("Combobox", "options"),
  dropdown: stableClass("Combobox", "dropdown"),
  option: stableClass("Combobox", "option"),
  search: stableClass("Combobox", "search"),
  empty: stableClass("Combobox", "empty"),
  footer: stableClass("Combobox", "footer"),
  header: stableClass("Combobox", "header"),
  group: stableClass("Combobox", "group"),
  groupLabel: stableClass("Combobox", "groupLabel"),
};
Combobox.varsResolver = (...given: Parameters<typeof resolveOptions>) => ({
  ...resolveOptions(...given),
  ...resolveDropdown(...given),
});
Combobox.extend = extend<ComboboxProps>;
Combobox.withProps = withProps(Combobox);
