import { ColorSwatch, Group } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const blue = "rgb(29, 78, 216)";

/** A swatch tells a screen reader nothing about its colour. Name a button or a link, and a swatch whose colour tells something, as the stories do. */
const meta = {
  component: ColorSwatch,
  argTypes: argTypesOf(ColorSwatch),
  args: { color: blue, role: "img", "aria-label": "Blue" },
} satisfies ComponentMeta<typeof ColorSwatch>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("img", { name: "Blue" }).getBoundingClientRect();
    await expect([width, height]).toEqual([28, 28]);
  },
};

export const Translucent: Story = {
  args: { color: "rgb(29 78 216 / 0.4)", size: 64, "aria-label": "Blue at 40%" },
};

export const SizeAndRadius: Story = {
  args: { size: 64, radius: "md" },
  play: async ({ canvas }) => {
    const swatch = canvas.getByRole("img", { name: "Blue" });
    await expect(swatch.getBoundingClientRect().width).toBe(64);
    await expect(getComputedStyle(swatch).borderTopLeftRadius).toBe("6px");
  },
};

const everyShadow = everyValueOf(meta, "withShadow");
export const EveryShadow: Story = { ...everyShadow, play: everyShadow.play };

export const WithoutShadow: Story = {
  args: { color: "white", withShadow: false, size: 64, "aria-label": "White" },
};

export const WithText: Story = {
  args: { size: 64, c: "white", children: "AB", "aria-label": "Blue, AB" },
};

export const ChooseAColor: Story = {
  render: () => {
    const colors = [
      { name: "Red", color: "rgb(185, 28, 28)" },
      { name: "Blue", color: blue },
    ] as const;
    const [chosen, setChosen] = createSignal<string>("Red");
    return (
      <Group role="group" aria-label="Colour">
        {colors.map(({ name, color }) => (
          <ColorSwatch
            component="button"
            type="button"
            color={color}
            c="white"
            aria-label={name}
            aria-pressed={chosen() === name ? "true" : "false"}
            onClick={() => setChosen(name)}
          >
            {chosen() === name ? "✓" : undefined}
          </ColorSwatch>
        ))}
      </Group>
    );
  },
  play: async ({ canvas }) => {
    const swatch = canvas.getByRole("button", { name: "Blue" });
    await userEvent.click(swatch);
    await expect(swatch).toHaveAttribute("aria-pressed", "true");
    await expect(swatch).toHaveTextContent("✓");
  },
};

export const RenderRoot: Story = {
  render: () => (
    <ColorSwatch
      color={blue}
      size={64}
      renderRoot={(root) => <a href="#blue" aria-label="Blue plates" {...root} />}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Blue plates" })).toHaveAttribute(
      "href",
      "#blue",
    );
  },
};
