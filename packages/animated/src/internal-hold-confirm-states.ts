/** Whether a short press has asked for a second one: not at all, a moment ago, or long enough ago for the next press to be meant. */
export type Arm = "off" | "fresh" | "ready";

export type ShortPress = "arms" | "confirms" | "nothing";

export function shortPressOn(arm: Arm, takesAPress: boolean): ShortPress {
  if (!takesAPress || arm === "fresh") return "nothing";
  return arm === "ready" ? "confirms" : "arms";
}
