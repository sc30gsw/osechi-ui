import type { JSX } from "@solidjs/web";

export const checkboxVariants = ["filled", "outline", "light"] as const;

/** @public */
export type CheckboxVariant = (typeof checkboxVariants)[number];

/** @public */
export type CheckboxSize = "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {});

/**
 * A value of `Checkbox.Group`.
 *
 * @public
 */
export type CheckboxValue = string | number | boolean;

/**
 * What `icon` is given. `width` and `height` fill the room the box leaves an icon, and are `1em` under a `HeadlessOsechiProvider`, where the box has no size: spread the props but `indeterminate` on the `svg`, or size it yourself.
 *
 * @public
 */
export type CheckboxIconProps = {
  readonly indeterminate: boolean | undefined;
  readonly width: "100%" | "1em";
  readonly height: "100%" | "1em";
};

/** @public */
export type CheckboxIconComponent = (props: CheckboxIconProps) => JSX.Element;
