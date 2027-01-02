import type { JSX } from "@solidjs/web";
import { flush, latest, omit, onCleanup, Show, untrack } from "solid-js";
import { carrierOf } from "#/src/carried-styling.ts";
import { createDelayedHover } from "#/src/create-delayed-hover.ts";
import { isGiven } from "#/src/is-given.ts";
import {
  MenuContext,
  type MenuLabelAlignment,
  type MenuPart,
  type MenuVariant,
} from "#/src/menu-context.ts";
import {
  menuAfterDelay,
  type MenuAnswer,
  menuAnswer,
  type MenuAsk,
  type MenuTrigger,
} from "#/src/menu-states.ts";
import { MenuTarget } from "#/src/menu-target.tsx";
import { MenuCheckboxGroup } from "#/src/menu-checkbox-group.tsx";
import { MenuCheckboxItem } from "#/src/MenuCheckboxItem.tsx";
import { MenuDivider } from "#/src/MenuDivider.tsx";
import { MenuDropdown } from "#/src/MenuDropdown.tsx";
import { MenuItem } from "#/src/MenuItem.tsx";
import { MenuLabel } from "#/src/MenuLabel.tsx";
import { MenuRadioGroup } from "#/src/menu-radio-group.tsx";
import { MenuRadioItem } from "#/src/MenuRadioItem.tsx";
import { createOptionsOnceLoaded } from "#/src/options-once-loaded.ts";
import { givenPartStyles } from "#/src/part-sources.ts";
import type { StylesApiProps } from "#/src/part-props.ts";
import { defaultsOf, extend, type WithDefaults, withDefaults, withProps } from "#/src/parts.ts";
import type { PopoverOwnProps } from "#/src/popover-base.ts";
import { usePopover } from "#/src/popover-context.ts";
import { Popover } from "#/src/popover.tsx";
import { createShownValue, isFlushing } from "#/src/shown-value.ts";
import { stableClass } from "#/src/stable-class.ts";
import { classesOf } from "#/src/styles-api.ts";
import { useTheme } from "#/src/theme-context.ts";

type MenuOwnProps = Omit<
  PopoverOwnProps,
  "clickOutsideEvents" | "onChange" | "onClose" | "onOpen" | "opened" | "returnFocus" | "trapFocus"
> & {
  /** Whether the dropdown is open. Giving it makes the Menu controlled: it changes only when this does, and `onChange` asks for the change. */
  opened?: boolean;
  /** Called with the state that a press, the pointer, Escape or an item asks for. A change the app makes to `opened` does not call it. */
  onChange?: (opened: boolean) => void;
  /** Called when the Menu opens, or asks to. A change the app makes to `opened` does not call it. */
  onOpen?: () => void;
  /** Called when the Menu closes, or asks to. A change the app makes to `opened` does not call it. */
  onClose?: () => void;
  /** What opens the dropdown. With `click-hover` the pointer opens it, and a press on the target keeps it open when the pointer leaves the target. The keyboard cannot open one with `hover`. */
  trigger?: MenuTrigger;
  /** Milliseconds the pointer waits on the target before the dropdown opens, with a `trigger` that hovers. With `click-hover` a press waits as long. */
  openDelay?: number;
  /** Milliseconds the dropdown stays once the pointer has left, with a `trigger` that hovers. */
  closeDelay?: number;
  /** Whether a press on an item closes the dropdown. The `closeMenuOnClick` of an item comes first. */
  closeOnItemClick?: boolean;
  /** Whether the arrow keys go from the last item to the first, and back. */
  loop?: boolean;
  /** The `tabindex` of every item. Give `0` to a menu of links that Tab goes through. */
  menuItemTabIndex?: -1 | 0;
  /** Focuses the dropdown when it opens, and not its first item. Does nothing with `keepMounted` or without `trapFocus`. */
  withInitialFocusPlaceholder?: boolean;
  /** Moves focus into the open dropdown and keeps Tab inside, unless `keepMounted` is on. */
  trapFocus?: boolean;
  /** Gives focus back when the dropdown closes, if it is still inside or on nothing: to the target after a press on an item inside, and otherwise to where it was. Escape gives it back with `false` too. */
  returnFocus?: boolean;
  /** The events that count as a press outside, `mousedown`, `touchstart` and `keydown` unless given. */
  clickOutsideEvents?: readonly (keyof DocumentEventMap)[];
  /** The ground of the item under the pointer or with the focus: with `default` grey, or a tint of the item's `color`, and with `filled` that `color` or the primary one. */
  variant?: MenuVariant;
  /** Which items leave room for a check mark before their label, so that the labels line up: every item with `all`, the checkbox and radio items with `with-indicators`, and only a checked item with `none`. */
  alignItemsLabels?: MenuLabelAlignment;
  /** Drawn in every checked item in place of the tick or the dot, unless the item has a `checkIcon`: text, a number, or a function called for each item. `null` and `false` draw nothing. */
  checkIcon?: string | number | false | null | (() => JSX.Element);
};

/** @public */
export type MenuProps = MenuOwnProps &
  Omit<
    StylesApiProps<{ readonly [Part in MenuPart]: unknown }, MenuOwnProps>,
    "mod" | "size" | "variant"
  > & {
    /** `Menu.Target` and `Menu.Dropdown`. */
    children?: JSX.Element;
  };

const menuDefaults = {
  alignItemsLabels: "with-indicators",
  closeDelay: 100,
  closeOnItemClick: true,
  disabled: false,
  keepMounted: false,
  loop: true,
  menuItemTabIndex: -1,
  openDelay: 0,
  returnFocus: true,
  trapFocus: true,
  trigger: "click",
  variant: "default",
  withInitialFocusPlaceholder: true,
} as const;

const outsideEvents = ["mousedown", "touchstart", "keydown"] as const;

const defaults = defaultsOf<MenuProps>("Menu")(menuDefaults);

const ownKeys = [
  "alignItemsLabels",
  "attributes",
  "checkIcon",
  "children",
  "classes",
  "closeDelay",
  "closeOnItemClick",
  "defaultOpened",
  "loop",
  "menuItemTabIndex",
  "onChange",
  "onClose",
  "onOpen",
  "openDelay",
  "opened",
  "styles",
  "trigger",
  "variant",
  "vars",
  "withInitialFocusPlaceholder",
] as const;

type LoadedMenuProps = WithDefaults<MenuProps, typeof menuDefaults>;

const mayComeDuringAnUpdate = ({ isTrusted, type }: Event) =>
  !isTrusted || /^(?:focus|blur)/.test(type);

function landUnlessUpdating(): void {
  if (isFlushing()) return;
  if (window.event === undefined || !mayComeDuringAnUpdate(window.event)) flush();
}

function createMenuState(props: LoadedMenuProps) {
  const [opened, setOpened] = createShownValue({
    value: () => props.opened,
    defaultValue: () => props.defaultOpened,
    finalValue: false,
    onChange: (next: boolean) => untrack(() => props.onChange)?.(next),
  });
  let pinned = false;
  let disposed = false;
  onCleanup(() => {
    disposed = true;
  });
  const state = () => ({ opened: latest(opened), pinned });
  const settings = () => ({ trigger: props.trigger, disabled: props.disabled });
  const hover = createDelayedHover({
    open: () => follow(untrack(() => menuAfterDelay("open", state(), settings()))),
    close: () => follow(untrack(() => menuAfterDelay("close", state(), settings()))),
    openDelay: () => props.openDelay,
    closeDelay: () => props.closeDelay,
  });
  const turn = (next: boolean) => {
    hover.clearTimeouts();
    if (untrack(() => latest(opened)) === next) return;
    const { asks, told } = untrack(() => ({
      asks: props.onChange,
      told: next ? props.onOpen : props.onClose,
    }));
    landUnlessUpdating();
    if (disposed) asks?.(next);
    else setOpened(next);
    landUnlessUpdating();
    told?.();
  };
  function follow(answer: MenuAnswer): void {
    pinned = answer.pinned;
    if (answer.does === "open-later") hover.openDropdown();
    else if (answer.does === "close-later") hover.closeDropdown();
    else if (answer.does !== "nothing") turn(answer.does === "open");
  }
  return {
    opened,
    ask: (what: MenuAsk) => follow(untrack(() => menuAnswer(what, state(), settings()))),
  };
}

function Provided(props: {
  readonly menu: LoadedMenuProps;
  readonly ask: (what: MenuAsk) => void;
}): JSX.Element {
  const theme = useTheme();
  const popover = usePopover("Menu");
  const given = () => props.menu;
  const focusTheTarget = () => {
    const active = document.activeElement;
    if (!given().returnFocus || !popover.floating.dropdown()?.contains(active)) return;
    popover.floating.target()?.focus({ preventScroll: true });
  };
  return (
    <MenuContext
      value={{
        ask: (what) => {
          if (what === "item-press") untrack(focusTheTarget);
          props.ask(what);
        },
        variant: () => given().variant,
        loop: () => given().loop,
        closeOnItemClick: () => given().closeOnItemClick,
        alignItemsLabels: () => given().alignItemsLabels,
        checkIcon: () => {
          const { checkIcon } = given();
          return typeof checkIcon === "function" ? checkIcon() : checkIcon;
        },
        itemTabIndex: () => given().menuItemTabIndex,
        isSized: () => isGiven(given().width),
        focusesTheDropdown: () => given().withInitialFocusPlaceholder,
        carried: carrierOf("Menu", untrack(given), theme, { passesUnstyled: true }),
      }}
    >
      {given().children}
    </MenuContext>
  );
}

function LoadedMenu(props: LoadedMenuProps): JSX.Element {
  const theme = useTheme();
  const { opened, ask } = createMenuState(props);
  return (
    <Popover
      {...omit(props, ...ownKeys)}
      attributes={{ overlay: props.attributes?.overlay }}
      classes={{
        overlay: [Menu.classes.overlay, classesOf(props.classes, theme(), props).overlay],
      }}
      styles={{ overlay: givenPartStyles(props, theme()).overlay }}
      clickOutsideEvents={props.clickOutsideEvents ?? outsideEvents}
      opened={opened()}
      trapFocus={props.trapFocus && !props.keepMounted}
      onChange={(next) => ask(next ? "agent-open" : "dismissal")}
    >
      <Provided menu={props} ask={ask} />
    </Popover>
  );
}

/** @public */
export function Menu(rawProps: MenuProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const optionsOnceLoaded = createOptionsOnceLoaded(props);
  return (
    <Show when={optionsOnceLoaded()}>
      <LoadedMenu {...props} />
    </Show>
  );
}

Menu.Target = MenuTarget;
Menu.Dropdown = MenuDropdown;
Menu.Item = MenuItem;
Menu.CheckboxItem = MenuCheckboxItem;
Menu.CheckboxGroup = MenuCheckboxGroup;
Menu.RadioItem = MenuRadioItem;
Menu.RadioGroup = MenuRadioGroup;
Menu.Label = MenuLabel;
Menu.Divider = MenuDivider;
Menu.classes = {
  dropdown: stableClass("Menu", "dropdown"),
  arrow: stableClass("Menu", "arrow"),
  overlay: stableClass("Menu", "overlay"),
  item: stableClass("Menu", "item"),
  itemLabel: stableClass("Menu", "itemLabel"),
  itemBody: stableClass("Menu", "itemBody"),
  itemDescription: stableClass("Menu", "itemDescription"),
  itemIndicator: stableClass("Menu", "itemIndicator"),
  itemSection: stableClass("Menu", "itemSection"),
  label: stableClass("Menu", "label"),
  divider: stableClass("Menu", "divider"),
};
Menu.extend = extend<MenuProps>;
Menu.withProps = withProps(Menu);
