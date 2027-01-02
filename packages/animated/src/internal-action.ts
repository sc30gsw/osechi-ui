import { type Accessor, createEffect, createSignal, onCleanup, onFlush } from "solid-js";
import {
  type ActionEvent,
  actionAfter,
  type ActionState,
  type ActionStatus,
  takesAPress,
} from "#/src/internal-action-states.ts";

const leastPending = 300;

const restingAction = { run: 0, status: "idle" } as const satisfies ActionState;

type ActionGiven = {
  readonly run: () => unknown;
  readonly status: () => ActionStatus | undefined;
  readonly resetAfter: () => number;
  readonly onError: () => ((error: unknown) => void) | undefined;
};

export type Action = {
  readonly status: Accessor<ActionStatus>;
  readonly canStart: () => boolean;
  readonly start: () => void;
};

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
    onFlush(() => setOwn(held.state.status));
    if (status !== "done") return run;
    const resetAfter = given.resetAfter();
    if (resetAfter !== Infinity) {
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
      if (shownLongEnough) void shownLongEnough.then(() => take({ kind, run }));
    };
    const result = (async () => given.run())();
    const shownLongEnough =
      run !== undefined && new Promise((resolve) => setTimeout(resolve, leastPending));
    result.then(
      () => settle("landed"),
      (error) => {
        settle("refused");
        report(error);
      },
    );
  };

  return { status: () => given.status() ?? own(), canStart, start };
}
