import type { JSX } from "@solidjs/web";

export const radioVariants = ["filled", "outline", "light"] as const;

/** @public */
export type RadioVariant = (typeof radioVariants)[number];

/** @public */
export type RadioSize = "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {});

/**
 * A value of `Radio.Group`.
 *
 * @public
 */
export type RadioValue = string | number | boolean;

/**
 * What `icon` is given. `width` and `height` fill the room of the dot: spread them on the `svg`, or size it yourself.
 *
 * @public
 */
export type RadioIconComponentProps = {
  readonly width: "100%";
  readonly height: "100%";
};

/** @public */
export type RadioIconComponent = (props: RadioIconComponentProps) => JSX.Element;
