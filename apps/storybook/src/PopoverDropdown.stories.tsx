import { Button, Popover } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Popover.Dropdown,
  argTypes: argTypesOf(Popover.Dropdown),
  render: (args) => (
    <div style={{ padding: "5rem", "text-align": "center" }}>
      <Popover defaultOpened>
        <Popover.Target>
          <Button>Show details</Button>
        </Popover.Target>
        <Popover.Dropdown {...args}>Ships in two days</Popover.Dropdown>
      </Popover>
    </div>
  ),
} satisfies ComponentMeta<typeof Popover.Dropdown>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async () => {
    await expect(await screen.findByRole("dialog", { name: "Show details" })).toHaveTextContent(
      "Ships in two days",
    );
  },
};

export const WithItsOwnPadding: Story = {
  args: { p: "xl" },
  play: async () => {
    const dialog = await screen.findByRole("dialog");
    await expect(getComputedStyle(dialog).paddingTop).toBe("32px");
  },
};
