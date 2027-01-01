import { createCountdown, createTimeout, createWindowEvent } from "@osechi/primitives";
import { type Accessor, createEffect, createSignal, flush, onCleanup, untrack } from "solid-js";
import {
  holding,
  isSpent,
  letGo,
  pressed,
  rested,
  settled,
  startOfUndo,
  timeRuns,
  type UndoCall,
  type UndoHold,
  type UndoPhase,
  type UndoState,
  type UndoStep,
} from "#/src/internal-undo-decisions.ts";

const settledFor = 2000;
const pressesApart = 300;

type UndoOptions = {
  readonly duration: Accessor<number | null>;
  readonly once: Accessor<boolean>;
  readonly disabled: Accessor<boolean>;
  readonly call: (call: UndoCall) => void;
};

export type Undo = {
  readonly phase: Accessor<UndoPhase>;
  readonly isSpent: Accessor<boolean>;
  readonly isRunning: Accessor<boolean>;
  readonly secondsLeft: Accessor<number>;
  /** The time of the run that shows, or of the next one. `null` has no end. */
  readonly duration: Accessor<number | null>;
  readonly hasAnEnd: Accessor<boolean>;
  /** Returns what it called, if it did anything. */
  readonly press: () => UndoCall | undefined;
  readonly hold: (hold: UndoHold, isOn: boolean) => void;
};

export function createUndo(options: UndoOptions): Undo {
  const [state, setState] = createSignal<UndoState>(startOfUndo);
  const [given, setGiven] = createSignal<{ readonly duration: number | null } | undefined>(
    undefined,
  );
  const held: { state: UndoState; changedAt: number } = {
    state: startOfUndo,
    changedAt: -Infinity,
  };
  const duration = () => {
    const run = given();
    return run === undefined ? options.duration() : run.duration;
  };
  const countdown = createCountdown({
    countStart: () => duration() ?? 0,
    onComplete: () => take(settled(held.state)),
  });
  const label = createTimeout(() => show(rested(held.state, untrack(options.once))), settledFor);

  const show = (next: UndoState) => {
    held.state = next;
    setState(next);
  };
  const hasAnEnd = () => {
    const time = duration();
    return time !== null;
  };
  const keepTime = () => {
    if (!untrack(hasAnEnd)) return;
    if (timeRuns(held.state)) {
      countdown.start();
      return;
    }
    countdown.stop();
    flush();
    if (held.state.phase === "undoable" && countdown.count() === 0) take(settled(held.state));
  };
  const take = ({ state: next, call }: UndoStep) => {
    if (call === undefined) return;
    show(next);
    held.changedAt = performance.now();
    label.clear();
    if (call === "onAct") {
      setGiven({ duration: untrack(options.duration) });
      flush();
      countdown.reset();
    }
    if (call === "onSettle") label.start();
    try {
      options.call(call);
    } finally {
      keepTime();
    }
  };
  const hold = (name: UndoHold, isOn: boolean) => {
    if (held.state.holds[name] === isOn) return;
    show(holding(held.state, name, isOn));
    keepTime();
  };

  createWindowEvent("visibilitychange", () =>
    hold("hiddenPage", document.visibilityState === "hidden"),
  );
  createEffect(options.disabled, (disabled) => {
    if (!disabled) return;
    show(letGo(held.state));
    if (untrack(hasAnEnd) && timeRuns(held.state)) countdown.start();
  });
  onCleanup(() => {
    const { state: last, call } = settled(held.state);
    held.state = last;
    if (call !== undefined) options.call(call);
  });

  return {
    phase: () => state().phase,
    isSpent: () => isSpent(state(), options.once()),
    isRunning: () => timeRuns(state()),
    secondsLeft: () => Math.ceil(countdown.count() / 1000),
    duration,
    hasAnEnd,
    press: () => {
      const hidden = document.visibilityState === "hidden";
      const step = pressed(holding(held.state, "hiddenPage", hidden), {
        isTooSoon: performance.now() - held.changedAt < pressesApart,
        once: untrack(options.once),
      });
      take(step);
      return step.call;
    },
    hold,
  };
}
