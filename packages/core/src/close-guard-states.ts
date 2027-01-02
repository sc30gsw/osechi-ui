export type AfterAnswer = "nothing" | "stays-open" | "asks-the-next" | "closes";

export function afterAnswer(isForTheRequest: boolean, allows: boolean, left: number): AfterAnswer {
  if (!isForTheRequest) return "nothing";
  if (!allows) return "stays-open";
  return left > 0 ? "asks-the-next" : "closes";
}
