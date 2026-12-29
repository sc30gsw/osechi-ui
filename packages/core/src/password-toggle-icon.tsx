import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { type Component, dynamicComponent, Show } from "solid-js";
import { compiledClass } from "#/src/part-sources.ts";

export type PasswordToggleIconProps = { readonly reveal: boolean };

const styles = stylex.create({
  eye: {
    height: "var(--psi-icon-size)",
    width: "var(--psi-icon-size)",
  },
});

type EyeProps = PasswordToggleIconProps & { readonly unstyled: boolean | undefined };

function Eye(props: EyeProps): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      class={props.unstyled ? undefined : compiledClass(styles.eye)}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M1.5 8c1.4-2.8 3.7-4.25 6.5-4.25S13.1 5.2 14.5 8c-1.4 2.8-3.7 4.25-6.5 4.25S2.9 10.8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
      <Show when={props.reveal}>
        <path d="m2.5 2.5 11 11" />
      </Show>
    </svg>
  );
}

export function PasswordToggleIcon(
  props: EyeProps & { readonly icon: Component<PasswordToggleIconProps> | undefined },
): JSX.Element {
  const Given = dynamicComponent(() => props.icon);
  return (
    <Show when={props.icon} fallback={<Eye reveal={props.reveal} unstyled={props.unstyled} />}>
      <Given reveal={props.reveal} />
    </Show>
  );
}
