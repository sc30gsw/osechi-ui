import { createCountdown, createTimeout, createWindowEvent } from "@osechi/primitives";
import {
  type Accessor,
  createEffect,
  createSignal,
  flush,
  onFlush,
  onSettled,
  untrack,
} from "solid-js";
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
  readonly duration: Accessor<number>;
  readonly once: Accessor<boolean>;
  readonly disabled: Accessor<boolean>;
  readonly call: (call: UndoCall) => void;
};

export type Undo = {
  readonly phase: Accessor<UndoPhase>;
  readonly isSpent: Accessor<boolean>;
  readonly isRunning: Accessor<boolean>;
  readonly secondsLeft: Accessor<number>;
  readonly duration: Accessor<number>;
  readonly timeGone: Accessor<number>;
  readonly hasAnEnd: Accessor<boolean>;
  readonly press: () => UndoCall | undefined;
  readonly hold: (hold: UndoHold, isOn: boolean) => void;
};

export function createUndo(options: UndoOptions): Undo {
  const [state, setState] = createSignal<UndoState>(startOfUndo);
  const [given, setGiven] = createSignal<number | undefined>(undefined);
  const held: { state: UndoState; changedAt: number } = {
    state: startOfUndo,
    changedAt: -Infinity,
  };
  const asked = () => {
    const time = options.duration();
    return time > 0 ? time : 0;
  };
  const duration = () => given() ?? asked();
  const hasAnEnd = () => duration() !== Infinity;
  const hasTime = () => duration() > 0;
  const countdown = createCountdown({
    countStart: duration,
    onComplete: () => take(settled(held.state)),
  });
  const label = createTimeout(() => show(rested(held.state, untrack(options.once))), settledFor);

  const show = (next: UndoState) => {
    held.state = next;
    setState(next);
  };
  const keepTime = () => {
    if (!untrack(hasAnEnd)) return;
    if (untrack(hasTime) && timeRuns(held.state)) {
      countdown.start();
      return;
    }
    countdown.stop();
    onFlush(() => {
      if (held.state.phase === "undoable" && countdown.count() === 0) take(settled(held.state));
    });
  };
  const take = ({ state: next, call }: UndoStep) => {
    if (call === undefined) return;
    held.changedAt = performance.now();
    label.clear();
    if (call === "onAct") {
      setGiven(untrack(asked));
      flush();
      countdown.reset();
    }
    show(next);
    if (call === "onSettle") label.start();
    keepTime();
    if (call !== "onAct") setGiven(undefined);
    flush();
    options.call(call);
  };
  const hold = (name: UndoHold, isOn: boolean) => {
    const next = holding(held.state, name, isOn);
    if (next === held.state) return;
    held.state = next;
    onFlush(() => {
      show(held.state);
      keepTime();
    });
  };

  createWindowEvent("visibilitychange", () =>
    hold("hiddenPage", document.visibilityState === "hidden"),
  );
  createEffect(options.disabled, (disabled) => {
    if (!disabled) return;
    show(letGo(held.state));
    keepTime();
  });
  onSettled(() => () => {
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
    timeGone: () => untrack(() => duration() - countdown.count()),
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
