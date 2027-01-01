/** Whether a short press has asked for a second one: not at all, a moment ago, or long enough ago for the next press to be meant. */
export type Arm = "off" | "fresh" | "ready";

/** How long after a short press the next one still counts as part of a double press, in milliseconds. */
export const doublePressTime = 500;

/** How long a short press waits for the second one, in milliseconds. */
export const armedTime = 3000;

export function armAt(armed: number | undefined, now: number): Arm {
  if (armed === undefined) return "off";
  return now - armed < doublePressTime ? "fresh" : "ready";
}

export type ShortPress = "arms" | "confirms" | "nothing";

export function shortPressOn(arm: Arm, takesAPress: boolean): ShortPress {
  if (!takesAPress || arm === "fresh") return "nothing";
  return arm === "ready" ? "confirms" : "arms";
}
