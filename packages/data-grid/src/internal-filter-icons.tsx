import { VisuallyHidden } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import type { HeldOperator } from "#/src/internal-operator-choice.ts";

export function PlusIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="1em" viewBox="0 0 12 12" width="1em">
      <path d="M6 2v8M2 6h8" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" />
    </svg>
  );
}

export function CrossIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="1em" viewBox="0 0 12 12" width="1em">
      <path d="m3 3 6 6m0-6-6 6" stroke="currentColor" stroke-linecap="round" stroke-width="1.25" />
    </svg>
  );
}

export function operatorLabelOf(operator: HeldOperator): JSX.Element {
  return operator.icon === undefined
    ? operator.label
    : [
        <span aria-hidden="true">{operator.icon()}</span>,
        <VisuallyHidden>{operator.label}</VisuallyHidden>,
      ];
}
