import { createEffect, untrack } from "solid-js";
import { hearEscape } from "#/src/hear-escape.ts";
import { answerEscape, isEscapeAnswered } from "#/src/modal-escape.ts";

type HoverCardEscapeInput = {
  readonly listens: () => boolean;
  readonly card: () => HTMLElement | undefined;
  readonly escaped: () => void;
};

const openCards = new Set<object>();

export function createHoverCardEscape({ listens, card, escaped }: HoverCardEscapeInput): void {
  createEffect(listens, (isListening) => {
    if (!isListening) return;
    const own = {};
    openCards.add(own);
    const stopHearing = hearEscape(
      (event) => {
        const openedLast = [...openCards].at(-1);
        const isInside = untrack(card)?.contains(document.activeElement) === true;
        if (openedLast !== own || isInside || isEscapeAnswered(event)) return;
        answerEscape(event);
        escaped();
      },
      { beforeThePage: true },
    );
    return () => {
      openCards.delete(own);
      stopHearing();
    };
  });
}
