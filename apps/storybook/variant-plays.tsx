import type { JSX } from "@solidjs/web";
import { expect, type within } from "storybook/test";

type CanvasContext = { readonly canvas: ReturnType<typeof within> };

export const plainVariants = [
  "default",
  "filled",
  "light",
  "outline",
  "subtle",
  "transparent",
  "white",
] as const;

export function eachVariantNamed<const Variant extends string>(
  variants: readonly Variant[],
  draw: (variant: Variant) => JSX.Element,
) {
  return {
    render: () => <div>{variants.map(draw)}</div>,
    play: async ({ canvas }: CanvasContext) => {
      for (const variant of variants) {
        await expect(canvas.getByText(variant).closest("[data-variant]")).toHaveAttribute(
          "data-variant",
          variant,
        );
      }
    },
  };
}
