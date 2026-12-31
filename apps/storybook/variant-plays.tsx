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

export async function ownLookAndSizePlay({ canvas }: CanvasContext) {
  const looksOf = (name: string) => {
    const { backgroundColor, color, height } = getComputedStyle(
      canvas.getByRole("button", { name }),
    );
    return { backgroundColor, color, height };
  };
  const kept = looksOf("Keep");
  await expect(looksOf("Delete")).toEqual({
    backgroundColor: "rgb(140, 30, 30)",
    color: "rgb(255, 240, 240)",
    height: kept.height,
  });
  await expect(looksOf("Large")).toEqual({ ...kept, height: "64px" });
}
