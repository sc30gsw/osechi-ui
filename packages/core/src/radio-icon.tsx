import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { cssValue } from "#/src/style-props.ts";
import { mergedStyle } from "#/src/styles-api.ts";

/** @public */
export type RadioIconProps = ComponentProps<"svg"> & {
  /** The width and the height, a CSS length or a number of pixels, which is written in rem. A `width` or a `height` in `style` wins over it. With none the `svg` has no size of its own. */
  size?: number | string;
};

/**
 * The dot of `Radio` alone, an `svg` in the text colour. It is hidden from assistive technology; give it `role="img"`, a name and `aria-hidden="false"` where it stands for something on its own.
 * @public
 */
export function RadioIcon(props: RadioIconProps): JSX.Element {
  const box = () => {
    if (props.size === undefined || props.size === null) return undefined;
    const length = cssValue({ kind: "length" }, props.size);
    return { width: length, height: length };
  };
  return (
    <svg
      viewBox="0 0 5 5"
      fill="none"
      aria-hidden="true"
      {...omit(props, "size", "style")}
      style={mergedStyle([box(), props.style || undefined])}
    >
      <circle cx="2.5" cy="2.5" r="2.5" fill="currentColor" />
    </svg>
  );
}
