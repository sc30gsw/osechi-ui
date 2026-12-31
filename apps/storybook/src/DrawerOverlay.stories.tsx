import { Drawer } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterOpening, overlayOf } from "#/modal-plays.ts";
import { DrawerScene } from "#/drawer-scene.tsx";

const meta = {
  component: Drawer.Overlay,
  argTypes: argTypesOf(Drawer.Overlay),
  render: (args) => <DrawerScene overlay={args} />,
} satisfies ComponentMeta<typeof Drawer.Overlay>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: afterOpening(async (dialog) => {
    await expect(dialog.parentElement?.querySelector("[data-slot=dialog-backdrop]")).not.toBeNull();
  }),
};

const styleOf = (dialog: HTMLElement) => {
  const overlay = overlayOf(dialog);
  if (overlay === null) throw new Error("the Drawer drew no overlay");
  return getComputedStyle(overlay);
};

export const FadedRedAndBlurred: Story = {
  args: { color: "rgb(255, 0, 0)", backgroundOpacity: 0.3, blur: 4, radius: "md", zIndex: 300 },
  play: afterOpening(async (dialog) => {
    await expect(styleOf(dialog).getPropertyValue("--overlay-opacity")).toBe("0.3");
    await expect(styleOf(dialog).backdropFilter).toBe("blur(4px)");
  }),
};

export const GradientWithCentredChildren: Story = {
  args: { gradient: "linear-gradient(red, blue)", center: true, children: "Saving" },
  play: afterOpening(async (dialog) => {
    await expect(styleOf(dialog).backgroundImage).toContain("linear-gradient");
    await expect(overlayOf(dialog)).toHaveTextContent("Saving");
    await expect(overlayOf(dialog)).toHaveAttribute("data-center");
  }),
};

export const ChildrenAtTheTop: Story = {
  args: { center: false, children: "Saving", gradient: "linear-gradient(white, white)" },
  play: afterOpening(async (dialog) => {
    await expect(overlayOf(dialog)).not.toHaveAttribute("data-center");
  }),
};

export const WithATimingOfItsOwn: Story = {
  args: { transitionProps: { duration: 50 } },
  play: afterOpening(async (dialog) => {
    await expect(styleOf(dialog).transitionDuration).toBe("0.05s");
    await expect(getComputedStyle(dialog).transitionDuration).toBe("0.25s");
  }),
};
