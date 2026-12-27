import { expect, type within } from "storybook/test";

type Played = { canvas: ReturnType<typeof within> };

export async function expectPlainLevel({ canvas }: Played): Promise<void> {
  await expect(canvas.getByRole("button", { name: "Previous" })).toBeEnabled();
  await expect(canvas.getByRole("button", { name: "Next" })).toBeEnabled();
  await expect(canvas.getByRole("table").getBoundingClientRect().width).toBeLessThan(300);
  await expect(canvas.getAllByRole("cell")[0]).toHaveStyle({ padding: "0.5px" });
}

export function focusedElement(): HTMLElement {
  const { activeElement } = document;
  if (!(activeElement instanceof HTMLElement)) throw new Error("Nothing has the focus.");
  return activeElement;
}

export const noCellSpacing = {
  args: { withCellSpacing: false },
  play: async ({ canvas }: Played) => {
    await expect(canvas.getAllByRole("cell")[0]).toHaveStyle({ padding: "0px" });
  },
};

export function namedHeader(shown: string) {
  const name = `Choose a level, ${shown}`;
  return {
    args: {
      previousLabel: "Back",
      nextLabel: "Forward",
      levelControlAriaLabel: name,
      previousIcon: "«",
      nextIcon: "»",
      headerControlsOrder: ["level", "previous", "next"] as const,
    },
    play: async ({ canvas }: Played) => {
      const previous = canvas.getByRole("button", { name: "Back" });
      await expect(previous).toHaveTextContent("«");
      await expect(canvas.getByRole("button", { name: "Forward" })).toHaveTextContent("»");
      await expect(
        [...(previous.parentElement?.children ?? [])].map((control) =>
          control.getAttribute("aria-label"),
        ),
      ).toEqual([name, "Back", "Forward"]);
    },
  };
}
