import { Button, ComboboxPopover } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: ComboboxPopover.Target,
  argTypes: argTypesOf(ComboboxPopover.Target),
  args: { children: undefined },
  render: (args) => (
    <ComboboxPopover aria-label="Fruit" data={["Lemon", "Yuzu"]}>
      <ComboboxPopover.Target {...args}>
        {args.children ?? <Button variant="outline">Pick a fruit</Button>}
      </ComboboxPopover.Target>
    </ComboboxPopover>
  ),
} satisfies ComponentMeta<typeof ComboboxPopover.Target>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const target = () => screen.getByRole("combobox", { name: "Fruit" });

export const AnElement: Story = {
  args: { class: "own", onClick: fn() },
  play: async ({ args }) => {
    await expect(target()).toHaveClass("own");
    await userEvent.click(target());
    await drawnIn(await screen.findByRole("listbox"));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const AFunctionOfItsProps: Story = {
  args: { children: (props) => <Button {...props}>Fruit of the season</Button> },
  play: async () => {
    await expect(target()).toHaveTextContent("Fruit of the season");
    await userEvent.click(target());
    await drawnIn(await screen.findByRole("listbox"));
  },
};
