import { Drawer } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterOpening } from "#/modal-plays.ts";
import { DrawerScene } from "#/drawer-scene.tsx";

const meta = {
  component: Drawer.Content,
  argTypes: argTypesOf(Drawer.Content),
  render: (args) => <DrawerScene content={args} />,
} satisfies ComponentMeta<typeof Drawer.Content>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: afterOpening(async (dialog) => {
    await expect(dialog).toHaveAttribute("aria-modal", "true");
  }),
};

export const WithItsOwnCornersShadowAndTransition: Story = {
  args: {
    radius: 4,
    shadow: "0 0 0 3px rgb(255, 0, 0)",
    transitionProps: { transition: "scale", duration: 50 },
  },
  play: afterOpening(async (dialog) => {
    const style = getComputedStyle(dialog);
    await expect(style.borderTopLeftRadius).toBe("4px");
    await expect(style.boxShadow).toContain("0px 0px 0px 3px");
    await expect(style.transitionDuration).toBe("0.05s");
  }),
};
