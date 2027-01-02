import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { compiledClass } from "#/src/part-sources.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  clip: {
    color: tokens["--osechi-color-muted"],
    height: "1.125rem",
    opacity: { default: null, "[data-disabled]": statuses.disabledOpacity },
    width: "1.125rem",
  },
});

export function FileInputIcon(props: {
  readonly disabled: boolean | undefined;
  readonly unstyled: boolean | undefined;
}): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      class={props.unstyled ? undefined : compiledClass(styles.clip)}
      data-disabled={props.disabled ? "" : undefined}
      data-file-input-icon=""
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="m13.75 7.5-5.6 5.6a3.4 3.4 0 0 1-4.8-4.8l5.9-5.9a2.27 2.27 0 0 1 3.2 3.2l-5.7 5.7a1.13 1.13 0 0 1-1.6-1.6l5-5" />
    </svg>
  );
}
