import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.Group,
  argTypes: argTypesOf(Combobox.Group),
  args: { label: "Citrus", children: undefined },
  render: (args) => (
    <ComboboxScene
      options={
        <Combobox.Options aria-label="Fruits">
          <Combobox.Group {...args}>
            {args.children ?? (
              <>
                <Combobox.Option value="Lemon">Lemon</Combobox.Option>
                <Combobox.Option value="Yuzu">Yuzu</Combobox.Option>
              </>
            )}
          </Combobox.Group>
        </Combobox.Options>
      }
    />
  ),
} satisfies ComponentMeta<typeof Combobox.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Labelled: Story = {
  play: async () => {
    await shownDropdown();
    await expect(screen.getByRole("group", { name: "Citrus" })).toHaveTextContent("LemonYuzu");
  },
};

export const WithoutALabel: Story = {
  args: { label: undefined, "aria-label": "Sour" },
  play: async () => {
    await shownDropdown();
    await expect(screen.queryByText("Citrus")).toBeNull();
    await expect(screen.getByRole("group", { name: "Sour" })).toBeVisible();
  },
};
