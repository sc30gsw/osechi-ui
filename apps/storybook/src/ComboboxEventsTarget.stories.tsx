import { Button, Combobox, InputBase } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.EventsTarget,
  argTypes: argTypesOf(Combobox.EventsTarget),
  args: { children: undefined },
  render: (args) => (
    <ComboboxScene
      closed
      target={
        <Combobox.DropdownTarget>
          <div>
            <Combobox.EventsTarget {...args}>
              {args.children ?? <InputBase aria-label="Fruit" w={240} />}
            </Combobox.EventsTarget>
          </div>
        </Combobox.DropdownTarget>
      }
    />
  ),
} satisfies ComponentMeta<typeof Combobox.EventsTarget>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const field = () => document.querySelector<HTMLElement>("input[aria-label=Fruit]");
const dropdown = () => screen.queryByTestId("dropdown");
const aWhile = () => new Promise((resolve) => setTimeout(resolve, 200));

export const AnElement: Story = {
  args: { class: "own", autocomplete: "country", withKeyboardNavigation: true },
  play: async () => {
    await expect(field()?.closest(".osechi-InputBase-root")).toHaveClass("own");
    await expect(field()).toHaveAttribute("autocomplete", "country");
    field()?.focus();
    await userEvent.keyboard("{ArrowDown}");
    await shownDropdown();
  },
};

export const WithoutTheKeys: Story = {
  args: { withKeyboardNavigation: false },
  play: async () => {
    field()?.focus();
    await userEvent.keyboard("{ArrowDown}");
    await aWhile();
    await expect(dropdown()).not.toBeVisible();
  },
};

export const AFunctionOfItsProps: Story = {
  args: { children: (props) => <InputBase {...props} aria-label="Fruit" w={240} /> },
  play: async () => {
    await expect(field()).toHaveAttribute("aria-haspopup", "listbox");
    field()?.focus();
    await userEvent.keyboard("{ArrowDown}");
    await shownDropdown();
  },
};

export const AsAnInput: Story = {
  args: { targetType: "input" },
  play: async () => {
    field()?.focus();
    await userEvent.keyboard(" ");
    await aWhile();
    await expect(dropdown()).not.toBeVisible();
  },
};

export const AsAButton: Story = {
  args: {
    targetType: "button",
    children: (props) => (
      <Button {...props} aria-label="Fruit">
        Fruit
      </Button>
    ),
  },
  play: async () => {
    screen.getByRole("combobox", { name: "Fruit" }).focus();
    await userEvent.keyboard(" ");
    await shownDropdown();
    await userEvent.keyboard(" ");
    await waitFor(() => expect(dropdown()).not.toBeVisible());
  },
};

export const WithAriaAttributes: Story = {
  args: { withAriaAttributes: true },
  play: async () => {
    await expect(field()).toHaveAttribute("aria-haspopup", "listbox");
  },
};

export const WithoutAriaAttributes: Story = {
  args: { withAriaAttributes: false },
  play: async () => {
    await expect(field()).not.toHaveAttribute("aria-haspopup");
  },
};

export const SaysWhetherItIsOpen: Story = {
  args: { withExpandedAttribute: true },
  play: async () => {
    await expect(field()).toHaveRole("combobox");
    await expect(field()).toHaveAttribute("aria-expanded", "false");
  },
};

export const LeavesOutWhetherItIsOpen: Story = {
  args: { withExpandedAttribute: false },
  play: async () => {
    await expect(field()).not.toHaveAttribute("aria-expanded");
  },
};
