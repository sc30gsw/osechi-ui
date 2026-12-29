import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.Options,
  argTypes: argTypesOf(Combobox.Options),
  args: { "aria-label": "Fruits", children: undefined },
  render: (args) => (
    <ComboboxScene
      before={
        <span id="heading" style={{ padding: "0 10px" }}>
          In season
        </span>
      }
      options={
        <Combobox.Options {...args}>
          {args.children ?? (
            <>
              <Combobox.Option value="Lemon">Lemon</Combobox.Option>
              <Combobox.Option value="Yuzu">Yuzu</Combobox.Option>
            </>
          )}
        </Combobox.Options>
      }
    />
  ),
} satisfies ComponentMeta<typeof Combobox.Options>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Named: Story = {
  play: async () => {
    await shownDropdown();
    await expect(screen.getByRole("listbox", { name: "Fruits" })).toBeVisible();
  },
};

export const NamedByAnElement: Story = {
  args: { labelledBy: "heading" },
  play: async () => {
    await shownDropdown();
    await expect(screen.getByRole("listbox", { name: "In season" })).toBeVisible();
  },
};
