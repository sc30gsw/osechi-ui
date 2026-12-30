import type { JSX } from "@solidjs/web";

export const radioVariants = ["filled", "outline", "light"] as const;

/** @public */
export type RadioVariant = (typeof radioVariants)[number];

/** @public */
export type RadioSize = "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {});

/** @public */
export type RadioValue = string | number | boolean;

/**
 * What `icon` is given. `width` and `height` fill the room of the dot, and are `1em` under a `HeadlessOsechiProvider`, where the dot has no size: spread them on the `svg`, or size it yourself.
 *
 * @public
 */
export type RadioIconComponentProps = {
  readonly width: "100%" | "1em";
  readonly height: "100%" | "1em";
};

/** @public */
export type RadioIconComponent = (props: RadioIconComponentProps) => JSX.Element;
