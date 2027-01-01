import { Affix, type AffixProps, Button, Transition } from "@osechi/core";
import { createWindowScroll } from "@osechi/primitives";
import { argTypesOf } from "virtual:story-controls";
import type { within } from "storybook/test";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

/** The box has `contain: paint`, so an Affix rendered in place keeps to the sides of the box. Without such a box, or in a portal, it keeps to the sides of the window. */
const meta = {
  component: Affix,
  argTypes: argTypesOf(Affix),
  args: { withinPortal: false },
  render: (args: AffixProps) => (
    <div
      data-testid="window"
      style={{ contain: "paint", height: "9rem", padding: "1rem", border: "1px solid" }}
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
    top: Math.round(root.top - box.top - border) + 0,
    left: Math.round(root.left - box.left - border) + 0,
    bottom: Math.round(box.bottom - root.bottom - border) + 0,
    right: Math.round(box.right - root.right - border) + 0,
  };
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(gapsIn(canvas)).toMatchObject({ bottom: 0, right: 0 });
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
    await expect(gapsIn(canvas)).toMatchObject({ left: 0, right: 0 });
  },
};

export const WithSafeArea: Story = {
  args: { withSafeArea: true, position: { bottom: "md", right: "md" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("affix")).toHaveAttribute("data-with-safe-area");
    await expect(gapsIn(canvas)).toMatchObject({ bottom: 16, right: 16 });
  },
};

export const WithoutSafeArea: Story = {
  args: { withSafeArea: false, position: { bottom: "md", right: "md" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("affix")).not.toHaveAttribute("data-with-safe-area");
    await expect(gapsIn(canvas)).toMatchObject({ bottom: 16, right: 16 });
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

export const ComesInOnceThePageIsScrolled: Story = {
  args: { withinPortal: true, position: { bottom: 20, right: 20 } },
  render: (args) => {
    const [scroll, scrollTo] = createWindowScroll();
    return (
      <div style={{ height: "200vh" }}>
        Scroll down: a button comes in.
        <Affix {...args}>
          <Transition transition="slide-up" mounted={scroll().y > 0}>
            {(style) => (
              <Button style={style()} onClick={() => scrollTo({ y: 0 })}>
                Scroll to top
              </Button>
            )}
          </Transition>
        </Affix>
      </div>
    );
  },
  play: async () => {
    const button = () => screen.queryByRole("button", { name: "Scroll to top" });
    await expect(button()).toBeNull();
    window.scrollTo({ top: 200 });
    await drawnIn(await screen.findByRole("button", { name: "Scroll to top" }));
    await userEvent.click(screen.getByRole("button", { name: "Scroll to top" }));
    await waitFor(() => expect(window.scrollY).toBe(0));
    await waitFor(() => expect(button()).toBeNull());
  },
};
