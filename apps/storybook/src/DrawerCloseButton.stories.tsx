import { Drawer } from "@osechi/core";
import { merge } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { dialogAfterOpening, onPage } from "#/modal-plays.ts";
import { drawnIn } from "#/popover-plays.ts";
import { DrawerScene } from "#/drawer-scene.tsx";

const meta = {
  component: Drawer.CloseButton,
  argTypes: argTypesOf(Drawer.CloseButton),
  args: { "aria-label": "Close settings" },
  render: (args) => <DrawerScene root={{ keepMounted: true }} closeButton={args} />,
} satisfies ComponentMeta<typeof Drawer.CloseButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

const closeButtonOf = async (canvas: ReturnType<typeof within>, name = "Close settings") =>
  within(await dialogAfterOpening(canvas)).getByRole("button", { name });

export const Configurator: Story = configuratorOf(meta);

export const ClosesTheDrawer: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    const close = await closeButtonOf(canvas);
    await userEvent.click(close);
    await waitFor(() => expect(onPage().queryByRole("dialog")).toBeNull());
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const close = await closeButtonOf(canvas);
    await expect(close).toBeDisabled();
    await drawnIn(await onPage().findByRole("dialog", { name: "Settings" }));
  },
};

export const Subtle: Story = {
  args: { variant: "subtle" },
  play: async ({ canvas }) => {
    await expect(await closeButtonOf(canvas)).toHaveAttribute("data-variant", "subtle");
  },
};

export const Transparent: Story = {
  args: { variant: "transparent" },
  play: async ({ canvas }) => {
    await expect(await closeButtonOf(canvas)).toHaveAttribute("data-variant", "transparent");
  },
};

export const LargeWithARadiusAndAnIconSize: Story = {
  args: { size: "lg", radius: "xs", iconSize: 20 },
  play: async ({ canvas }) => {
    await expect(await closeButtonOf(canvas)).toHaveAttribute("data-size", "lg");
  },
};

export const WithAnIconAndChildren: Story = {
  args: {
    "aria-label": "Dismiss settings",
    children: "Dismiss",
  },
  render: (args) => meta.render(merge(args, { icon: <span data-testid="given-icon" /> })),
  play: async ({ canvas }) => {
    const close = await closeButtonOf(canvas, "Dismiss settings");
    await expect(close).toHaveTextContent("Dismiss");
    await expect(within(close).getByTestId("given-icon")).toBeInTheDocument();
  },
};
