import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.Header,
  argTypes: argTypesOf(Combobox.Header),
  args: { children: "Fruits in season" },
  render: (args) => <ComboboxScene before={<Combobox.Header {...args} />} />,
} satisfies ComponentMeta<typeof Combobox.Header>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const WithText: Story = {
  play: async () => {
    await expect((await shownDropdown()).firstElementChild).toHaveTextContent("Fruits in season");
    await expect(screen.getByText("Fruits in season")).toBeVisible();
  },
};
