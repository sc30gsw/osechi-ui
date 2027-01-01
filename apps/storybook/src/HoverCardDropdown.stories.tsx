import { HoverCard } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { HoverCardScene, opener, shownCard } from "#/hover-card-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: HoverCard.Dropdown,
  argTypes: argTypesOf(HoverCard.Dropdown),
  render: (args) => (
    <HoverCardScene
      card={{ initiallyOpened: true }}
      dropdown={
        <HoverCard.Dropdown data-testid="dropdown" {...args}>
          Designs the calendar
        </HoverCard.Dropdown>
      }
    />
  ),
} satisfies ComponentMeta<typeof HoverCard.Dropdown>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const NamedByItsTarget: Story = {
  play: async () => {
    const found = await shownCard();
    await expect(found).toHaveRole("dialog");
    await expect(found).toHaveAccessibleName(opener);
  },
};

export const WithItsOwnPadding: Story = {
  args: { p: "xl" },
  play: async () => {
    await expect(getComputedStyle(await shownCard()).paddingTop).toBe("32px");
  },
};

export const Narrow: Story = {
  args: { w: 120 },
  play: async () => {
    await expect(getComputedStyle(await shownCard()).width).toBe("120px");
  },
};
