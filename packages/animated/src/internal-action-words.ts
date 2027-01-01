import type { JSX } from "@solidjs/web";
import { announce, rendersSomething } from "@osechi/core/authoring";
import { type Accessor, children, createEffect } from "solid-js";
import { type ActionStatus, takesAPress } from "#/src/internal-action-states.ts";

type Outcome = Exclude<ActionStatus, "idle">;

export type Message = "label" | "hint" | Outcome;

export type ActionWords = {
  readonly shown: Accessor<Message>;
  readonly given: Readonly<Record<Outcome, () => JSX.Element>>;
  readonly hasWords: (message: Message) => boolean;
  readonly keep: (message: Message, element: HTMLElement) => void;
};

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
      if (!isSaid || element === undefined) return;
      announce(element.textContent ?? "", { doc: element.ownerDocument });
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
