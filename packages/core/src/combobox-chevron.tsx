import * as stylex from "@stylexjs/stylex";
import { compiledClass } from "#/src/part-sources.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  chevron: {
    height: "min(calc(var(--input-fz) + 0.125rem), calc(var(--input-height) / 2))",
    opacity: {
      default: 1,
      "[data-disabled]": statuses.disabledOpacity,
    },
    stroke: {
      default: tokens["--osechi-color-muted"],
      "@media (forced-colors: active)": "currentColor",
    },
    width: "min(calc(var(--input-fz) + 0.125rem), calc(var(--input-height) / 2))",
  },
});

type ComboboxChevronProps = {
  readonly disabled: boolean | undefined;
  readonly unstyled: boolean | undefined;
};

export function ComboboxChevron(props: ComboboxChevronProps) {
  return (
    <svg
      aria-hidden="true"
      class={props.unstyled ? undefined : compiledClass(styles.chevron)}
      data-disabled={props.disabled ? "" : undefined}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
    >
      <path
        d="M3.5 6 8 10.5 12.5 6"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}
