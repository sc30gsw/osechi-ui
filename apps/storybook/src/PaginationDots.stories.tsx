import { Pagination, type PaginationDotsProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Pagination.Dots,
  argTypes: argTypesOf(Pagination.Dots),
  args: {},
  render: (args: PaginationDotsProps) => (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Pagination.Dots {...args} data-testid="target" />
    </Pagination.Root>
  ),
} satisfies ComponentMeta<typeof Pagination.Dots>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const target = canvas.getByTestId("target");
    await expect(target).toHaveAttribute("aria-hidden", "true");
    await expect(target.querySelector("svg")).toBeVisible();
  },
};

export const Icon: Story = {
  args: { icon: "~" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("target")).toHaveTextContent("~");
  },
};
