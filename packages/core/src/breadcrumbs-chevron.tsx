import * as stylex from "@stylexjs/stylex";
import { compiledClass } from "#/src/part-sources.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";

const styles = stylex.create({
  chevron: {
    height: "0.75rem",
    transform: {
      default: null,
      [`:where(${writingDirection.rightToLeft})`]: "scaleX(-1)",
    },
    width: "0.75rem",
  },
});

type BreadcrumbsChevronProps = { readonly unstyled: boolean | undefined };

export function BreadcrumbsChevron(props: BreadcrumbsChevronProps) {
  return (
    <svg
      aria-hidden="true"
      class={props.unstyled ? undefined : compiledClass(styles.chevron)}
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
    >
      <path
        d="M6 3.5 10.5 8 6 12.5"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}
