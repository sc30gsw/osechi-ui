import { CalendarHeader } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { noTurns, turnsDisabled } from "#/calendar-header-plays.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const label = "March 2026";

const meta = {
  component: CalendarHeader,
  argTypes: argTypesOf(CalendarHeader),
  args: { label, onPrevious: fn(), onNext: fn(), onLevelClick: fn() },
} satisfies ComponentMeta<typeof CalendarHeader>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: {
    size: "sm",
    hasNextLevel: true,
    withPrevious: true,
    withNext: true,
    previousDisabled: false,
    nextDisabled: false,
    fullWidth: false,
  },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
    await userEvent.click(canvas.getByRole("button", { name: label }));
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(args.onPrevious).toHaveBeenCalledOnce();
    await expect(args.onLevelClick).toHaveBeenCalledOnce();
    await expect(args.onNext).toHaveBeenCalledOnce();
    const header = canvas.getByRole("button", { name: "Next" }).parentElement;
    await expect(header?.getBoundingClientRect().width).toBeLessThan(300);
  },
};

export const TurnsDisabled: Story = { args: turnsDisabled.args, play: turnsDisabled.play };

export const NoTurns: Story = { args: noTurns.args, play: noTurns.play };

export const NoPreviousPage: Story = {
  args: { previousDisabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeEnabled();
  },
};

export const LastLevel: Story = {
  args: { label: "2020 – 2029", hasNextLevel: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "2020 – 2029" })).toBeNull();
    await expect(canvas.getByText("2020 – 2029")).toHaveAttribute("data-static", "");
  },
};

export const Names: Story = {
  args: {
    label: "2026年3月",
    previousLabel: "前の月",
    nextLabel: "次の月",
    levelControlAriaLabel: "月を選ぶ、2026年3月",
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("button").map((control) => control.getAttribute("aria-label")),
    ).toEqual(["前の月", "月を選ぶ、2026年3月", "次の月"]);
  },
};

export const Icons: Story = {
  args: { previousIcon: "«", nextIcon: "»" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Previous" })).toHaveTextContent("«");
    await expect(canvas.getByRole("button", { name: "Next" })).toHaveTextContent("»");
  },
};

export const LevelFirst: Story = {
  args: { headerControlsOrder: ["level", "previous", "next"] },
  play: async ({ canvas }) => {
    await expect(
      canvas
        .getAllByRole("button")
        .map((control) => control.getAttribute("aria-label") ?? control.textContent),
    ).toEqual([label, "Previous", "Next"]);
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("button", { name: "Next" }).getBoundingClientRect();
    await expect([width, height]).toEqual([48, 48]);
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "500px" }}>
      <CalendarHeader {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const next = canvas.getByRole("button", { name: "Next" });
    await expect(next.parentElement?.getBoundingClientRect().width).toBe(500);
  },
};
