import { type Accessor, createSignal, onCleanup } from "solid-js";
import type { Action } from "#/src/internal-action.ts";
import { type Arm, shortPressOn } from "#/src/internal-arm-states.ts";

const doublePressTime = 500;

const armedTime = 3000;

function armAt(armed: number | undefined, now: number): Arm {
  if (armed === undefined) return "off";
  return now - armed < doublePressTime ? "fresh" : "ready";
}

export function isDisabled(button: Element): boolean {
  return button.matches(":disabled, [data-disabled]");
}

/** Keeps a held Enter from clicking again and again, which would be a second press. */
export function ignoreHeldEnter(event: KeyboardEvent): void {
  if (event.repeat && event.key === "Enter") event.preventDefault();
}

type ArmedPress = {
  /** Whether a short press waits for the second one. */
  readonly isArmed: Accessor<boolean>;
  /** Takes a short press of that button: the first one arms, and a second one confirms. */
  readonly press: (button: Element) => void;
  readonly confirm: () => void;
};

/** The way to confirm without a gesture: press, then press again within 3 seconds. */
export function createArm(action: Pick<Action, "canStart" | "start">): ArmedPress {
  const [armed, setArmed] = createSignal<number | undefined>(undefined);
  let disarming: ReturnType<typeof setTimeout> | undefined;
  const arm = (at: number | undefined) => {
    clearTimeout(disarming);
    setArmed(at);
    if (at !== undefined) disarming = setTimeout(() => setArmed(undefined), armedTime);
  };
  onCleanup(() => clearTimeout(disarming));
  const confirm = () => {
    arm(undefined);
    action.start();
  };
  return {
    isArmed: () => {
      const at = armed();
      return at !== undefined;
    },
    press: (button) => {
      if (isDisabled(button)) return;
      const now = performance.now();
      const press = shortPressOn(armAt(armed(), now), action.canStart());
      if (press === "confirms") confirm();
      else if (press === "arms") arm(now);
    },
    confirm,
  };
}
