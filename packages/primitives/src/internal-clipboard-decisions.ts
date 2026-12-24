export type CopyOutcome = { kind: "none" } | { kind: "copied" } | { kind: "failed"; error: Error };

export type CopyState = { latest: number; outcome: CopyOutcome };

export type CopyEvent =
  | { kind: "ask" }
  | { kind: "written"; copy: number }
  | { kind: "refused"; copy: number; error: Error }
  | { kind: "expire" }
  | { kind: "reset" };

export function copyAfter(state: CopyState, event: CopyEvent): CopyState {
  if (event.kind === "ask") return { latest: state.latest + 1, outcome: state.outcome };
  if (event.kind === "reset") return { latest: state.latest + 1, outcome: { kind: "none" } };
  if (event.kind === "expire") return { latest: state.latest, outcome: { kind: "none" } };
  if (event.copy !== state.latest) return state;
  return {
    latest: state.latest,
    outcome: event.kind === "written" ? { kind: "copied" } : { kind: "failed", error: event.error },
  };
}
