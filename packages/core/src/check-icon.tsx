import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { cssValue } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { mergedStyle } from "#/src/styles-api.ts";

/** @public */
export type CheckIconProps = ComponentProps<"svg"> & {
  /** The width and the height, a CSS length or a number of pixels, which is written in rem. A `width` or a `height` in `style` wins over it. With none the `svg` has no size of its own. */
  size?: number | string;
};

/**
 * The tick of `Checkbox` alone, an `svg` in the text colour. It is hidden from assistive technology; give it `role="img"`, a name and `aria-hidden="false"` where it stands for something on its own.
 * @public
 */
export function CheckIcon(props: CheckIconProps): JSX.Element {
  const theme = useTheme();
  const box = () => {
    if (props.size === undefined || props.size === null) return undefined;
    const length = cssValue({ kind: "length" }, props.size, theme());
    return { width: length, height: length };
  };
  return (
    <svg
      viewBox="0 0 12 10"
      fill="none"
      aria-hidden="true"
      {...omit(props, "size", "style")}
      style={mergedStyle([box(), props.style || undefined])}
    >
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
