/** Where an action is: it waits for a press, it runs, or the last run ended. */
export type ActionStatus = "idle" | "pending" | "done" | "failed";

export type ActionState = { readonly run: number; readonly status: ActionStatus };

export type ActionEvent =
  | { readonly kind: "start" }
  | { readonly kind: "landed"; readonly run: number }
  | { readonly kind: "refused"; readonly run: number }
  | { readonly kind: "expire" }
  | { readonly kind: "drop" };

export const restingAction = { run: 0, status: "idle" } as const satisfies ActionState;

export function takesAPress(status: ActionStatus): boolean {
  return status === "idle" || status === "failed";
}

export function actionAfter(state: ActionState, event: ActionEvent): ActionState {
  switch (event.kind) {
    case "start":
      return takesAPress(state.status) ? { run: state.run + 1, status: "pending" } : state;
    case "expire":
      return state.status === "done" ? { run: state.run, status: "idle" } : state;
    case "drop":
      return { run: state.run + 1, status: "idle" };
    case "landed":
    case "refused":
      if (event.run !== state.run || state.status !== "pending") return state;
      return { run: state.run, status: event.kind === "landed" ? "done" : "failed" };
  }
}
