import { Tabs } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Tabs.List,
  argTypes: argTypesOf(Tabs.List),
  args: { "aria-label": "Account" },
  render: (args) => (
    <Tabs defaultValue="profile">
      <Tabs.List {...args}>
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="security">Security</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
    </Tabs>
  ),
} satisfies ComponentMeta<typeof Tabs.List>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Grown: Story = {
  args: { grow: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("tab", { name: "Profile" })).flexGrow).toBe("1");
  },
};

export const NotGrown: Story = {
  args: { grow: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("tab", { name: "Profile" })).flexGrow).toBe("0");
  },
};

export const Justified: Story = {
  args: { justify: "center" },
};
