import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.Dropdown,
  argTypes: argTypesOf(Combobox.Dropdown),
  args: { children: undefined },
  render: (args) => (
    <ComboboxScene
      whole={
        <Combobox.Dropdown {...args} data-testid="dropdown">
          {args.children ?? (
            <Combobox.Options aria-label="Fruits">
              <Combobox.Option value="Lemon">Lemon</Combobox.Option>
              <Combobox.Option value="Yuzu">Yuzu</Combobox.Option>
            </Combobox.Options>
          )}
        </Combobox.Dropdown>
      }
    />
  ),
} satisfies ComponentMeta<typeof Combobox.Dropdown>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Shown: Story = {
  args: { hidden: false },
  play: async () => {
    await expect(await shownDropdown()).toHaveTextContent("LemonYuzu");
  },
};

export const Hidden: Story = {
  args: { hidden: true },
  play: async () => {
    const dropdown = await screen.findByTestId("dropdown");
    await expect(getComputedStyle(dropdown).display).toBe("none");
  },
};

export const WithItsOwnPadding: Story = {
  args: { p: "xl" },
  play: async () => {
    await expect(getComputedStyle(await shownDropdown()).paddingTop).toBe("32px");
  },
};
