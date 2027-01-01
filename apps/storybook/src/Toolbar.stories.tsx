import { Toolbar } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { expectLook } from "#/story-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Toolbar,
  argTypes: argTypesOf(Toolbar),
  args: { "aria-label": "Text formatting" },
  render: (args) => (
    <Toolbar {...args}>
      <Toolbar.Group aria-label="Text style">
        <Toolbar.Toggle active aria-label="Bold">
          B
        </Toolbar.Toggle>
        <Toolbar.Toggle active={false} aria-label="Italic">
          I
        </Toolbar.Toggle>
      </Toolbar.Group>
      <Toolbar.Divider />
      <Toolbar.ToggleGroup type="single" defaultValue="left" aria-label="Alignment">
        <Toolbar.ToggleItem value="left" aria-label="Align left">
          L
        </Toolbar.ToggleItem>
        <Toolbar.ToggleItem value="right" aria-label="Align right">
          R
        </Toolbar.ToggleItem>
      </Toolbar.ToggleGroup>
    </Toolbar>
  ),
} satisfies ComponentMeta<typeof Toolbar>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Keyboard: Story = {
  args: { orientation: "horizontal", loop: true },
  play: async ({ canvas }) => {
    const button = (name: string) => canvas.getByRole("button", { name });
    button("Bold").focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(button("Italic")).toHaveFocus();
    await userEvent.keyboard("{End}");
    await expect(button("Align right")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(button("Bold")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(button("Align right")).toHaveFocus();
    await userEvent.keyboard("{Home}");
    await expect(button("Bold")).toHaveFocus();
  },
};

export const WithoutLoop: Story = {
  args: { loop: false },
  play: async ({ canvas }) => {
    const last = canvas.getByRole("button", { name: "Align right" });
    last.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(last).toHaveFocus();
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("toolbar")).toHaveAttribute("aria-orientation", "vertical");
    canvas.getByRole("button", { name: "Bold" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(canvas.getByRole("button", { name: "Italic" })).toHaveFocus();
  },
};

export const Filled: Story = {
  args: { variant: "filled" },
  play: async ({ canvas }) => {
    await expectLook(canvas.getByRole("button", { name: "Bold" }), {
      "background-color": "var(--osechi-color-primary-6)",
      color: "var(--osechi-color-primary-contrast)",
    });
  },
};

export const Light: Story = {
  args: { variant: "light" },
  play: async ({ canvas }) => {
    await expectLook(canvas.getByRole("button", { name: "Bold" }), {
      "background-color": "var(--osechi-color-primary-1)",
      color: "var(--osechi-color-primary-9)",
    });
  },
};

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

export const Sizes: Story = {
  render: () => (
    <div>
      {steps.map((size) => (
        <Toolbar aria-label={size} size={size}>
          <Toolbar.Toggle active>{size}</Toolbar.Toggle>
          <Toolbar.Toggle>B</Toolbar.Toggle>
        </Toolbar>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const sides = steps.map((size) => canvas.getByRole("button", { name: size }).offsetWidth);
    await expect(sides).toEqual([...sides].sort((one, other) => one - other));
    await expect(new Set(sides).size).toBe(steps.length);
  },
};

export const Radii: Story = {
  render: () => (
    <div>
      {steps.map((radius) => (
        <Toolbar aria-label={radius} radius={radius}>
          <Toolbar.Toggle active>{radius}</Toolbar.Toggle>
        </Toolbar>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const radius of steps) {
      await expectLook(canvas.getByRole("toolbar", { name: radius }), {
        "border-top-left-radius": `var(--osechi-radius-${radius})`,
      });
    }
  },
};

const givenColour = "oklch(0.45 0.15 260)";

export const GivenColors: Story = {
  render: () => (
    <div>
      <Toolbar aria-label="Teal" color="teal" variant="light">
        <Toolbar.Toggle active autoWidth>
          Teal
        </Toolbar.Toggle>
      </Toolbar>
      <Toolbar aria-label="Given colour" color={givenColour}>
        <Toolbar.Toggle active autoWidth>
          Given colour
        </Toolbar.Toggle>
      </Toolbar>
    </div>
  ),
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Given colour" });
    await expect(getComputedStyle(toggle).backgroundColor).toBe(givenColour);
  },
};

export const AutoContrast: Story = {
  args: { color: "yellow", autoContrast: true },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold" });
    await expect(getComputedStyle(toggle).color).not.toBe("rgb(255, 255, 255)");
  },
};

export const WhiteText: Story = {
  args: { color: "#767676", autoContrast: false },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold" });
    await expect(getComputedStyle(toggle).color).toBe("rgb(255, 255, 255)");
  },
};

const everyOrientation = everyValueOf(meta, "orientation");
export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };

const everyVariant = everyValueOf(meta, "variant");
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const everyWithBorder = everyValueOf(meta, "withBorder");
export const EveryWithBorder: Story = { ...everyWithBorder, play: everyWithBorder.play };
