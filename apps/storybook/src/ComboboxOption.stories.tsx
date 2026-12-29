import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.Option,
  argTypes: argTypesOf(Combobox.Option),
  args: { value: "lemon", children: "Lemon" },
  render: (args) => (
    <ComboboxScene
      options={
        <Combobox.Options aria-label="Fruits">
          <Combobox.Option {...args} />
          <Combobox.Option value="Yuzu">Yuzu</Combobox.Option>
        </Combobox.Options>
      }
    />
  ),
} satisfies ComponentMeta<typeof Combobox.Option>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const lemon = () => screen.getByRole("option", { name: "Lemon" });

export const Pressed: Story = {
  args: { disabled: false, onClick: fn() },
  play: async ({ args }) => {
    await shownDropdown();
    await userEvent.click(lemon());
    await expect(args.onClick).toHaveBeenCalledOnce();
    await expect(lemon()).not.toHaveAttribute("aria-disabled");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async () => {
    await shownDropdown();
    await expect(lemon()).toHaveAttribute("aria-disabled", "true");
  },
};

export const Active: Story = {
  args: { active: true },
  play: async () => {
    await shownDropdown();
    await expect(lemon()).toHaveAttribute("data-combobox-active");
  },
};

export const NotActive: Story = {
  args: { active: false },
  play: async () => {
    await shownDropdown();
    await expect(lemon()).not.toHaveAttribute("data-combobox-active");
  },
};

export const Selected: Story = {
  args: { selected: true },
  play: async () => {
    await shownDropdown();
    await expect(lemon()).toHaveAttribute("data-combobox-selected");
  },
};

export const NotSelected: Story = {
  args: { selected: false },
  play: async () => {
    await shownDropdown();
    await expect(lemon()).not.toHaveAttribute("data-combobox-selected");
  },
};
