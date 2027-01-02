import { Button, Popover, type PopoverGroupProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Popover.Group,
  argTypes: argTypesOf(Popover.Group),
  render: (args: PopoverGroupProps) => (
    <div style={{ display: "flex", gap: "0.5rem", padding: "1rem 1rem 8rem" }}>
      <Popover.Group {...args}>
        <Popover closeOnClickOutside={false}>
          <Popover.Target>
            <Button>Font</Button>
          </Popover.Target>
          <Popover.Dropdown>Serif or sans serif</Popover.Dropdown>
        </Popover>
        <Popover closeOnClickOutside={false}>
          <Popover.Target>
            <Button>Colour</Button>
          </Popover.Target>
          <Popover.Dropdown>Black or red</Popover.Dropdown>
        </Popover>
      </Popover.Group>
    </div>
  ),
} satisfies ComponentMeta<typeof Popover.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const opens = async (target: string, says: string) => {
  await userEvent.click(screen.getByRole("button", { name: target }));
  await drawnIn(await screen.findByText(says, { selector: "div" }));
};

export const OpeningOneClosesTheOther: Story = {
  play: async () => {
    await opens("Font", "Serif or sans serif");
    await opens("Colour", "Black or red");
    await waitFor(() => expect(screen.queryByText("Serif or sans serif")).toBeNull());
    await expect(screen.getByRole("button", { name: "Font" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  },
};
