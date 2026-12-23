import { LoadingOverlay, type LoadingOverlayProps, TextInput } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: LoadingOverlay,
  argTypes: argTypesOf(LoadingOverlay),
  args: { visible: true },
  render: (args: LoadingOverlayProps) => (
    <div style={{ position: "relative", padding: "1rem", "max-width": "24rem" }}>
      <TextInput label="Your name" />
      <LoadingOverlay {...args} data-testid="loading-overlay" />
    </div>
  ),
} satisfies ComponentMeta<typeof LoadingOverlay>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status", { name: "Loading" })).toBeVisible();
    await expect(getComputedStyle(canvas.getByTestId("loading-overlay")).zIndex).toBe("400");
  },
};

export const Hidden: Story = {
  args: { visible: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId("loading-overlay")).toBeNull();
  },
};

export const LoaderProps: Story = {
  args: { loaderProps: { type: "bars", color: "teal", size: "lg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status", { name: "Loading" })).toHaveAttribute(
      "data-type",
      "bars",
    );
  },
};

export const OwnContent: Story = {
  args: { loaderProps: { children: "Saving your profile" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status", { name: "Loading" })).toHaveTextContent(
      "Saving your profile",
    );
  },
};

export const OverlayProps: Story = {
  args: { overlayProps: { blur: 2, radius: "md", backgroundOpacity: 0.4 } },
  play: async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector(".osechi-Overlay-root");
    await expect(overlay).not.toBeNull();
    await expect(overlay ? getComputedStyle(overlay).backdropFilter : "").toBe("blur(2px)");
  },
};

export const EveryVisible: Story = {
  ...everyValueOf(meta, "visible"),
  play: everyValueOf(meta, "visible").play,
};
