import { Tabs } from "@osechi/core";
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
    const indicator = canvasElement.querySelector<HTMLElement>("[role='presentation']");
    await expect(indicator).not.toBeNull();
    await userEvent.click(canvas.getByRole("tab", { name: "Security" }));
    await waitFor(() => {
      const over = (indicator as HTMLElement).getBoundingClientRect();
      const tab = canvas.getByRole("tab", { name: "Security" }).getBoundingClientRect();
      const apart = [
        over.left - tab.left,
        over.top - tab.top,
        over.width - tab.width,
        over.height - tab.height,
      ].map((distance) => Math.abs(Math.round(distance)));
      return expect(apart).toEqual([0, 0, 0, 0]);
    });
  },
};

const transparent = "rgba(0, 0, 0, 0)";

export const LeavesTheLineToTheIndicator: Story = {
  play: async ({ canvas }) => {
    const tab = canvas.getByRole("tab", { name: "Profile" });
    await waitFor(() => expect(tab).toHaveAttribute("data-indicated"));
    await expect(getComputedStyle(tab).borderBlockEndColor).toBe(transparent);
  },
};

export const KeepsTheTabTheSameSize: Story = {
  render: (args) => (
    <Tabs defaultValue="profile" orientation="vertical">
      <Tabs.List aria-label="Account">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="security">Security</Tabs.Tab>
        <Tabs.Indicator {...args} />
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const tab = canvas.getByRole("tab", { name: "Profile" });
    await waitFor(() => expect(tab).toHaveAttribute("data-indicated"));
    const other = getComputedStyle(canvas.getByRole("tab", { name: "Security" }));
    await expect(getComputedStyle(tab).borderInlineStartColor).toBe(transparent);
    await expect(getComputedStyle(tab).borderInlineStartWidth).toBe(other.borderInlineStartWidth);
    await expect(getComputedStyle(tab).paddingInlineStart).toBe(other.paddingInlineStart);
  },
};
