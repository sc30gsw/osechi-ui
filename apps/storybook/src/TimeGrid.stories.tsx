import { Button } from "@osechi/core";
import { TimeGrid } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: TimeGrid,
  argTypes: argTypesOf(TimeGrid),
  args: { data: ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00"], onChange: fn() },
} satisfies ComponentMeta<typeof TimeGrid>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

function labels(buttons: readonly HTMLElement[]): (string | null)[] {
  return buttons.map(({ textContent }) => textContent);
}

function disabled(buttons: readonly HTMLElement[]): (string | null)[] {
  return labels(buttons.filter((button) => button.matches(":disabled")));
}

export const Default: Story = {
  args: { allowDeselect: false, disabled: false, format: "24h", withSeconds: false },
  play: async ({ args, canvas }) => {
    const buttons = canvas.getAllByRole("button", { pressed: false });
    await expect(labels(buttons)).toEqual(args.data);
    await expect(disabled(buttons)).toEqual([]);
    const noon = canvas.getByRole("button", { name: "12:00" });
    await userEvent.click(noon);
    await userEvent.click(noon);
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("12:00");
    await expect(canvas.getByRole("button", { pressed: true })).toBe(noon);
  },
};

export const StartsChosen: Story = {
  args: { defaultValue: "13:00" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { pressed: true })).toHaveTextContent("13:00");
  },
};

export const HeldByTheApp: Story = {
  args: { value: "11:00" },
  render: (args) => {
    const [time, setTime] = createSignal(args.value);
    return (
      <>
        <TimeGrid {...args} value={time()} />
        <Button mt="md" onClick={() => setTime(null)}>
          Clear
        </Button>
      </>
    );
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "14:00" }));
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("14:00");
    await expect(canvas.getByRole("button", { pressed: true })).toHaveTextContent("11:00");
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await expect(canvas.queryByRole("button", { pressed: true })).toBeNull();
  },
};

export const Deselectable: Story = {
  args: { allowDeselect: true, defaultValue: "10:00" },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "10:00" }));
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith(null);
    await expect(canvas.queryByRole("button", { pressed: true })).toBeNull();
  },
};

export const TwelveHours: Story = {
  args: { format: "12h" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "3:00 PM" })).toBeVisible();
  },
};

export const OwnLabels: Story = {
  args: { format: "12h", amPmLabels: { am: "a.m.", pm: "p.m." } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "10:00 a.m." })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "3:00 p.m." })).toBeVisible();
  },
};

export const WithSeconds: Story = {
  args: { data: ["10:00:00", "10:00:30"], defaultValue: "10:00:30", withSeconds: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { pressed: true })).toHaveTextContent("10:00:30");
  },
};

export const MinTime: Story = {
  args: { minTime: "12:00" },
  play: async ({ canvas }) => {
    await expect(disabled(canvas.getAllByRole("button"))).toEqual(["10:00", "11:00"]);
  },
};

export const MaxTime: Story = {
  args: { maxTime: "13:00" },
  play: async ({ canvas }) => {
    await expect(disabled(canvas.getAllByRole("button"))).toEqual(["14:00", "15:00"]);
  },
};

export const DisabledTimes: Story = {
  args: { disableTime: ["11:00", "14:00"] },
  play: async ({ canvas }) => {
    await expect(disabled(canvas.getAllByRole("button"))).toEqual(["11:00", "14:00"]);
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    await expect(disabled(canvas.getAllByRole("button"))).toEqual(args.data);
  },
};

export const TwoColumns: Story = {
  args: { simpleGridProps: { cols: 2, spacing: "lg" } },
  play: async ({ canvas }) => {
    const [first, second, third] = canvas.getAllByRole("button");
    await expect(second.getBoundingClientRect().top).toBe(first.getBoundingClientRect().top);
    await expect(third.getBoundingClientRect().left).toBe(first.getBoundingClientRect().left);
  },
};

export const ControlProps: Story = {
  args: {
    getControlProps: (time) => (time === "12:00" ? { "aria-label": "12:00, noon" } : undefined),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "12:00, noon" })).toHaveTextContent("12:00");
  },
};

export const LargeText: Story = {
  args: { size: "xl" },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")[0]).toHaveStyle({ fontSize: "20px" });
  },
};

export const SquareCorners: Story = {
  args: { radius: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")[0]).toHaveStyle({ borderRadius: "0px" });
  },
};
