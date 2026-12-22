import { Day } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { clickedOnceWith } from "#/story-plays.ts";

const date = "2026-01-15";
const name = "15 January 2026";

const meta = {
  component: Day,
  argTypes: argTypesOf(Day),
  args: { date, onClick: fn() },
} satisfies ComponentMeta<typeof Day>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: clickedOnceWith(name, { type: "button", "data-size": "sm", "aria-pressed": "false" }),
};

export const Selected: Story = {
  args: { selected: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name, pressed: true })).toHaveAttribute(
      "data-selected",
    );
  },
};

export const Today: Story = {
  render: (args) => <Day {...args} date={Temporal.Now.plainDateISO().toString()} highlightToday />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { current: "date" })).toHaveAttribute("data-today");
  },
};

export const Weekend: Story = {
  args: { date: "2026-01-17", weekend: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button")).toHaveAttribute("data-weekend");
  },
};

export const OutsideTheMonth: Story = {
  args: { outside: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button")).toHaveAttribute("data-outside");
  },
};

export const Disabled: Story = {
  args: { disabled: true, selected: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name });
    await expect(button).toBeDisabled();
    await expect(button).not.toHaveAttribute("data-selected");
  },
};

export const Hidden: Story = {
  args: { hidden: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const Static: Story = {
  args: { static: true, onClick: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByText("15")).toHaveAttribute("data-static");
  },
};

export const Range: Story = {
  render: (args) => (
    <div style={{ display: "flex" }}>
      <Day {...args} date="2026-01-13" selected inRange firstInRange />
      <Day {...args} date="2026-01-14" inRange />
      <Day {...args} date="2026-01-15" selected inRange lastInRange />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button", { pressed: true })).toHaveLength(2);
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "80px" }}>
      <Day {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("button").getBoundingClientRect();
    await expect([width, height]).toEqual([80, 80]);
  },
};

export const CustomDay: Story = {
  render: (args) => <Day {...args} renderDay={(day) => <strong>{day.slice(-2)}</strong>} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name })).toHaveTextContent("15");
  },
};
