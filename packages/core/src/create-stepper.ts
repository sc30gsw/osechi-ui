import { type Accessor, createSignal, getObserver, latest, untrack } from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { indexAskedBy, type StepperMove, type StepperSteps } from "#/src/stepper-states.ts";

/** @public */
export type StepperControllerOptions = {
  /** While it reads anything but `undefined`, the app holds the active step and this is its index. */
  active?: Accessor<number | undefined>;
  /** The first active step while the app does not hold it, `0` unless given. */
  defaultActive?: number | Accessor<number | undefined>;
  /** Called with the index of the step that is asked for. */
  onActiveChange?: (active: number) => void;
};

/** @public */
export type StepperController = {
  /** The index of the active step. The index after the last step is `Stepper.Completed`. */
  readonly active: Accessor<number>;
  /** The index that the requests of this tick lead to, read without tracking. */
  readonly getActive: () => number;
  /** Asks for a step. The index may lie outside the steps. */
  readonly setActive: (active: number) => void;
  /** Asks for the next step, up to the last one, or up to `Stepper.Completed` when there is one. */
  readonly next: () => void;
  /** Asks for the previous step, down to the first one. */
  readonly previous: () => void;
  readonly first: () => void;
  readonly last: () => void;
  /** Asks for the index after the last step, which shows `Stepper.Completed`. */
  readonly complete: () => void;
  /** Whether the active step lies after this one. */
  readonly isCompleted: (step: number) => boolean;
  readonly isFirst: () => boolean;
  /** Whether the last step is active; `false` while no `Stepper` shows its steps, on the server and until the page is hydrated. */
  readonly isLast: () => boolean;
  /** How many steps the `Stepper` of this controller shows, `0` while there is none, on the server and until the page is hydrated. */
  readonly getStepCount: () => number;
  /** `Stepper` calls it with its steps, and calls what it returns when it lets go of them. */
  readonly registerSteps: (count: number, withCompleted: boolean) => () => void;
};

const noSteps: StepperSteps = { count: 0, withCompleted: false };

/**
 * The state of a `Stepper`, for controls outside it. Give what it returns to `controller`.
 *
 * `active`, `isCompleted`, `isFirst`, `isLast` and `getStepCount` track in JSX. In an event handler,
 * all but `active` answer for the requests made before them, so `next()` twice moves two steps while
 * the app does not hold the step.
 *
 * @public
 */
export function createStepper(options: StepperControllerOptions = {}): StepperController {
  const [active, setActive, controlled] = createShownValue<number>({
    value: () => options.active?.(),
    defaultValue: () =>
      typeof options.defaultActive === "function" ? options.defaultActive() : options.defaultActive,
    finalValue: 0,
    onChange: (next) => options.onActiveChange?.(next),
  });
  const [steps, setSteps] = createSignal(noSteps);
  const asked = createAskedValue(active, setActive);
  const getActive = () => untrack(() => (controlled() ? latest(active) : asked.now()));
  const read = () => {
    const reader = getObserver();
    return reader === null ? getActive() : active();
  };
  const move = (to: StepperMove) => () => {
    const next = indexAskedBy(to, getActive(), untrack(steps));
    if (next !== undefined) asked.ask(next);
  };
  return {
    active,
    getActive,
    setActive: asked.ask,
    next: move("next"),
    previous: move("previous"),
    first: move("first"),
    last: move("last"),
    complete: move("complete"),
    isCompleted: (step) => read() > step,
    isFirst: () => read() === 0,
    isLast: () => {
      const { count } = steps();
      return count > 0 && read() === count - 1;
    },
    getStepCount: () => steps().count,
    registerSteps: (count, withCompleted) => {
      const registered = { count, withCompleted };
      setSteps(registered);
      return () => {
        setSteps((held) => (held === registered ? noSteps : held));
      };
    },
  };
}
