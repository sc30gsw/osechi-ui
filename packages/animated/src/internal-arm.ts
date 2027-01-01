import { type Accessor, createSignal, onCleanup } from "solid-js";
import { type Arm, shortPressOn } from "#/src/internal-arm-states.ts";

const doublePressTime = 500;

const armedTime = 3000;

function armAt(armed: number | undefined, now: number): Arm {
  if (armed === undefined) return "off";
  return now - armed < doublePressTime ? "fresh" : "ready";
}

type ArmedPress = {
  /** Whether a short press waits for the second one. */
  readonly isArmed: Accessor<boolean>;
  /** Takes a short press: the first one arms, and a second one confirms. */
  readonly press: () => void;
  readonly confirm: () => void;
};

/** The way to confirm without a gesture: press, then press again within 3 seconds. */
export function createArm(given: {
  readonly takesAPress: () => boolean;
  readonly confirm: () => void;
}): ArmedPress {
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
    given.confirm();
  };
  return {
    isArmed: () => {
      const at = armed();
      return at !== undefined;
    },
    press: () => {
      const now = performance.now();
      const press = shortPressOn(armAt(armed(), now), given.takesAPress());
      if (press === "confirms") confirm();
      else if (press === "arms") arm(now);
    },
    confirm,
  };
}
