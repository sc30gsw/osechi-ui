import { Tabs } from "@solix/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Tabs.Indicator,
  argTypes: argTypesOf(Tabs.Indicator),
  render: (args) => (
    <Tabs defaultValue="profile">
      <Tabs.List aria-label="Account">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="security">Security</Tabs.Tab>
        <Tabs.Indicator {...args} />
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
    </Tabs>
  ),
} satisfies ComponentMeta<typeof Tabs.Indicator>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const LiesOverTheSelectedTab: Story = {
  play: async ({ canvas, canvasElement }) => {
    const indicator = canvasElement.querySelector("[data-slot='indicator'], [role='presentation']");
    await userEvent.click(canvas.getByRole("tab", { name: "Security" }));
    await waitFor(() => {
      const over = indicator?.getBoundingClientRect();
      const tab = canvas.getByRole("tab", { name: "Security" }).getBoundingClientRect();
      const apart = [
        (over?.left ?? 0) - tab.left,
        (over?.width ?? 0) - tab.width,
        (over?.height ?? 0) - tab.height,
      ].map((distance) => Math.abs(Math.round(distance)));
      return expect(apart).toEqual([0, 0, 0]);
    });
  },
};
