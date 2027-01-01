import { createEffect } from "solid-js";
import type { Floating } from "#/src/create-floating.ts";

type FocusInput = {
  readonly floating: Floating;
  readonly arrived: () => void;
  readonly left: (goesTo: EventTarget | null) => void;
};

export const isInEither = ({ target, dropdown }: Floating, node: EventTarget | null): boolean =>
  node instanceof Node && [target(), dropdown()].some((part) => part?.contains(node));

export function createTooltipFocus({ floating, arrived, left }: FocusInput): void {
  let pageLostFocus = false;
  let pressMovesFocus = false;

  const pressBegins = () => {
    pressMovesFocus = true;
    setTimeout(() => {
      pressMovesFocus = false;
    });
  };

  const focusIn = ({ target }: FocusEvent) => {
    const comesBack = pageLostFocus;
    pageLostFocus = false;
    if (comesBack || !(target instanceof Element) || !target.matches(":focus-visible")) return;
    arrived();
  };

  const focusOut = ({ target, relatedTarget }: FocusEvent) => {
    if (target === document.activeElement) {
      pageLostFocus = true;
      return;
    }
    if (!pressMovesFocus && !isInEither(floating, relatedTarget)) left(relatedTarget);
  };

  createEffect(floating.target, (target) => {
    if (target === undefined) return;
    const heard = new AbortController();
    target.addEventListener("focusin", focusIn, heard);
    target.addEventListener("focusout", focusOut, heard);
    return () => heard.abort();
  });

  createEffect(floating.dropdown, (panel) => {
    if (panel === undefined) return;
    const heard = new AbortController();
    panel.addEventListener("focusout", focusOut, heard);
    panel.addEventListener("mousedown", pressBegins, heard);
    return () => heard.abort();
  });
}
