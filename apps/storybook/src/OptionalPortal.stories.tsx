import { OptionalPortal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: OptionalPortal,
  argTypes: argTypesOf(OptionalPortal),
  args: { children: <span data-testid="optional">Rendered in a portal, or in place</span> },
  render: (args) => (
    <>
      <p data-testid="stand">Where it stands</p>
      <OptionalPortal {...args} />
    </>
  ),
} satisfies ComponentMeta<typeof OptionalPortal>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const InAPortal: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(document.querySelector("[data-testid=optional]")).not.toBeNull());
    await expect(canvas.queryByTestId("optional")).toBeNull();
  },
};

export const InPlace: Story = {
  args: { withinPortal: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("optional")).toBeVisible();
  },
};

export const InANodeOfItsOwn: Story = {
  args: { reuseTargetNode: false, class: "first second" },
  play: async () => {
    await waitFor(() => expect(document.querySelector("[data-testid=optional]")).not.toBeNull());
    const node = document.querySelector("[data-testid=optional]")?.parentElement;
    await expect(node).not.toHaveAttribute("data-osechi-shared-portal-node");
    await expect(node).toHaveClass("first", "second");
  },
};
