import { Toggle, type ToggleProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Toggle,
  argTypes: argTypesOf(Toggle),
  args: { children: "Bold" },
} satisfies ComponentMeta<typeof Toggle>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: {
    variant: "light",
    defaultActive: false,
    disabled: false,
    autoWidth: true,
    onActiveChange: fn(),
    onClick: fn(),
  },
  play: async ({ args, canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold", pressed: false });
    await expect(toggle).toHaveAttribute("data-variant", "light");
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(args.onActiveChange).toHaveBeenCalledWith(true);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Square: Story = {
  args: { autoWidth: false, children: "B", "aria-label": "Bold" },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold" });
    await expect(toggle).not.toHaveAttribute("data-auto-width");
    await expect(toggle.offsetWidth).toBe(toggle.offsetHeight);
  },
};

export const AsWideAsItsContent: Story = {
  args: { autoWidth: true, children: "Bold and italic" },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold and italic" });
    await expect(toggle.offsetWidth).toBeGreaterThan(2 * toggle.offsetHeight);
  },
};

export const Disabled: Story = {
  args: { autoWidth: true, disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Bold" })).toBeDisabled();
  },
};

export const DefaultActive: Story = {
  args: { autoWidth: true, defaultActive: true },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold", pressed: true });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
  },
};

export const Controlled: Story = {
  args: { autoWidth: true, active: false, onActiveChange: fn() },
  play: async ({ args, canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold" });
    await userEvent.click(toggle);
    await expect(args.onActiveChange).toHaveBeenCalledWith(true);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
  },
};

const active = { active: true, autoWidth: true } satisfies ToggleProps;

const everyVariant = everyValueOf(meta, "variant", { args: active });
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const everyActive = everyValueOf(meta, "active");
export const EveryActive: Story = { ...everyActive, play: everyActive.play };

const everyDefaultActive = everyValueOf(meta, "defaultActive");
export const EveryDefaultActive: Story = { ...everyDefaultActive, play: everyDefaultActive.play };

const everyDisabled = everyValueOf(meta, "disabled", { args: active });
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyAutoWidth = everyValueOf(meta, "autoWidth", {
  args: { children: "Bold and italic" },
  within: { padding: "0 4rem" },
});
export const EveryAutoWidth: Story = { ...everyAutoWidth, play: everyAutoWidth.play };

const everyUnstyled = everyValueOf(meta, "unstyled", { args: { c: "text", bg: "surface" } });
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

export const Sizes: Story = {
  render: () => (
    <div>
      {steps.map((size) => (
        <Toggle size={size}>{size}</Toggle>
      ))}
      <Toggle size={64}>64</Toggle>
    </div>
  ),
  play: async ({ canvas }) => {
    const sides = steps.map((size) => canvas.getByRole("button", { name: size }).offsetWidth);
    await expect(sides).toEqual([...sides].sort((one, other) => one - other));
    await expect(new Set(sides).size).toBe(steps.length);
    await expect(canvas.getByRole("button", { name: "64" }).offsetHeight).toBe(64);
  },
};

export const Radii: Story = {
  render: () => (
    <div>
      {steps.map((radius) => (
        <Toggle radius={radius}>{radius}</Toggle>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "xs" });
    await expect(getComputedStyle(toggle).borderTopLeftRadius).toBe("2px");
  },
};

const givenColour = "oklch(0.45 0.15 260)";

export const GivenColors: Story = {
  render: () => (
    <div>
      <Toggle {...active} color="teal">
        Teal
      </Toggle>
      <Toggle {...active} variant="filled" color="violet.8">
        Given shade
      </Toggle>
      <Toggle {...active} variant="filled" color={givenColour}>
        Given colour
      </Toggle>
    </div>
  ),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Given colour" });
    await expect(getComputedStyle(toggle).backgroundColor).toBe(givenColour);
  },
};

export const AutoContrast: Story = {
  render: () => (
    <div>
      <Toggle {...active} variant="filled" color="yellow" autoContrast>
        Dark text
      </Toggle>
      <Toggle {...active} variant="filled" color={givenColour} autoContrast={false}>
        White text
      </Toggle>
    </div>
  ),
  play: async ({ canvas }) => {
    const colorOf = (name: string) => getComputedStyle(canvas.getByRole("button", { name })).color;
    await expect(colorOf("Dark text")).not.toBe(colorOf("White text"));
  },
};

export const WhiteText: Story = {
  args: { ...active, variant: "filled", color: "#767676", autoContrast: false },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold" });
    await expect(getComputedStyle(toggle).color).toBe("rgb(255, 255, 255)");
  },
};

export const AsALink: Story = {
  render: () => (
    <Toggle
      component="a"
      role="button"
      href="#as-a-link"
      autoWidth
      onClick={(event) => event.preventDefault()}
    >
      Follow
    </Toggle>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("button", { name: "Follow" });
    await userEvent.click(link);
    await expect(link).toHaveAttribute("aria-pressed", "true");
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <Toggle
      autoWidth
      renderRoot={(root) => <a href="#rendered-as-a-link" role="button" {...root} />}
    >
      Follow
    </Toggle>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Follow" })).toHaveAttribute(
      "href",
      "#rendered-as-a-link",
    );
  },
};
