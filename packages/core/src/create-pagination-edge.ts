import { createEffect } from "solid-js";
import type { StylesApiInput } from "#/src/carried-styling.ts";
import { giveRef } from "#/src/give-ref.ts";
import { usePagination } from "#/src/pagination-context.ts";
import { enabledControls, focusedNear, focusFrom } from "#/src/pagination-focus.ts";
import {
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
    }),
    (now, before) => {
      const pressed = context.pressed.is(edge);
      if (pressed) context.pressed.forget();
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
    ref: (element: HTMLElement, given: unknown) => {
      control = element;
      giveRef(given, element);
    },
    press: () => {
      if (control !== undefined && focusFrom(control) === "control") {
        context.pressed.remember(edge, control);
      } else context.pressed.forget();
      context.goToEdge[edge]();
    },
  };
}
