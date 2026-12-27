import { type FloatingPosition, Paper, Tooltip, type TooltipFloatingProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const label = "Drop the files here";

const meta = {
  component: Tooltip.Floating,
  argTypes: argTypesOf(Tooltip.Floating),
  args: { children: undefined, label },
  render: (args: TooltipFloatingProps) => (
    <div style={{ padding: "6rem" }}>
      <Tooltip.Floating {...args}>
        {args.children ?? (
          <Paper data-testid="area" p="xl" withBorder>
            Your files
          </Paper>
        )}
      </Tooltip.Floating>
    </div>
  ),
} satisfies ComponentMeta<typeof Tooltip.Floating>;

export default meta;

type Story = ComponentStory<typeof meta>;

const area = () => screen.getByTestId("area");

const tooltip = () => {
  const found = document.querySelector<HTMLElement>(".osechi-TooltipFloating-root");
  if (found === null) throw new Error("The story has no floating tooltip.");
  return found;
};

const isShown = (is = true) =>
  waitFor(() => expect(tooltip().matches(":popover-open")).toBe(is), { timeout: 3000 });

function pointAt(): { readonly x: number; readonly y: number } {
  const { left, top, width, height } = area().getBoundingClientRect();
  return { x: Math.round(left + width / 2), y: Math.round(top + height / 2) };
}

async function pointsAtTheArea(): Promise<HTMLElement> {
  const { x, y } = pointAt();
  await userEvent.pointer({ target: area(), coords: { clientX: x, clientY: y } });
  await isShown();
  return tooltip();
}

export const Configurator: Story = configuratorOf(meta);

export const FollowsThePointer: Story = {
  play: async () => {
    const { x } = pointAt();
    await expect((await pointsAtTheArea()).getBoundingClientRect().left).toBe(x + 10);
    await userEvent.pointer({ target: area(), coords: { clientX: x + 30, clientY: pointAt().y } });
    await waitFor(() => expect(tooltip().getBoundingClientRect().left).toBe(x + 40));
    await userEvent.unhover(area());
    await isShown(false);
  },
};

export const HidesOnEscape: Story = {
  play: async () => {
    await pointsAtTheArea();
    await userEvent.keyboard("{Escape}");
    await isShown(false);
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async () => {
    await userEvent.hover(area());
    await expect(tooltip()).not.toBeVisible();
  },
};

export const OpenAtFirst: Story = {
  args: { defaultOpened: true },
  play: async () => {
    await isShown();
  },
};

export const InAColour: Story = {
  args: { autoContrast: true, color: "#ffec99", radius: "sm", zIndex: 20 },
  play: async () => {
    const style = getComputedStyle(await pointsAtTheArea());
    await expect(style.backgroundColor).toBe("rgb(255, 236, 153)");
    await expect(style.color).not.toBe("rgb(255, 255, 255)");
    await expect(style.borderTopLeftRadius).toBe("4px");
    await expect(style.zIndex).toBe("20");
  },
};

export const OnSeveralLines: Story = {
  args: {
    label: "Drop the files here to send them to everyone who reads this page",
    multiline: true,
    w: 180,
  },
  play: async () => {
    await expect((await pointsAtTheArea()).offsetWidth).toBe(180);
  },
};

export const InAPortal: Story = {
  args: { portalProps: { reuseTargetNode: false }, withinPortal: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await pointsAtTheArea())).toBe(false);
  },
};

export const InPlace: Story = {
  args: { withinPortal: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await pointsAtTheArea())).toBe(true);
  },
};

type Side = "top" | "right" | "bottom" | "left";

function placedAt(position: FloatingPosition): Story {
  const [side] = position.split("-") as [Side];
  return {
    tags: ["play-fn"],
    args: { offset: 20, position },
    play: async () => {
      const { x, y } = pointAt();
      const { left, right, top, bottom } = (await pointsAtTheArea()).getBoundingClientRect();
      const away = { top: y - bottom, right: left - x, bottom: top - y, left: x - right };
      await expect(Math.round(away[side])).toBeGreaterThanOrEqual(19);
      await expect(Math.round(away[side])).toBeLessThanOrEqual(21);
    },
  };
}

export const AtTop: Story = { ...placedAt("top"), play: placedAt("top").play };
export const AtTopStart: Story = { ...placedAt("top-start"), play: placedAt("top-start").play };
export const AtTopEnd: Story = { ...placedAt("top-end"), play: placedAt("top-end").play };
export const AtRight: Story = { ...placedAt("right"), play: placedAt("right").play };
export const AtRightStart: Story = {
  ...placedAt("right-start"),
  play: placedAt("right-start").play,
};
export const AtRightEnd: Story = { ...placedAt("right-end"), play: placedAt("right-end").play };
export const AtBottom: Story = { ...placedAt("bottom"), play: placedAt("bottom").play };
export const AtBottomStart: Story = {
  ...placedAt("bottom-start"),
  play: placedAt("bottom-start").play,
};
export const AtBottomEnd: Story = { ...placedAt("bottom-end"), play: placedAt("bottom-end").play };
export const AtLeft: Story = { ...placedAt("left"), play: placedAt("left").play };
export const AtLeftStart: Story = { ...placedAt("left-start"), play: placedAt("left-start").play };
export const AtLeftEnd: Story = { ...placedAt("left-end"), play: placedAt("left-end").play };
