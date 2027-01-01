import { prepareAnnouncements } from "@osechi/core/authoring";
import { type Accessor, createSignal, onCleanup, onFlush } from "solid-js";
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
  readonly isArmed: Accessor<boolean>;
  readonly pressShortly: (button: Element) => void;
  readonly confirm: () => void;
};

export function createArm(action: Pick<Action, "canStart" | "start">): ArmedPress {
  const [isArmed, setIsArmed] = createSignal(false);
  const held: { armed: number | undefined; expiry: ReturnType<typeof setTimeout> | undefined } = {
    armed: undefined,
    expiry: undefined,
  };
  const arm = (at: number | undefined) => {
    clearTimeout(held.expiry);
    held.armed = at;
    onFlush(() => setIsArmed(held.armed !== undefined));
    if (at !== undefined) held.expiry = setTimeout(() => arm(undefined), armedTime);
  };
  onCleanup(() => clearTimeout(held.expiry));
  const confirm = () => {
    arm(undefined);
    action.start();
  };
  return {
    isArmed,
    pressShortly: (button) => {
      if (isDisabled(button)) return;
      prepareAnnouncements(button.ownerDocument);
      const now = performance.now();
      const press = shortPressOn(armAt(held.armed, now), action.canStart());
      if (press === "confirms") confirm();
      else if (press === "arms") arm(now);
    },
    confirm,
  };
}
