import { Button, Group } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { everyValueOf, keywordGroupsOfAPropertyNotInherited } from "#/every-value.tsx";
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

const everyWrap = everyValueOf(meta, "wrap", {
  within: { "flex-wrap": "wrap-reverse" },
  alike: keywordGroupsOfAPropertyNotInherited("nowrap", "wrap-reverse", "wrap"),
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
