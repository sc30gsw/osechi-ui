export const switchVariants = ["filled"] as const;

/** @public */
export type SwitchVariant = (typeof switchVariants)[number];

/** @public */
export type SwitchSize = "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {});

/**
 * A value of `Switch.Group`.
 *
 * @public
 */
export type SwitchValue = string | number | boolean;
