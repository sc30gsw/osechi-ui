import { createEffect, untrack } from "solid-js";
import type { Floating } from "#/src/create-floating.ts";
import { isInEither } from "#/src/tooltip-focus.ts";

export function createHoverCardFocus(
  floating: Floating,
  shown: () => boolean,
): { readonly isTheUsers: () => boolean } {
  let focus: "elsewhere" | "moved-here" | "the-users" = "elsewhere";

  const uses = () => {
    focus = "the-users";
  };
  const focusOut = ({ relatedTarget }: FocusEvent) => {
    if (relatedTarget !== null && !isInEither(floating, relatedTarget)) focus = "elsewhere";
  };

  createEffect(shown, (isShown) => {
    const isHere = untrack(() => isInEither(floating, document.activeElement));
    if (isShown && !isHere) focus = "elsewhere";
  });
  createEffect(floating.target, (target) => {
    if (target === undefined) return;
    const heard = new AbortController();
    target.addEventListener(
      "focusin",
      ({ target: focused }) => {
        const isSeen = focused instanceof Element && focused.matches(":focus-visible");
        focus = isSeen ? "the-users" : "moved-here";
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
      ({ target, relatedTarget }) => {
        const fellBackToTheCard = target === card && relatedTarget === null;
        if (focus === "elsewhere" || fellBackToTheCard) focus = "moved-here";
      },
      heard,
    );
    card.addEventListener("focusout", focusOut, heard);
    card.addEventListener("keydown", uses, heard);
    card.addEventListener("mouseup", uses, heard);
    return () => heard.abort();
  });

  return {
    isTheUsers: () => {
      const focused = document.activeElement;
      return (
        focus === "the-users" &&
        isInEither(floating, focused) &&
        focused?.matches(":focus-visible") === true
      );
    },
  };
}
