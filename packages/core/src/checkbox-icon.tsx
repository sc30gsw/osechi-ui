import type { ComponentProps, JSX } from "@solidjs/web";
import { dynamicComponent, omit, Show } from "solid-js";
import type { CheckboxIconComponent, CheckboxIconProps } from "#/src/checkbox-types.ts";

export function CheckGlyph(props: ComponentProps<"svg">): JSX.Element {
  return (
    <svg viewBox="0 0 12 10" fill="none" aria-hidden="true" {...props}>
      <path
        d="M1.5 5.25 4.5 8.25 10.5 1.75"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

function CheckOrDash(props: CheckboxIconProps): JSX.Element {
  const size = omit(props, "indeterminate");
  return (
    <Show when={props.indeterminate} fallback={<CheckGlyph {...size} />}>
      <svg viewBox="0 0 12 10" fill="none" aria-hidden="true" {...size}>
        <path d="M2 5h8" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
    </Show>
  );
}

type CheckboxIconGiven = {
  readonly icon: CheckboxIconComponent | null | undefined;
  readonly indeterminate: boolean | undefined;
};

export function CheckboxIcon(props: CheckboxIconGiven): JSX.Element {
  const Icon = dynamicComponent(() => props.icon ?? CheckOrDash);
  return <Icon indeterminate={props.indeterminate} width="100%" height="100%" />;
}
