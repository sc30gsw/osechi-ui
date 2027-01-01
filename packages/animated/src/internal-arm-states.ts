export type Arm = "off" | "fresh" | "ready";

export type ShortPress = "arms" | "confirms" | "nothing";

export function shortPressOn(arm: Arm, takesAPress: boolean): ShortPress {
  if (!takesAPress || arm === "fresh") return "nothing";
  return arm === "ready" ? "confirms" : "arms";
}
