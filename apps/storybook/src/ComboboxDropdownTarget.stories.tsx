import { Combobox, InputBase } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen, waitFor } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.DropdownTarget,
  argTypes: argTypesOf(Combobox.DropdownTarget),
  args: { children: undefined },
  render: (args) => (
    <ComboboxScene
      target={
        <Combobox.DropdownTarget {...args}>
          {args.children ?? (
            <div style={{ width: "20rem" }} data-testid="around">
              <Combobox.EventsTarget>
                <InputBase aria-label="Fruit" w={160} />
              </Combobox.EventsTarget>
            </div>
          )}
        </Combobox.DropdownTarget>
      }
    />
  ),
} satisfies ComponentMeta<typeof Combobox.DropdownTarget>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

async function isAsWideAs(around: HTMLElement): Promise<void> {
  const dropdown = await shownDropdown();
  await waitFor(() =>
    expect(Math.round(dropdown.getBoundingClientRect().width)).toBe(
      Math.round(around.getBoundingClientRect().width),
    ),
  );
}

export const AnElement: Story = {
  args: { class: "own" },
  play: async () => {
    await expect(screen.getByTestId("around")).toHaveClass("own");
    await isAsWideAs(screen.getByTestId("around"));
  },
};

export const AFunctionOfItsProps: Story = {
  args: {
    children: (props) => (
      <div {...props} data-testid="around">
        <Combobox.EventsTarget>
          <InputBase aria-label="Fruit" w={160} />
        </Combobox.EventsTarget>
      </div>
    ),
  },
  play: async () => {
    await isAsWideAs(screen.getByTestId("around"));
  },
};
