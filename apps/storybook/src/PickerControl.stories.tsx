import { PickerControl } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { clickedOnceWith } from "#/story-plays.ts";

const name = "March";

const meta = {
  component: PickerControl,
  argTypes: argTypesOf(PickerControl),
  args: { children: name, onClick: fn() },
} satisfies ComponentMeta<typeof PickerControl>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const marks = [
  "data-selected",
  "data-in-range",
  "data-first-in-range",
  "data-last-in-range",
  "data-disabled",
  "data-full-width",
];

function marksOf(control: Element): string[] {
  return marks.filter((mark) => control.hasAttribute(mark));
}

export const Default: Story = {
  args: {
    disabled: false,
    selected: false,
    inRange: false,
    firstInRange: false,
    lastInRange: false,
    fullWidth: false,
  },
  play: async (context) => {
    await clickedOnceWith(name, {
      type: "button",
      "data-size": "sm",
      "aria-pressed": "false",
    })(context);
    await expect(marksOf(context.canvas.getByRole("button"))).toEqual([]);
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("button").getBoundingClientRect();
    await expect([width, height]).toEqual([113.5, 48]);
  },
};

export const Selected: Story = {
  args: { selected: true },
  play: async ({ canvas }) => {
    await expect(marksOf(canvas.getByRole("button", { name, pressed: true }))).toEqual([
      "data-selected",
    ]);
  },
};

export const Disabled: Story = {
  args: { disabled: true, selected: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name, pressed: false });
    await expect(button).toBeDisabled();
    await expect(marksOf(button)).toEqual(["data-disabled"]);
  },
};

export const Range: Story = {
  render: (args) => (
    <div style={{ display: "flex" }}>
      <PickerControl {...args} selected inRange firstInRange>
        March
      </PickerControl>
      <PickerControl {...args} inRange>
        April
      </PickerControl>
      <PickerControl {...args} selected inRange lastInRange>
        May
      </PickerControl>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button").map(marksOf)).toEqual([
      ["data-selected", "data-first-in-range"],
      ["data-in-range"],
      ["data-selected", "data-last-in-range"],
    ]);
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "200px" }}>
      <PickerControl {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("button").getBoundingClientRect();
    await expect([width, height]).toEqual([200, 36]);
  },
};
