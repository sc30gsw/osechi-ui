import { expect } from "vite-plus/test";
import { drawnUntil, unbuilt } from "#/spec/fixtures.ts";
import type {
  Children,
  Fixture,
  FunctionEntry,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";

export const popoverReference = {
  props: [
    "opened",
    "defaultOpened",
    "onChange",
    "onOpen",
    "onClose",
    "onDismiss",
    "disabled",
    "position",
    "offset",
    "onPositionChange",
    "middlewares",
    "preventPositionChangeWhenVisible",
    "hideDetached",
    "width",
    "radius",
    "shadow",
    "zIndex",
    "withArrow",
    "arrowSize",
    "arrowOffset",
    "arrowRadius",
    "arrowPosition",
    "withOverlay",
    "overlayProps",
    "closeOnClickOutside",
    "clickOutsideEvents",
    "clickOutsideCapture",
    "closeOnEscape",
    "trapFocus",
    "returnFocus",
    "keepMounted",
    "keepMountedMode",
    "withinPortal",
    "portalProps",
    "transitionProps",
    "onEnterTransitionEnd",
    "onExitTransitionEnd",
    "id",
    "withRoles",
    "children",
  ],
  parts: ["dropdown", "arrow", "overlay"],
  variables: ["--popover-radius", "--popover-shadow"],
  exports: [
    "PopoverTarget",
    "PopoverContextMenu",
    "PopoverDropdown",
    "PopoverGroup",
    "PopoverScrollArea",
  ],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

export type PopoverEntry = FunctionEntry<typeof popoverReference>;

type Place = { readonly left: number; readonly top: number };

const middle: Place = { left: 150, top: 300 };

const target = (at: Place = middle, props: Props = {}): Node<"Box"> =>
  unbuilt(
    "Box",
    {
      component: "button",
      type: "button",
      ...props,
      style: {
        position: "fixed",
        left: `${at.left}px`,
        top: `${at.top}px`,
        width: "100px",
        height: "40px",
      },
    },
    "Open",
  );

export const sized = (width = 120, height = 60): Node<"Box"> =>
  unbuilt("Box", { style: { width: `${width}px`, height: `${height}px` } }, "Content");

type Around = {
  readonly at?: Place;
  readonly ofTarget?: Props;
  readonly targetFixed?: Props;
  readonly ofDropdown?: Props;
  readonly content?: Children;
};

export function popover(
  props: Props = {},
  { at, ofTarget = {}, targetFixed, ofDropdown = {}, content = [sized()] }: Around = {},
): Node<"Popover"> {
  return unbuilt("Popover", { withinPortal: false, transitionProps: { duration: 0 }, ...props }, [
    {
      ...unbuilt("PopoverTarget", ofTarget, [target(at)]),
      ...(targetFixed === undefined ? {} : { withProps: targetFixed }),
    },
    unbuilt("PopoverDropdown", ofDropdown, content),
  ]);
}

export const opened = (props: Props = {}, around?: Around): Fixture =>
  popover({ opened: true, ...props }, around);

export const dropdownOf = ({ at }: Pick<Rendered, "at">) =>
  at({ of: "PopoverDropdown", part: "root" });

export const arrowOf = ({ at }: Pick<Rendered, "at">) =>
  at({ of: "PopoverDropdown", part: "arrow" });

export const isShown = ({ all }: Pick<Rendered, "all">): boolean =>
  all({ of: "PopoverDropdown", part: "root" }).some(
    (dropdown) => dropdown.matches(":popover-open") && dropdown.checkVisibility(),
  );

const passes = (check: () => void): boolean => {
  try {
    check();
    return true;
  } catch {
    return false;
  }
};

export const soon = (check: () => void): Promise<void> =>
  drawnUntil(() => passes(check), "the check fails").catch(check);

export const shows = (rendered: Pick<Rendered, "all">, is = true) =>
  soon(() => expect(isShown(rendered), "the dropdown is shown").toBe(is));

export const boxOf = (element: Element) => element.getBoundingClientRect();

export const near = (pixels: number) => expect.closeTo(pixels, -0.08);
