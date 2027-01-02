import { CheckIcon, CloseIcon } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import type { ActionStatus } from "#/src/internal-action-states.ts";

export type Outcome = Extract<ActionStatus, "done" | "failed">;

export function OutcomeMark(props: { readonly outcome: Outcome }): JSX.Element {
  return props.outcome === "done" ? (
    <CheckIcon height="0.875em" width="0.875em" />
  ) : (
    <CloseIcon size="1.125em" stroke="currentColor" stroke-width="1" />
  );
}
