import { Button, Group } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { everyValueOf, keywordGroupsOfAPropertySetByAVariable } from "#/every-value.tsx";
import { balancedInChromiumAlone } from "#/flex-wrap-values.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Group,
  argTypes: argTypesOf(Group),
  args: { gap: "sm" },
  render: (args) => (
    <Group {...args}>
      <Button>First</Button>
      <Button>Second</Button>
      <Button>Third</Button>
    </Group>
  ),
} satisfies ComponentMeta<typeof Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Grown: Story = {
  args: { grow: true },
};

export const BalancedRows: Story = {
  args: { wrap: "balance", gap: "sm", w: 420 },
  render: (args) => (
    <Group {...args}>
      <Button>Design</Button>
      <Button>Engineering</Button>
      <Button>Marketing</Button>
      <Button>Sales</Button>
      <Button>Support</Button>
    </Group>
  ),
  play: async ({ canvas }) => {
    const tops = canvas.getAllByRole("button").map((button) => button.getBoundingClientRect().top);
    await expect(new Set(tops).size).toBe(2);
  },
};

const everyWrap = everyValueOf(meta, "wrap", {
  within: { "flex-wrap": "wrap-reverse" },
  alike: [...keywordGroupsOfAPropertySetByAVariable("wrap", "nowrap"), balancedInChromiumAlone],
});
export const EveryWrap: Story = { ...everyWrap, play: everyWrap.play };

export const KeptToItsShare: Story = {
  args: { grow: true, preventGrowOverflow: true, justify: "center", align: "flex-end" },
};

export const EveryGrow: Story = {
  ...everyValueOf(meta, "grow"),
  play: everyValueOf(meta, "grow").play,
};

const everyPreventGrowOverflow = everyValueOf(meta, "preventGrowOverflow", {
  args: { grow: true },
});
export const EveryPreventGrowOverflow: Story = {
  ...everyPreventGrowOverflow,
  play: everyPreventGrowOverflow.play,
};
