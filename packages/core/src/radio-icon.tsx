import type { ComponentProps, JSX } from "@solidjs/web";
import { InlineIcon } from "#/src/inline-icon.tsx";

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
  return (
    <InlineIcon viewBox="0 0 5 5" {...props}>
      <circle cx="2.5" cy="2.5" r="2.5" fill="currentColor" />
    </InlineIcon>
  );
}
