import { DataList, type DataListProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: DataList,
  argTypes: argTypesOf(DataList),
  render: (args: DataListProps) => (
    <DataList {...args}>
      <DataList.Item>
        <DataList.ItemLabel>Status</DataList.ItemLabel>
        <DataList.ItemValue>Paid</DataList.ItemValue>
      </DataList.Item>
      <DataList.Item>
        <DataList.ItemLabel>Order</DataList.ItemLabel>
        <DataList.ItemValue>Three boxes of tea</DataList.ItemValue>
      </DataList.Item>
    </DataList>
  ),
} satisfies ComponentMeta<typeof DataList>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { withDivider: false },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("term").map((term) => term.textContent)).toEqual([
      "Status",
      "Order",
    ]);
    await expect(canvas.getAllByRole("definition")[0]).toHaveTextContent("Paid");
    const second = canvas.getByText("Order").parentElement;
    await expect(second && getComputedStyle(second).borderTopWidth).toBe("0px");
  },
};

export const WithDivider: Story = {
  args: { withDivider: true, gap: "md" },
  play: async ({ canvas }) => {
    const second = canvas.getByText("Order").parentElement;
    if (second === null) throw new Error("the label has no item around it");
    await expect(getComputedStyle(second).borderTopWidth).toBe("1px");
  },
};

export const LabelWidth: Story = {
  args: { labelWidth: 200 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Status").getBoundingClientRect().width).toBe(200);
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("Paid")).fontSize).toBe("18px");
  },
};

const everyOrientation = everyValueOf(meta, "orientation", {
  observe: {
    name: "the direction of an item",
    of: (container) => {
      const item = container.querySelector("dl > div");
      return [[item === null ? "none" : getComputedStyle(item).flexDirection]];
    },
  },
});

export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };
