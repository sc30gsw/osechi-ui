import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.Empty,
  argTypes: argTypesOf(Combobox.Empty),
  args: { children: "No fruit has that name" },
  render: (args) => <ComboboxScene options={<Combobox.Empty {...args} />} />,
} satisfies ComponentMeta<typeof Combobox.Empty>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const WithText: Story = {
  play: async () => {
    await shownDropdown();
    await expect(screen.getByText("No fruit has that name")).toBeVisible();
  },
};
