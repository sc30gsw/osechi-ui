import { Pagination, type PaginationLabelProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Pagination.Label,
  argTypes: argTypesOf(Pagination.Label),
  args: {},
  render: (args: PaginationLabelProps) => (
    <Pagination.Root total={10} defaultValue={5} layout="responsive" w={320} aria-label="Results">
      <Pagination.Label {...args} data-testid="target" />
    </Pagination.Root>
  ),
} satisfies ComponentMeta<typeof Pagination.Label>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Page 5 of 10")).toBeVisible();
  },
};

export const FormatLabel: Story = {
  args: { formatLabel: ({ page, totalPages }) => `${page} / ${totalPages}` },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("5 / 10")).toBeVisible();
  },
};
