import { Progress, type ProgressLabelProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Progress.Label,
  argTypes: argTypesOf(Progress.Label),
  args: { children: "Documents" },
  render: (args: ProgressLabelProps) => (
    <Progress.Root size="xl">
      <Progress.Section value={40} aria-label="Documents">
        <Progress.Label {...args} data-testid="label" />
      </Progress.Section>
    </Progress.Root>
  ),
} satisfies ComponentMeta<typeof Progress.Label>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const label = canvas.getByTestId("label");
    await expect(label).toHaveTextContent("Documents");
    await expect(label.getBoundingClientRect().height).toBeLessThanOrEqual(16);
  },
};

export const CutWhenLong: Story = {
  args: { children: "Documents, spreadsheets, slides and every note of the year", maw: 120 },
  play: async ({ canvas }) => {
    const label = canvas.getByTestId("label");
    await expect(getComputedStyle(label).textOverflow).toBe("ellipsis");
    await expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
  },
};
