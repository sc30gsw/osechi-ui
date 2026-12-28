import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.Footer,
  argTypes: argTypesOf(Combobox.Footer),
  args: { children: "Prices change every day" },
  render: (args) => <ComboboxScene after={<Combobox.Footer {...args} />} />,
} satisfies ComponentMeta<typeof Combobox.Footer>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const WithText: Story = {
  play: async () => {
    await expect((await shownDropdown()).lastElementChild).toHaveTextContent(
      "Prices change every day",
    );
    await expect(screen.getByText("Prices change every day")).toBeVisible();
  },
};
