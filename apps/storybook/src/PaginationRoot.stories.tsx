import { Group, Pagination, type PaginationRootProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Pagination.Root,
  argTypes: argTypesOf(Pagination.Root),
  args: { total: 10, "aria-label": "Results" },
  render: (args: PaginationRootProps) => (
    <Pagination.Root {...args}>
      <Group gap={4}>
        <Pagination.First />
        <Pagination.Previous />
        <Pagination.Items />
        <Pagination.Label />
        <Pagination.Next />
        <Pagination.Last />
      </Group>
    </Pagination.Root>
  ),
} satisfies ComponentMeta<typeof Pagination.Root>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Last page" }));
    await expect(canvas.getByRole("button", { name: "10" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(canvas.getByRole("button", { name: "Next page" })).toBeDisabled();
  },
};

export const Narrow: Story = {
  args: { layout: "responsive", w: 320 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Page 1 of 10")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "2" })).toBeNull();
  },
};

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyLayout = everyValueOf(meta, "layout", { args: { w: 320 } });
export const EveryLayout: Story = { ...everyLayout, play: everyLayout.play };
