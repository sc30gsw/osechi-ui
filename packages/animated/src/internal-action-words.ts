import type { JSX } from "@solidjs/web";
import { announce, rendersSomething } from "@osechi/core/authoring";
import { type Accessor, children, createEffect } from "solid-js";
import { type ActionStatus, takesAPress } from "#/src/internal-action-states.ts";

type Outcome = Exclude<ActionStatus, "idle">;

/** Which text a part that confirms an action shows. */
export type Message = "label" | "hint" | Outcome;

export type ActionWords = {
  readonly shown: Accessor<Message>;
  readonly given: Readonly<Record<Outcome, () => JSX.Element>>;
  /** Whether the app gave words for that text. */
  readonly hasWords: (message: Message) => boolean;
  readonly keep: (message: Message, element: HTMLElement) => void;
};

/** Picks the text to show, and reads out each one that takes the place of another, once. */
export function createActionWords(of: {
  readonly status: Accessor<ActionStatus>;
  readonly isArmed: Accessor<boolean>;
  readonly pendingLabel: () => JSX.Element;
  readonly doneLabel: () => JSX.Element;
  readonly failedLabel: () => JSX.Element;
}): ActionWords {
  const given = {
    pending: children(of.pendingLabel),
    done: children(of.doneLabel),
    failed: children(of.failedLabel),
  };
  const shown = (): Message => {
    const status = of.status();
    if (of.isArmed() && takesAPress(status)) return "hint";
    return status === "idle" ? "label" : status;
  };
  const hasWords = (message: Message) =>
    message === "label" || message === "hint" || rendersSomething(given[message]());

  let beforeTheHint: Message | undefined;
  const elements: Partial<Record<Message, HTMLElement>> = {};
  createEffect(
    () => ({ message: shown(), isSaid: hasWords(shown()) }),
    ({ message, isSaid }, before) => {
      const element = elements[message];
      const isAnOldFailure = message === "failed" && message === beforeTheHint;
      if (message !== "hint") beforeTheHint = message;
      if (before === undefined || before.message === message) return;
      if (message === "label" || isAnOldFailure) return;
      if (element === undefined) return;
      announce(isSaid ? (element.textContent ?? "") : "", { doc: element.ownerDocument });
    },
  );
  return {
    shown,
    given,
    hasWords,
    keep: (message, element) => {
      elements[message] = element;
    },
  };
}
