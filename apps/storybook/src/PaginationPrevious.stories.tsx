import { Group, Pagination, type PaginationPreviousProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Pagination.Previous,
  argTypes: argTypesOf(Pagination.Previous),
  args: {},
  render: (args: PaginationPreviousProps) => (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Pagination.Previous {...args} data-testid="target" />
    </Pagination.Root>
  ),
} satisfies ComponentMeta<typeof Pagination.Previous>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  render: (args: PaginationPreviousProps) => (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Group gap={4}>
        <Pagination.Items />
        <Pagination.Previous {...args} />
      </Group>
    </Pagination.Root>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Previous page" }));
    await expect(canvas.getByRole("button", { name: "4" })).toHaveAttribute("aria-current", "page");
  },
};

export const Icon: Story = {
  args: { icon: "‹" },
  play: async ({ canvas }) => {
    const target = canvas.getByTestId("target");
    await expect(target).toHaveTextContent("‹");
    await expect(target.querySelector("svg")).toBeNull();
  },
};

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };
