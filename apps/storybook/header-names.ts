import type { within } from "storybook/test";

export function headerNames(canvas: ReturnType<typeof within>): (string | null)[] {
  return canvas.getAllByRole("columnheader").map((header: HTMLElement) => header.textContent);
}
