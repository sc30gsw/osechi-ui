import { LevelsGroup, MonthLevel } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: LevelsGroup,
  argTypes: argTypesOf(LevelsGroup),
  args: { children: "Levels side by side" },
} satisfies ComponentMeta<typeof LevelsGroup>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { fullWidth: false },
  render: (args) => (
    <div style={{ width: "700px" }}>
      <LevelsGroup {...args}>
        <MonthLevel month="2026-03-14" withNext={false} />
        <MonthLevel month="2026-04-14" withPrevious={false} />
      </LevelsGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    const [first, second] = canvas
      .getAllByRole("table")
      .map((table) => table.getBoundingClientRect());
    await expect(second.top).toBe(first.top);
    await expect(second.left - first.right).toBe(16);
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "716px" }}>
      <LevelsGroup {...args}>
        <MonthLevel month="2026-03-14" fullWidth withNext={false} />
        <MonthLevel month="2026-04-14" fullWidth withPrevious={false} />
      </LevelsGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    const widths = canvas.getAllByRole("table").map((table) => table.getBoundingClientRect().width);
    await expect(widths).toEqual([350, 350]);
  },
};

export const Large: Story = {
  args: { size: "lg", children: "Levels side by side" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Levels side by side")).toHaveAttribute("data-size", "lg");
  },
};
