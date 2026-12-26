import { expect, type within } from "storybook/test";

type Played = { canvas: ReturnType<typeof within> };

export const turnsDisabled = {
  args: { previousDisabled: true, nextDisabled: true },
  play: async ({ canvas }: Played) => {
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
  },
};

export const noTurns = {
  args: { withPrevious: false, withNext: false },
  play: async ({ canvas }: Played) => {
    await expect(canvas.queryByRole("button", { name: "Previous" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Next" })).toBeNull();
  },
};
