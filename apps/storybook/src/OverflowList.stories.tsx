import { Badge, OverflowList, type OverflowListProps } from "@osechi/core";
import { expect, fn } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: OverflowList,
  argTypes: argTypesOf(OverflowList),
  args: {
    data: ["Sencha", "Matcha", "Hojicha", "Genmaicha", "Gyokuro", "Bancha", "Kukicha"],
    renderItem: (item) => <Badge>{String(item)}</Badge>,
    renderOverflow: (items) => <Badge color="gray">+{items.length} more</Badge>,
    w: 280,
  },
  render: (args: OverflowListProps) => <OverflowList {...args} />,
} satisfies ComponentMeta<typeof OverflowList>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/^\+\d more$/)).toBeVisible();
    await expect(canvas.getByText("Sencha")).toBeVisible();
    await expect(canvas.queryByText("Kukicha")).toBeNull();
  },
};

export const MaxRows: Story = {
  args: { maxRows: 2 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/^\+\d more$/)).toBeVisible();
    await expect(canvas.getByText("Genmaicha")).toBeVisible();
  },
};

export const AtLeastThree: Story = {
  args: { gap: "md", minVisibleItems: 3, w: 40 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("+4 more")).toBeVisible();
    await expect(canvas.getByText("Hojicha")).toBeVisible();
  },
};

export const FromTheStart: Story = {
  args: { collapseFrom: "start", maxVisibleItems: 3, w: "100%" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("+4 more")).toBeVisible();
    await expect(canvas.getByText("Kukicha")).toBeVisible();
    await expect(canvas.queryByText("Sencha")).toBeNull();
  },
};

export const FromTheEnd: Story = {
  args: { collapseFrom: "end", maxVisibleItems: 3, w: "100%" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("+4 more")).toBeVisible();
    await expect(canvas.getByText("Sencha")).toBeVisible();
    await expect(canvas.queryByText("Kukicha")).toBeNull();
  },
};

export const NamedItems: Story = {
  args: { getItemKey: fn((item: unknown) => String(item)) },
  play: async ({ args }) => {
    await expect(args.getItemKey).toHaveBeenCalledWith("Sencha", 0);
  },
};

export const MaxVisibleItems: Story = {
  args: { maxVisibleItems: 2, w: "100%" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("+5 more")).toBeVisible();
  },
};

const everyCollapse = everyValueOf(meta, "collapseFrom", {
  args: { maxVisibleItems: 3 },
  observe: {
    name: "the first and the last text of the list",
    of: (container) => {
      const texts = [...container.querySelectorAll('[class*="Badge-root"]')];
      return [[texts.at(0)?.textContent ?? "none", texts.at(-1)?.textContent ?? "none"]];
    },
  },
});

export const EveryCollapse: Story = { ...everyCollapse, play: everyCollapse.play };
