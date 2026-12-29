export const chipVariants = ["filled", "outline", "light"] as const;

/** @public */
export type ChipVariant = (typeof chipVariants)[number];

/** @public */
export type ChipSize = "xs" | "sm" | "md" | "lg" | "xl";

/** @public */
export type ChipValue = string | number | boolean;
