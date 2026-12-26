import { Affix, type AffixProps, Button } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import type { within } from "storybook/test";
import { expect, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

/** `contain: paint` makes the box stand in for the window, so that each story shows its own corners. Without such a box an Affix keeps to the sides of the window. */
const meta = {
  component: Affix,
  argTypes: argTypesOf(Affix),
  args: { withinPortal: false },
  render: (args: AffixProps) => (
    <div
      data-testid="window"
      style={{ contain: "paint", height: "12rem", padding: "1rem", border: "1px solid" }}
    >
      Your orders
      <Affix {...args} data-testid="affix">
        {args.children ?? <Button>Ask us</Button>}
      </Affix>
    </div>
  ),
} satisfies ComponentMeta<typeof Affix>;

export default meta;

type Story = ComponentStory<typeof meta>;
type Canvas = Pick<ReturnType<typeof within>, "getByTestId">;

function gapsIn(canvas: Canvas) {
  const root = canvas.getByTestId("affix").getBoundingClientRect();
  const around = canvas.getByTestId("window");
  const box = around.getBoundingClientRect();
  const border = around.clientLeft;
  return {
    top: Math.round(root.top - box.top - border),
    left: Math.round(root.left - box.left - border),
    bottom: Math.round(box.bottom - root.bottom - border),
    right: Math.round(box.right - root.right - border),
  };
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const { bottom, right } = gapsIn(canvas);
    await expect(bottom).toBeCloseTo(0);
    await expect(right).toBeCloseTo(0);
    await expect(getComputedStyle(canvas.getByTestId("affix")).zIndex).toBe("200");
  },
};

export const Position: Story = {
  args: { position: { top: 20, left: "2rem" } },
  play: async ({ canvas }) => {
    await expect(gapsIn(canvas)).toMatchObject({ top: 20, left: 32 });
  },
};

export const PositionFromTheSpacingScale: Story = {
  args: { position: { bottom: "md", right: "md" } },
  play: async ({ canvas }) => {
    await expect(gapsIn(canvas)).toMatchObject({ bottom: 16, right: 16 });
  },
};

export const StretchedBetweenTwoSides: Story = {
  args: { position: { bottom: 0, left: 0, right: 0 }, bg: "var(--osechi-color-surface)", p: "xs" },
  play: async ({ canvas }) => {
    const { left, right } = gapsIn(canvas);
    await expect(left).toBeCloseTo(0);
    await expect(right).toBeCloseTo(0);
  },
};

export const ZIndex: Story = {
  args: { zIndex: 10 },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("affix")).zIndex).toBe("10");
  },
};

export const InAPortal: Story = {
  args: {
    withinPortal: true,
    portalProps: { reuseTargetNode: false, id: "story-affix-portal" },
    position: { bottom: 20, right: 20 },
  },
  play: async ({ canvas }) => {
    const portal = () => document.querySelector<HTMLElement>("#story-affix-portal");
    await waitFor(() => expect(portal()).not.toBeNull());
    await expect(canvas.getByTestId("window").textContent).toBe("Your orders");
    const root = portal()?.querySelector("[data-testid=affix]")?.getBoundingClientRect();
    await expect(document.documentElement.clientHeight - (root?.bottom ?? 0)).toBeCloseTo(20);
  },
};
