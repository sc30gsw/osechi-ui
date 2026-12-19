import { Tabs, type TabsProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

function inAccountTabs(
  tabs: Pick<TabsProps, "defaultValue" | "keepMounted">,
): ComponentMeta<typeof Tabs.Panel>["render"] {
  return (args) => (
    <Tabs {...tabs}>
      <Tabs.List aria-label="Account">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="security">Security</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel {...args} />
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
    </Tabs>
  );
}

const meta = {
  component: Tabs.Panel,
  argTypes: argTypesOf(Tabs.Panel),
  args: { value: "profile", children: "Profile panel" },
  render: inAccountTabs({ defaultValue: "profile" }),
} satisfies ComponentMeta<typeof Tabs.Panel>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Selected: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("tabpanel", { name: "Profile" })).toHaveTextContent(
      "Profile panel",
    );
  },
};

export const KeptMountedWhileHidden: Story = {
  args: { keepMounted: true },
  render: inAccountTabs({ defaultValue: "security", keepMounted: false }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Profile panel")).not.toBeVisible();
  },
};

export const UnmountedWhileHidden: Story = {
  args: { keepMounted: false },
  render: inAccountTabs({ defaultValue: "security", keepMounted: false }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("tabpanel", { name: "Security" })).toBeVisible();
    await expect(canvas.queryByText("Profile panel")).toBeNull();
    await userEvent.click(canvas.getByRole("tab", { name: "Profile" }));
    await expect(canvas.getByText("Profile panel")).toBeVisible();
  },
};
