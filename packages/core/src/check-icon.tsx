import type { ComponentProps, JSX } from "@solidjs/web";
import { InlineIcon } from "#/src/inline-icon.tsx";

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
  return (
    <InlineIcon viewBox="0 0 12 10" {...props}>
      <path
        d="M1.5 5.25 4.5 8.25 10.5 1.75"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </InlineIcon>
  );
}
