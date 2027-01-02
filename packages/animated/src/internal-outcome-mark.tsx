import { CheckIcon, CloseIcon } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import type { ActionStatus } from "#/src/internal-action-states.ts";

export type Outcome = Extract<ActionStatus, "done" | "failed">;

export function OutcomeMark(props: { readonly outcome: Outcome }): JSX.Element {
  return (
    <Show
      when={props.outcome === "done"}
      fallback={<CloseIcon size="1.125em" stroke="currentColor" stroke-width="1" />}
    >
      <CheckIcon height="0.875em" width="0.875em" />
    </Show>
  );
}
