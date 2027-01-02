import { unbuilt } from "#/spec/fixtures.ts";
import type { Children, FunctionEntry, Node, Props, Reference, Rendered } from "#/spec/format.ts";

export const menuReference = {
  props: [
    "alignItemsLabels",
    "checkIcon",
    "opened",
    "defaultOpened",
    "onChange",
    "onOpen",
    "onClose",
    "onDismiss",
    "disabled",
    "position",
    "width",
    "radius",
    "shadow",
    "zIndex",
    "withArrow",
    "withOverlay",
    "overlayProps",
    "closeOnClickOutside",
    "clickOutsideEvents",
    "closeOnEscape",
    "trapFocus",
    "returnFocus",
    "keepMounted",
    "withinPortal",
    "id",
    "withRoles",
    "children",
    "closeDelay",
    "closeOnItemClick",
    "loop",
    "menuItemTabIndex",
    "openDelay",
    "trigger",
    "variant",
    "withInitialFocusPlaceholder",
  ],
  parts: [
    "dropdown",
    "arrow",
    "overlay",
    "item",
    "itemLabel",
    "itemBody",
    "itemDescription",
    "itemIndicator",
    "itemSection",
    "label",
    "divider",
  ],
  variables: [],
  exports: [
    "MenuTarget",
    "MenuDropdown",
    "MenuItem",
    "MenuCheckboxItem",
    "MenuCheckboxGroup",
    "MenuRadioItem",
    "MenuRadioGroup",
    "MenuLabel",
    "MenuDivider",
  ],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

export type MenuEntry = FunctionEntry<typeof menuReference>;

export type Member =
  | "MenuDropdown"
  | "MenuItem"
  | "MenuCheckboxItem"
  | "MenuRadioItem"
  | "MenuLabel"
  | "MenuDivider";

const target = (props: Props = {}): Node<"MenuTarget"> =>
  unbuilt("MenuTarget", props, [unbuilt("Box", { component: "button", type: "button" }, "Open")]);

export const item = (name: Children, props: Props = {}): Node<"MenuItem"> =>
  unbuilt("MenuItem", props, name);

export function menu(props: Props = {}, inside: Children = [item("Apple")]): Node<"Menu"> {
  return unbuilt("Menu", { withinPortal: false, transitionProps: { duration: 0 }, ...props }, [
    target(),
    unbuilt("MenuDropdown", {}, inside),
  ]);
}

export const openedMenu = (props: Props = {}, inside?: Children) =>
  menu({ defaultOpened: true, ...props }, inside);

export function everyPart(
  of: Partial<Record<Member, Props>> = {},
  props: Props = {},
): Node<"Menu"> {
  return unbuilt(
    "Menu",
    {
      defaultOpened: true,
      withinPortal: false,
      withArrow: true,
      alignItemsLabels: "all",
      transitionProps: { duration: 0 },
      ...props,
    },
    [
      target(),
      unbuilt("MenuDropdown", of.MenuDropdown ?? {}, [
        unbuilt("MenuLabel", of.MenuLabel ?? {}, "Fruit"),
        unbuilt("MenuItem", { description: "Sour", leftSection: "L", ...of.MenuItem }, "Lemon"),
        unbuilt(
          "MenuCheckboxItem",
          { checked: true, rightSection: "R", ...of.MenuCheckboxItem },
          "Ripe",
        ),
        unbuilt(
          "MenuRadioItem",
          { checked: true, value: "s", rightSection: "R", ...of.MenuRadioItem },
          "Small",
        ),
        unbuilt("MenuDivider", of.MenuDivider ?? {}),
      ]),
    ],
  );
}

type Shown = Pick<Rendered, "all" | "at">;

export const menuDropdownOf = ({ at }: Shown) => at({ of: "MenuDropdown", part: "root" });

export const itemsOf = ({ all }: Shown) => all({ of: "MenuItem", part: "root" });

export const itemOf = (rendered: Shown, index = 0): HTMLElement => {
  const found = itemsOf(rendered)[index];
  if (found === undefined) throw new Error(`The menu has no item ${index}.`);
  return found;
};

export const menuIsShown = ({ all }: Shown): boolean =>
  all({ of: "MenuDropdown", part: "root" }).some((dropdown) => dropdown.matches(":popover-open"));
