import { createEffect } from "solid-js";
import type { StylesApiInput } from "#/src/carried-styling.ts";
import { usePagination } from "#/src/pagination-context.ts";
import {
  type FocusPlace,
  givesFocusAway,
  isAtEnd,
  landingOrder,
  type PaginationEdge,
} from "#/src/pagination-states.ts";
import { unlessGivenOnRoot } from "#/src/part-attributes.ts";

const edges = {
  first: { part: "Pagination.First", name: "First page" },
  previous: { part: "Pagination.Previous", name: "Previous page" },
  next: { part: "Pagination.Next", name: "Next page" },
  last: { part: "Pagination.Last", name: "Last page" },
} as const satisfies Record<PaginationEdge, { readonly part: string; readonly name: string }>;

const enabledControls = ":is(button, a[href]):not(:disabled, [data-disabled])";

function focusedNear(element: Element): Element | null {
  const root = element.getRootNode();
  return root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
}

function focusFrom(control: Element): FocusPlace {
  const focused = focusedNear(control);
  if (focused === control) return "control";
  return focused === null || focused === control.ownerDocument.body ? "nowhere" : "elsewhere";
}

function focusActivePage(edge: PaginationEdge, root: HTMLElement): void {
  const controls = [...root.querySelectorAll<HTMLElement>(enabledControls)];
  const activePage = controls.find((control) => control.hasAttribute("data-active"));
  for (const control of landingOrder(edge, activePage, controls)) {
    control.focus();
    if (focusedNear(control) === control) return;
  }
}

export function createPaginationEdge(
  edge: PaginationEdge,
  props: StylesApiInput & { readonly disabled?: boolean },
) {
  const { part, name } = edges[edge];
  const context = usePagination(part);
  let control: HTMLElement | undefined;
  const disabled = () => props.disabled ?? isAtEnd(edge, context.position());
  createEffect(
    () => ({
      position: context.position(),
      disabled: disabled(),
      allDisabled: context.disabled(),
      focusBefore: control === undefined ? "nowhere" : focusFrom(control),
    }),
    (now, before) => {
      const wasPressed = context.pressed.edge === edge;
      if (wasPressed) context.pressed.edge = undefined;
      const pressed = wasPressed && now.focusBefore !== "elsewhere";
      const root = context.element();
      if (control === undefined || root === undefined || before === undefined) return;
      const ended = now.disabled && !before.disabled && !now.allDisabled;
      if (givesFocusAway({ ended, pressed, focus: focusFrom(control) })) {
        focusActivePage(edge, root);
      }
    },
  );
  return {
    disabled,
    carried: context.carried({ root: "control" }),
    own: {
      get "aria-label"() {
        return unlessGivenOnRoot(props, "aria-label", name);
      },
    },
    ref: (element: HTMLElement) => {
      control = element;
    },
    press: () => {
      const hasFocus = control !== undefined && focusFrom(control) === "control";
      context.pressed.edge = hasFocus ? edge : undefined;
      context.goToEdge[edge]();
    },
  };
}
