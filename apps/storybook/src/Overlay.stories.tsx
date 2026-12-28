import { Overlay, type OverlayProps } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: Overlay,
  argTypes: argTypesOf(Overlay),
  args: {},
  render: (args: OverlayProps) => (
    <div style={{ position: "relative", height: "8rem", background: "white" }}>
      <Overlay {...args} data-testid="overlay" />
    </div>
  ),
} satisfies ComponentMeta<typeof Overlay>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const overlay = canvas.getByTestId("overlay");
    await expect(overlay).not.toHaveAttribute("data-fixed");
    await expect(overlay).not.toHaveAttribute("data-center");
    await expect(getComputedStyle(overlay).position).toBe("absolute");
  },
};

export const FadedRed: Story = {
  args: { color: "rgb(255, 0, 0)", backgroundOpacity: 0.3 },
  play: async ({ canvas }) => {
    const style = getComputedStyle(canvas.getByTestId("overlay"));
    await expect(style.getPropertyValue("--overlay-color")).toBe("rgb(255, 0, 0)");
    await expect(style.getPropertyValue("--overlay-opacity")).toBe("0.3");
  },
};

export const Blurred: Story = {
  args: { blur: 4 },
  play: async ({ canvas }) => {
    await expect(
      getComputedStyle(canvas.getByTestId("overlay")).getPropertyValue("--overlay-filter"),
    ).toBe("blur(calc(0.25rem * 1))");
  },
};

export const Gradient: Story = {
  args: { gradient: "linear-gradient(red, blue)" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("overlay")).backgroundImage).toContain(
      "linear-gradient",
    );
  },
};

export const Rounded: Story = {
  args: { radius: "10px" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("overlay")).borderTopLeftRadius).toBe("10px");
  },
};

export const Centered: Story = {
  args: { center: true },
  render: (args) =>
    positioned(
      <Overlay {...args} data-testid="overlay">
        <span style={{ color: "white" }}>Shown in the middle</span>
      </Overlay>,
    ),
  play: async ({ canvas }) => {
    const overlay = canvas.getByTestId("overlay");
    await expect(overlay).toHaveTextContent("Shown in the middle");
    await expect(overlay).toHaveAttribute("data-center");
    await expect(getComputedStyle(overlay).display).toBe("flex");
  },
};

const positioned = (overlay: JSX.Element) => (
  <div style={{ position: "relative", height: "8rem", background: "white" }}>{overlay}</div>
);

export const AsSection: Story = {
  render: () => positioned(<Overlay component="section" data-testid="overlay" />),
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("overlay").tagName).toBe("SECTION");
  },
};

export const RenderedAsALink: Story = {
  render: () =>
    positioned(
      <Overlay
        data-testid="overlay"
        renderRoot={(root) => <a href="#rendered-as-a-link" aria-label="Dimmed area" {...root} />}
      />,
    ),
  play: async ({ canvas }) => {
    const overlay = canvas.getByTestId("overlay");
    await expect(overlay.tagName).toBe("A");
    await expect(overlay).toHaveAttribute("href", "#rendered-as-a-link");
  },
};

export const Fixed: Story = {
  args: { fixed: true, zIndex: 0 },
  play: async ({ canvas }) => {
    const overlay = canvas.getByTestId("overlay");
    await expect(overlay).toHaveAttribute("data-fixed");
    await expect(getComputedStyle(overlay).position).toBe("fixed");
  },
};

export const EveryCenter: Story = {
  ...everyValueOf(meta, "center"),
  play: everyValueOf(meta, "center").play,
};

export const EveryFixed: Story = {
  ...everyValueOf(meta, "fixed"),
  play: everyValueOf(meta, "fixed").play,
};
