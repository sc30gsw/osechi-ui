import { OptionalPortal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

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

export const Configurator: Story = configuratorOf(meta);

export const InAPortal: Story = {
  args: { reuseTargetNode: true },
  play: async ({ canvas }) => {
    await waitFor(() => expect(document.querySelector("[data-testid=optional]")).not.toBeNull());
    await expect(canvas.queryByTestId("optional")).toBeNull();
    await expect(document.querySelector("[data-testid=optional]")?.parentElement).toHaveAttribute(
      "data-osechi-shared-portal-node",
    );
  },
};

export const InPlace: Story = {
  args: { withinPortal: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("optional")).toBeVisible();
  },
};

export const InANodeOfItsOwn: Story = {
  args: {
    reuseTargetNode: false,
    class: "first second",
    id: "story-own-node",
    style: "margin: 4px",
  },
  play: async () => {
    await waitFor(() => expect(document.querySelector("[data-testid=optional]")).not.toBeNull());
    const node = document.querySelector("[data-testid=optional]")?.parentElement;
    await expect(node).not.toHaveAttribute("data-osechi-shared-portal-node");
    await expect(node).toHaveAttribute("id", "story-own-node");
    await expect(node).toHaveClass("first", "second");
    await expect((node as HTMLElement).style.margin).toBe("4px");
  },
};

export const GivingRefTheNode: Story = {
  args: { reuseTargetNode: false, ref: fn() },
  play: async ({ args }) => {
    await waitFor(() => expect(args.ref).toHaveBeenCalledOnce());
    await expect(args.ref).toHaveBeenCalledWith(
      document.querySelector("[data-testid=optional]")?.parentElement,
    );
  },
};

export const IntoAnElementBySelector: Story = {
  args: { target: "#story-optional-target", withinPortal: true },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByTestId("optional-target")).toContainElement(
        document.querySelector<HTMLElement>("[data-testid=optional]"),
      ),
    );
  },
};
