import { Button, VisuallyHidden } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: VisuallyHidden,
  argTypes: argTypesOf(VisuallyHidden),
  args: { children: "Like post" },
  render: (args) => (
    <Button variant="default">
      <span aria-hidden="true">♥</span>
      <VisuallyHidden {...args} />
    </Button>
  ),
} satisfies ComponentMeta<typeof VisuallyHidden>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const NamesAnIconButton: Story = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Like post" });
    await expect(button).toBeVisible();
    await expect(canvas.getByText("Like post").getBoundingClientRect().width).toBe(1);
  },
};

export const Unstyled: Story = { args: { unstyled: true } };
