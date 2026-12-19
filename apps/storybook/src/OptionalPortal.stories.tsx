import { OptionalPortal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { givingRefTheNode, inANodeOfItsOwn } from "#/story-plays.ts";

const meta = {
  component: OptionalPortal,
  argTypes: argTypesOf(OptionalPortal),
  args: { children: undefined },
  render: (args) => (
    <>
      <p data-testid="stand">Where it stands</p>
      <div id="story-optional-target" data-testid="optional-target" />
      <OptionalPortal {...args}>
        {args.children ?? <span data-testid="optional">Rendered in a portal, or in place</span>}
      </OptionalPortal>
    </>
  ),
} satisfies ComponentMeta<typeof OptionalPortal>;

export default meta;

type Story = ComponentStory<typeof meta>;

const optional = () => document.querySelector<HTMLElement>("[data-testid=optional]");

export const Configurator: Story = configuratorOf(meta);

export const InAPortal: Story = {
  args: { reuseTargetNode: true },
  play: async ({ canvas }) => {
    await waitFor(() => expect(optional()).not.toBeNull());
    await expect(canvas.queryByTestId("optional")).toBeNull();
    await expect(optional()?.parentElement).toHaveAttribute("data-osechi-shared-portal-node");
  },
};

export const InPlace: Story = {
  args: { withinPortal: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("optional")).toBeVisible();
  },
};

const own = inANodeOfItsOwn(optional);

export const InANodeOfItsOwn: Story = { ...own, play: own.play };

const givenTheNode = givingRefTheNode(optional);

export const GivingRefTheNode: Story = { ...givenTheNode, play: givenTheNode.play };

export const IntoAnElementBySelector: Story = {
  args: { target: "#story-optional-target", withinPortal: true },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByTestId("optional-target")).toContainElement(optional()));
  },
};
