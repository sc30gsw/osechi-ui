import { type Accessor, createEffect, createSignal, onCleanup } from "solid-js";
import {
  type ActionEvent,
  actionAfter,
  type ActionState,
  type ActionStatus,
  takesAPress,
} from "#/src/internal-action-states.ts";

const restingAction = { run: 0, status: "idle" } as const satisfies ActionState;

type ActionGiven = {
  /** Runs the action. When it returns a promise, the action is pending until that settles. */
  readonly run: () => unknown;
  /** The status the app holds, or `undefined` to leave it to the action. */
  readonly status: () => ActionStatus | undefined;
  /** How long `done` stays, in milliseconds, or `false` for ever. */
  readonly resetAfter: () => number | false;
  /** Takes what the action threw or its promise was refused with. Without it the page reports the error. */
  readonly onError: () => ((error: unknown) => void) | undefined;
};

export type Action = {
  readonly status: Accessor<ActionStatus>;
  /** Whether a press would start the action now. */
  readonly takesAPress: () => boolean;
  readonly start: () => void;
};

/** An action that runs once per press, and shows that it runs, that it is done or that it failed. */
export function createAction(given: ActionGiven): Action {
  const [own, setOwn] = createSignal<ActionStatus>(restingAction.status);
  const held: { state: ActionState; expiry: ReturnType<typeof setTimeout> | undefined } = {
    state: restingAction,
    expiry: undefined,
  };

  const take = (event: ActionEvent): number => {
    const before = held.state.status;
    held.state = actionAfter(held.state, event);
    const { run, status } = held.state;
    if (status === before) return run;
    clearTimeout(held.expiry);
    setOwn(status);
    const resetAfter = given.resetAfter();
    if (status === "done" && resetAfter !== false) {
      held.expiry = setTimeout(() => take({ kind: "expire" }), resetAfter);
    }
    return run;
  };

  createEffect(
    () => {
      const status = given.status();
      return status !== undefined;
    },
    (isHeld) => {
      if (isHeld) take({ kind: "drop" });
    },
  );
  onCleanup(() => {
    clearTimeout(held.expiry);
    held.state = actionAfter(held.state, { kind: "drop" });
  });

  const report = (error: unknown) => {
    const hear = given.onError() ?? reportError;
    hear(error);
  };
  const canStart = () => takesAPress(given.status() ?? held.state.status);

  const start = () => {
    if (!canStart()) return;
    const ofTheApp = given.status();
    const run = ofTheApp === undefined ? take({ kind: "start" }) : undefined;
    const settle = (kind: "landed" | "refused") => {
      if (run !== undefined) take({ kind, run });
    };
    const result = (async () => given.run())();
    result.then(
      () => settle("landed"),
      (error) => {
        settle("refused");
        report(error);
      },
    );
  };

  return { status: () => given.status() ?? own(), takesAPress: canStart, start };
}
