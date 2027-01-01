import { createEffect } from "solid-js";
import type { Floating } from "#/src/create-floating.ts";

const signsOfUse = ["keydown", "keyup", "mouseup"] as const;

export function createHoverCardFocus(floating: Floating): { readonly isTheUsers: () => boolean } {
  let isTheUsers = false;
  let pageLostFocus = false;

  const isOurs = (node: EventTarget | null) =>
    node instanceof Node &&
    [floating.target(), floating.dropdown()].some((part) => part?.contains(node));

  const uses = () => {
    isTheUsers = true;
  };
  const focusOut = ({ target }: FocusEvent) => {
    pageLostFocus = target === document.activeElement;
  };

  createEffect(floating.target, (target) => {
    if (target === undefined) return;
    const heard = new AbortController();
    target.addEventListener(
      "focusin",
      ({ target: focused }) => {
        pageLostFocus = false;
        isTheUsers = focused instanceof Element && focused.matches(":focus-visible");
      },
      heard,
    );
    target.addEventListener("focusout", focusOut, heard);
    target.addEventListener("keydown", uses, heard);
    return () => heard.abort();
  });
  createEffect(floating.dropdown, (card) => {
    if (card === undefined) return;
    const heard = new AbortController();
    card.addEventListener(
      "focusin",
      ({ relatedTarget }) => {
        if (!pageLostFocus && !isOurs(relatedTarget)) isTheUsers = false;
        pageLostFocus = false;
      },
      heard,
    );
    card.addEventListener("focusout", focusOut, heard);
    for (const sign of signsOfUse) card.addEventListener(sign, uses, heard);
    return () => heard.abort();
  });

  return {
    isTheUsers: () => {
      const focused = document.activeElement;
      return isTheUsers && isOurs(focused) && focused?.matches(":focus-visible") === true;
    },
  };
}
