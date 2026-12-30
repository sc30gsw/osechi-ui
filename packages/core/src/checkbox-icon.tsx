import type { JSX } from "@solidjs/web";
import { dynamicComponent, omit, Show } from "solid-js";
import { CheckIcon } from "#/src/check-icon.tsx";
import { iconBox } from "#/src/headless-look.ts";
import type { CheckboxIconComponent, CheckboxIconProps } from "#/src/checkbox-types.ts";

function CheckOrDash(props: CheckboxIconProps): JSX.Element {
  const size = omit(props, "indeterminate");
  return (
    <Show when={props.indeterminate} fallback={<CheckIcon {...size} />}>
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
  const box = iconBox("100%");
  const Icon = dynamicComponent(() => props.icon ?? CheckOrDash);
  return <Icon indeterminate={props.indeterminate} {...box} />;
}
