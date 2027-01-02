import { createEffect, untrack } from "solid-js";
import { hearEscape } from "#/src/hear-escape.ts";
import { answerEscape, isEscapeAnswered } from "#/src/modal-escape.ts";

type HoverCardEscapeInput = {
  readonly shown: () => boolean;
  readonly closesOnEscape: () => boolean;
  readonly card: () => HTMLElement | undefined;
  readonly escaped: () => void;
};

const openCards = new Set<HoverCardEscapeInput>();

export function createHoverCardEscape(own: HoverCardEscapeInput): void {
  createEffect(own.shown, (isShown) => {
    if (!isShown) return;
    openCards.add(own);
    const stopHearing = hearEscape(
      (event) => {
        const openedLast = untrack(() =>
          [...openCards].findLast(({ closesOnEscape }) => closesOnEscape()),
        );
        const isInside = untrack(own.card)?.contains(document.activeElement) === true;
        if (openedLast !== own || isInside || isEscapeAnswered(event)) return;
        answerEscape(event);
        own.escaped();
      },
      { beforeThePage: true },
    );
    return () => {
      openCards.delete(own);
      stopHearing();
    };
  });
}
