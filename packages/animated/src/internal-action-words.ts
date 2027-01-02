import type { JSX } from "@solidjs/web";
import { announce, rendersSomething } from "@osechi/core/authoring";
import { type Accessor, children, createEffect, createMemo, isPending } from "solid-js";
import { type ActionStatus, takesAPress } from "#/src/internal-action-states.ts";

type Outcome = Exclude<ActionStatus, "idle">;

type Given = "hint" | Outcome;

export type Message = "label" | Given;

export type ActionWords = {
  readonly shown: Accessor<Message>;
  readonly given: Readonly<Record<Given, () => JSX.Element>>;
  readonly hasWords: (message: Message) => boolean;
  readonly keep: (message: Message, element: HTMLElement) => void;
};

function drawnWords(content: Accessor<JSX.Element>): Accessor<boolean> {
  const hasWords = () => rendersSomething(content());
  return createMemo<boolean>((before = false) => (isPending(hasWords) ? before : hasWords()));
}

export function createActionWords(of: {
  readonly status: Accessor<ActionStatus>;
  readonly isArmed: Accessor<boolean>;
  readonly hint: () => JSX.Element;
  readonly pendingLabel: () => JSX.Element;
  readonly doneLabel: () => JSX.Element;
  readonly failedLabel: () => JSX.Element;
}): ActionWords {
  const given = {
    hint: children(of.hint),
    pending: children(of.pendingLabel),
    done: children(of.doneLabel),
    failed: children(of.failedLabel),
  };
  const hasDrawnWords = {
    hint: drawnWords(given.hint),
    pending: drawnWords(given.pending),
    done: drawnWords(given.done),
    failed: drawnWords(given.failed),
  };
  const hasWords = (message: Message) => message === "label" || hasDrawnWords[message]();
  const shown = (): Message => {
    const status = of.status();
    if (of.isArmed() && hasWords("hint") && takesAPress(status)) return "hint";
    return status === "idle" ? "label" : status;
  };

  let beforeTheHint: Message | undefined;
  const elements: Partial<Record<Message, HTMLElement>> = {};
  createEffect(
    () => ({ message: shown(), isSaid: hasWords(shown()) }),
    ({ message, isSaid }, before) => {
      const element = elements[message];
      const isAnOldFailure = message === "failed" && message === beforeTheHint;
      if (message !== "hint") beforeTheHint = message;
      if (before === undefined || message === "label") return;
      const isNew = before.message !== message;
      if (isNew ? isAnOldFailure : before.isSaid) return;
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
