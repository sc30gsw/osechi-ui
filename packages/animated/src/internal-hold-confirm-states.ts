export type Arm = "off" | "tooSoon" | "ready";

export type ShortPress = "arms" | "confirms" | "nothing";

export function shortPressOn(arm: Arm, takesAPress: boolean): ShortPress {
  if (!takesAPress || arm === "tooSoon") return "nothing";
  return arm === "ready" ? "confirms" : "arms";
}
