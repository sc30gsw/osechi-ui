import { Pagination, type PaginationItemsProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Pagination.Items,
  argTypes: argTypesOf(Pagination.Items),
  args: {},
  render: (args: PaginationItemsProps) => (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Pagination.Items {...args} data-testid="target" />
    </Pagination.Root>
  ),
} satisfies ComponentMeta<typeof Pagination.Items>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const textOf = (items: HTMLElement) => [...items.children].map(({ textContent }) => textContent);

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(textOf(canvas.getByTestId("target"))).toEqual(["1", "", "4", "5", "6", "", "10"]);
    await userEvent.click(canvas.getByRole("button", { name: "6" }));
    await expect(textOf(canvas.getByTestId("target"))).toEqual(["1", "", "5", "6", "7", "", "10"]);
  },
};

export const DotsIcon: Story = {
  args: { dotsIcon: "…" },
  play: async ({ canvas }) => {
    await expect(textOf(canvas.getByTestId("target"))).toEqual([
      "1",
      "…",
      "4",
      "5",
      "6",
      "…",
      "10",
    ]);
  },
};
