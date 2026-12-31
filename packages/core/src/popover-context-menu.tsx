import { createLongPress } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, merge, omit, untrack } from "solid-js";
import { defaultsWithoutLook, extend, withDefaults, withProps } from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import { SoleTarget } from "#/src/sole-target.tsx";

const rolesThatExpand = [
  "application",
  "button",
  "checkbox",
  "columnheader",
  "combobox",
  "gridcell",
  "link",
  "listbox",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "rowheader",
  "switch",
  "tab",
  "treeitem",
];

const takesExpanded = [
  ":is(button, a[href]):not([role])",
  ...rolesThatExpand.map((role) => `[role="${role}"]`),
].join();

/** @public */
export type PopoverContextMenuChildProps = {
  readonly id?: string;
  readonly class: JSX.ClassValue;
  readonly ref: ((element: HTMLElement) => void)[];
  readonly "data-expanded": "true" | undefined;
  readonly "aria-haspopup": "dialog" | undefined;
  readonly "aria-expanded": "true" | "false" | undefined;
  readonly "aria-controls": string | undefined;
};

/** @public */
export type PopoverContextMenuProps = Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "children" | "class" | "style" | "id" | "ref"
> & {
  /** The element whose right click opens the Popover at the pointer, or a function that is given its props and spreads them on the element it returns. A handler of the element that prevents the default of `contextmenu` keeps the Popover closed. */
  children: JSX.Element | ((props: PopoverContextMenuChildProps) => JSX.Element);
  /** Goes on the element next to its own classes. */
  class?: JSX.ClassValue;
  /** Leaves a right click and a long press to the browser, which shows its own menu. */
  disabled?: boolean;
  /** How long a finger rests on the element until the Popover opens, in milliseconds, 500 unless given. */
  longPressDelay?: number;
};

const defaults = defaultsWithoutLook<PopoverContextMenuProps>("PopoverContextMenu")({
  disabled: false,
  longPressDelay: 500,
});

const refusal =
  "Popover.ContextMenu takes one element, a component that renders one, or a function that returns one. Text, a number, a fragment and several elements are not supported.";

const notSelectedByAHold = {
  "-webkit-touch-callout": "none",
  "-webkit-user-select": "none",
  "user-select": "none",
} as const;

function writeStyles(element: HTMLElement, styles: Readonly<Record<string, string>>): () => void {
  const before = Object.keys(styles).map(
    (name) => [name, element.style.getPropertyValue(name)] as const,
  );
  for (const [name, value] of Object.entries(styles)) element.style.setProperty(name, value);
  return () => {
    for (const [name, value] of before) element.style.setProperty(name, value);
  };
}

const innermostArea = new WeakMap<Event, EventTarget>();

function afterTheHandlersOfTheApp(event: Event, answer: () => void): void {
  const path = event.composedPath();
  const heard = new AbortController();
  const answerAtTheLast = (reached: Event) => {
    if (reached !== event || !(event.cancelBubble || event.currentTarget === path.at(-1))) return;
    heard.abort();
    answer();
  };
  for (const node of path) {
    node.addEventListener(event.type, answerAtTheLast, { signal: heard.signal });
  }
  setTimeout(() => heard.abort());
}

/** @public */
export function PopoverContextMenu(rawProps: PopoverContextMenuProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const popover = usePopover("Popover.ContextMenu");
  const [area, setArea] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true });
  const isOff = () => props.disabled || popover.look.disabled;

  let touch: "none" | "held" | "answered" = "none";
  const takesTheFirstPlace = (event: Event) => {
    const element = untrack(area);
    if (element !== undefined && !untrack(isOff)) innermostArea.set(event, element);
  };
  const letGo = () => {
    touch = "none";
  };
  const holds = createLongPress<HTMLElement>(
    (event) => {
      if (touch !== "held" || untrack(isOff) || !("touches" in event)) return;
      if (innermostArea.get(event) !== untrack(area)) return;
      const finger = event.touches[0] ?? event.changedTouches[0];
      if (finger === undefined) return;
      touch = "answered";
      popover.opensAt({ x: finger.clientX, y: finger.clientY });
    },
    {
      events: ["touch"],
      threshold: () => props.longPressDelay,
      cancelOnMove: true,
      onStart: (event) => {
        touch = "held";
        takesTheFirstPlace(event);
      },
      onCancel: letGo,
      onFinish: (event) => {
        letGo();
        if (!untrack(isOff)) event.preventDefault();
      },
    },
  );

  const contextPressed = (event: MouseEvent) => {
    takesTheFirstPlace(event);
    afterTheHandlersOfTheApp(event, () => {
      if (untrack(isOff) || innermostArea.get(event) !== untrack(area)) return;
      if (event.defaultPrevented) {
        if (touch === "held") touch = "answered";
        return;
      }
      event.preventDefault();
      if (touch === "answered") return;
      if (touch === "held") touch = "answered";
      popover.opensAt({ x: event.clientX, y: event.clientY });
    });
  };

  createEffect(
    () => (isOff() ? undefined : area()),
    (element) => {
      if (element === undefined) return;
      const takesNoMore = popover.takesContextPresses(element);
      const restoreStyles = writeStyles(element, notSelectedByAHold);
      element.addEventListener("contextmenu", contextPressed, { capture: true });
      return () => {
        element.removeEventListener("contextmenu", contextPressed, { capture: true });
        letGo();
        restoreStyles();
        takesNoMore();
      };
    },
  );

  createEffect(area, (element) => element && popover.floating.addArea(element));
  const namesTheDropdown = () => {
    const target = popover.floating.target();
    return target === undefined && popover.floating.area() === area();
  };
  const tellsItIsExpanded = () =>
    props.role === undefined
      ? area()?.matches(takesExpanded) === true
      : rolesThatExpand.some((role) => role === props.role);
  const roles = () =>
    popover.look.withRoles
      ? {
          ...(namesTheDropdown() && { id: popover.targetId() }),
          "aria-haspopup": "dialog",
          "aria-expanded": tellsItIsExpanded() ? String(popover.opened()) : undefined,
          "aria-controls": popover.opened() ? popover.dropdownId() : undefined,
        }
      : {};
  const bound = merge(
    omit(props, "children", "disabled", "longPressDelay"),
    {
      ref: [setArea, holds],
      get "data-expanded"() {
        return popover.opened() ? "true" : undefined;
      },
    },
    roles,
  ) as unknown as PopoverContextMenuChildProps;
  return (
    <SoleTarget given={bound} refusal={refusal}>
      {props.children}
    </SoleTarget>
  );
}

PopoverContextMenu.extend = extend<PopoverContextMenuProps>;
PopoverContextMenu.withProps = withProps(PopoverContextMenu);
