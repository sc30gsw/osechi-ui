import { TimeValue } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: TimeValue,
  argTypes: argTypesOf(TimeValue),
  args: { value: "18:30" },
} satisfies ComponentMeta<typeof TimeValue>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { format: "24h", withSeconds: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/^18:30$/);
  },
};

export const TwelveHours: Story = {
  args: { format: "12h" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/^6:30 PM$/);
  },
};

export const OwnLabels: Story = {
  args: { format: "12h", amPmLabels: { am: "in the morning", pm: "in the evening" } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/^6:30 in the evening$/);
  },
};

export const WithSeconds: Story = {
  args: { value: "18:30:56", withSeconds: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/^18:30:56$/);
  },
};

export const FromADate: Story = {
  args: { value: new Date(2026, 0, 15, 9, 5) },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/^09:05$/);
  },
};
