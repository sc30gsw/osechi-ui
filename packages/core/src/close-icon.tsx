import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { defaultsOf, withDefaults } from "#/src/parts.ts";
import { mergedStyle } from "#/src/styles-api.ts";

/** @public */
export type CloseIconProps = ComponentProps<"svg"> & {
  /** The width and the height, a CSS length or a percentage of the element that holds the icon. A `width` or a `height` in `style` does not change them. */
  size?: string;
};

const defaults = defaultsOf<CloseIconProps>()({ size: "var(--cb-icon-size, 70%)" });

export function CloseGlyph(props: ComponentProps<"svg">): JSX.Element {
  return (
    <svg
      viewBox="0 0 15 15"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z"
        fill="currentColor"
        fill-rule="evenodd"
        clip-rule="evenodd"
      />
    </svg>
  );
}

/**
 * The bare icon of `CloseButton`, an `svg` in the text colour. It is hidden from assistive technology; give it `role="img"`, a name and `aria-hidden="false"` where it stands for something on its own.
 * @public
 */
export function CloseIcon(rawProps: CloseIconProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  return (
    <CloseGlyph
      {...omit(props, "size", "style")}
      style={mergedStyle([props.style || undefined, { width: props.size, height: props.size }])}
    />
  );
}
