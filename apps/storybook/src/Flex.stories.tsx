import { Box, Button, Flex } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { everyValueOf, keywordGroupsOfAPropertyNotInherited } from "#/every-value.tsx";
import { balancedInChromiumAlone } from "#/flex-wrap-values.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Flex,
  argTypes: argTypesOf(Flex),
  args: { gap: "md", align: "center" },
  render: (args) => (
    <Flex {...args}>
      <Box>First</Box>
      <Box>Second</Box>
      <Box>Third</Box>
    </Flex>
  ),
} satisfies ComponentMeta<typeof Flex>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Row: Story = {};

export const Column: Story = {
  args: { direction: "column" },
};

export const WrappedInASection: Story = {
  render: () => (
    <Flex
      component="section"
      aria-label="Wrapped items"
      wrap="wrap"
      rowGap="xs"
      columnGap="xl"
      justify="space-between"
    >
      <Box>First</Box>
      <Box>Second</Box>
      <Box>Third</Box>
    </Flex>
  ),
};

export const RenderedAsAList: Story = {
  render: () => (
    <Flex gap="md" renderRoot={(root) => <ul aria-label="Flexed list" {...root} />}>
      <li>First</li>
      <li>Second</li>
    </Flex>
  ),
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("list", { name: "Flexed list" })).display).toBe(
      "flex",
    );
  },
};

export const BalancedRows: Story = {
  args: { wrap: "balance", gap: "sm", w: 420 },
  render: (args) => (
    <Flex {...args}>
      <Button>Design</Button>
      <Button>Engineering</Button>
      <Button>Marketing</Button>
      <Button>Sales</Button>
      <Button>Support</Button>
    </Flex>
  ),
  play: async ({ canvas }) => {
    const tops = canvas.getAllByRole("button").map((button) => button.getBoundingClientRect().top);
    await expect(new Set(tops).size).toBe(2);
  },
};

const everyWrap = everyValueOf(meta, "wrap", {
  within: { "flex-wrap": "wrap-reverse" },
  alike: [
    ...keywordGroupsOfAPropertyNotInherited("nowrap", "wrap-reverse"),
    balancedInChromiumAlone,
  ],
});
export const EveryWrap: Story = { ...everyWrap, play: everyWrap.play };

const everyDirection = everyValueOf(meta, "direction", {
  within: { "flex-direction": "column-reverse" },
  alike: keywordGroupsOfAPropertyNotInherited("row", "column-reverse"),
});
export const EveryDirection: Story = { ...everyDirection, play: everyDirection.play };
