import * as stylex from "@stylexjs/stylex";
import { compiledClass } from "#/src/part-sources.ts";

const styles = stylex.create({
  sign: {
    height: "var(--ni-chevron-size)",
    width: "var(--ni-chevron-size)",
  },
});

const paths = {
  up: "M3.5 10 8 5.5l4.5 4.5",
  down: "M3.5 6 8 10.5 12.5 6",
  plus: "M8 3v10M3 8h10",
  minus: "M3 8h10",
} as const;

type NumberInputSignProps = {
  readonly sign: keyof typeof paths;
  readonly unstyled: boolean | undefined;
};

export function NumberInputSign(props: NumberInputSignProps) {
  return (
    <svg
      aria-hidden="true"
      class={props.unstyled ? undefined : compiledClass(styles.sign)}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d={paths[props.sign]} />
    </svg>
  );
}
