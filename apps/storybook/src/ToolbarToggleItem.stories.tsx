import { Toolbar } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Toolbar.ToggleItem,
  argTypes: argTypesOf(Toolbar.ToggleItem),
  args: { value: "left", children: "Left", autoWidth: true },
  render: (args) => (
    <Toolbar aria-label="Text formatting">
      <Toolbar.ToggleGroup type="single" defaultValue="left" aria-label="Alignment">
        <Toolbar.ToggleItem {...args} />
        <Toolbar.ToggleItem value="right" autoWidth>
          Right
        </Toolbar.ToggleItem>
      </Toolbar.ToggleGroup>
    </Toolbar>
  ),
} satisfies ComponentMeta<typeof Toolbar.ToggleItem>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { disabled: false, onClick: fn() },
  play: async ({ args, canvas }) => {
    const left = canvas.getByRole("button", { name: "Left", pressed: true });
    await userEvent.click(left);
    await expect(args.onClick).toHaveBeenCalledOnce();
    await expect(left).toHaveAttribute("aria-pressed", "false");
  },
};

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyAutoWidth = everyValueOf(meta, "autoWidth", {
  args: { children: "To the left" },
  within: { padding: "0 4rem" },
});
export const EveryAutoWidth: Story = { ...everyAutoWidth, play: everyAutoWidth.play };
