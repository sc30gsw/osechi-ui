import { expect, vi } from "vite-plus/test";
import { unbuilt } from "#/spec/fixtures.ts";
import type { Children, FunctionEntry, Node, Props, Reference, Rendered } from "#/spec/format.ts";

export const tooltipReference = {
  props: [
    "label",
    "children",
    "target",
    "opened",
    "defaultOpened",
    "openDelay",
    "closeDelay",
    "events",
    "interactive",
    "closeOnEscape",
    "closeOnClickOutside",
    "disabled",
    "position",
    "offset",
    "onPositionChange",
    "middlewares",
    "inline",
    "hideDetached",
    "withArrow",
    "arrowSize",
    "arrowOffset",
    "arrowRadius",
    "arrowPosition",
    "multiline",
    "color",
    "autoContrast",
    "radius",
    "zIndex",
    "keepMounted",
    "withinPortal",
    "portalProps",
    "transitionProps",
    "ref",
    "onClick",
  ],
  parts: ["root", "arrow"],
  variables: ["--tooltip-radius"],
  exports: ["TooltipGroup", "TooltipFloating"],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

export type TooltipEntry = FunctionEntry<typeof tooltipReference>;

type Place = { readonly left: number; readonly top: number };

const middle: Place = { left: 150, top: 300 };

export const targetAt = ({ left, top }: Place = middle, content: Children = "Save"): Node<"Box"> =>
  unbuilt(
    "Box",
    {
      component: "button",
      type: "button",
      "data-target": "",
      style: {
        position: "fixed",
        left: `${left}px`,
        top: `${top}px`,
        width: "100px",
        height: "40px",
      },
    },
    content,
  );

const said = {
  label: "Saves the page",
  withinPortal: false,
  transitionProps: { duration: 0 },
} as const;

const tooltip = (props: Props = {}, at?: Place): Node<"Tooltip"> =>
  unbuilt("Tooltip", { ...said, ...props }, [targetAt(at)]);

export const shownTooltip = (props: Props = {}, at?: Place): Node<"Tooltip"> =>
  tooltip({ opened: true, ...props }, at);

export const closedTooltip = (props: Props = {}): Node<"Tooltip"> =>
  tooltip({ keepMounted: true, ...props });

export function targetOf({ container }: Pick<Rendered, "container">): HTMLElement {
  const target = container.querySelector<HTMLElement>("[data-target]");
  if (target === null) throw new Error("The fixture has no target.");
  return target;
}

export function panelOf({ container }: Pick<Rendered, "container">): HTMLElement {
  const panel = container.ownerDocument.querySelector<HTMLElement>(
    ".osechi-Tooltip-root, .osechi-TooltipFloating-root",
  );
  if (panel === null) throw new Error("The page has no tooltip.");
  return panel;
}

export const isShown = (tooltipShown: HTMLElement): boolean =>
  tooltipShown.matches(":popover-open") && tooltipShown.checkVisibility();

export const shows = ({ root }: Pick<Rendered, "root">, is = true) =>
  vi.waitFor(() => expect(isShown(root), "the tooltip is shown").toBe(is));

export const soon = (check: () => void) => vi.waitFor(check);

export const boxOf = (element: Element) => element.getBoundingClientRect();

export const near = (pixels: number) => expect.closeTo(pixels, -0.08);

export function pointerEnters(target: Element, pointerType = "mouse"): void {
  target.dispatchEvent(new PointerEvent("pointerenter", { pointerType }));
  target.dispatchEvent(new MouseEvent("mouseenter"));
}

export const pointerLeaves = (target: Element) =>
  void target.dispatchEvent(new MouseEvent("mouseleave", { clientX: 1, clientY: 1 }));
