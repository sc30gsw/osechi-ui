import {
  Button,
  createTheme,
  Group,
  IconButton,
  type IconButtonProps,
  Input,
  OsechiProvider,
} from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, spyOn, userEvent } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import { eachVariantNamed, plainVariants } from "#/variant-plays.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: IconButton,
  argTypes: argTypesOf(IconButton),
  args: { "aria-label": "Favorite", children: "★", onClick: fn() },
} satisfies ComponentMeta<typeof IconButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Pressed: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Favorite" }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("button", { name: "Favorite" })).toBeDisabled();
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

export const NeverBelowTheTargetSize: Story = {
  args: { size: 1, radius: 1, fz: "sm", "aria-label": "Small" },
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("button", { name: "Small" }).getBoundingClientRect();
    await expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
  },
};

const givenColour = "oklch(0.45 0.15 260)";

export const GivenColors: Story = {
  render: () => (
    <div>
      <IconButton color="red.6" autoContrast aria-label="Given shade">
        ★
      </IconButton>
      <IconButton autoContrast={false} aria-label="Primary without auto contrast">
        ★
      </IconButton>
      <IconButton color={givenColour} aria-label="Given colour">
        ★
      </IconButton>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(
      getComputedStyle(canvas.getByRole("button", { name: "Given colour" })).backgroundColor,
    ).toBe(givenColour);
  },
};

export const GivenGradient: Story = {
  args: { variant: "gradient", gradient: { from: "grape", to: "orange", deg: 135 } },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Favorite" });
    await expect(button).toHaveAttribute("data-variant", "gradient");
    await expect(getComputedStyle(button).backgroundImage).toMatch(/^linear-gradient\(135deg, /);
  },
};

const notColours = ["red-6", "bleu", "inherit", "Red"];

function propsWithColor(color: string): IconButtonProps {
  const props: IconButtonProps = { "aria-label": color, children: "★" };
  Reflect.set(props, "color", color);
  return props;
}

export const ColorFallsBack: Story = {
  render: () => (
    <div>
      {notColours.map((color) => (
        <IconButton {...propsWithColor(color)} />
      ))}
    </div>
  ),
  beforeEach: () => {
    const warnings = spyOn(globalThis.console, "warn").mockImplementation(() => undefined);
    return () => warnings.mockRestore();
  },
  play: async ({ canvas }) => {
    for (const color of notColours) {
      await expect(globalThis.console.warn).toHaveBeenCalledWith(
        expect.stringContaining(`"${color}"`),
      );
      await expect(
        getComputedStyle(canvas.getByRole("button", { name: color })).backgroundColor,
      ).toBe(getComputedStyle(canvas.getByRole("button", { name: notColours[0] })).backgroundColor);
    }
  },
};

const everyVariant = everyValueOf(meta, "variant", {
  alike: [
    {
      values: ["subtle", "transparent"],
      because: { kind: "design", reason: "subtle differs from transparent only while hovered" },
    },
  ],
});
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

export const AsALink: Story = {
  render: () => (
    <IconButton component="a" href="#as-a-link" aria-label="Go">
      ★
    </IconButton>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Go" })).toHaveAttribute("href", "#as-a-link");
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <IconButton aria-label="Open" renderRoot={(root) => <a href="#rendered-as-a-link" {...root} />}>
      ★
    </IconButton>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "#rendered-as-a-link",
    );
  },
};

export const EveryUnstyled: Story = {
  ...everyValueOf(meta, "unstyled"),
  play: everyValueOf(meta, "unstyled").play,
};

export const EveryDisabled: Story = {
  ...everyValueOf(meta, "disabled"),
  play: everyValueOf(meta, "disabled").play,
};

export const EveryLoading: Story = {
  ...everyValueOf(meta, "loading"),
  play: everyValueOf(meta, "loading").play,
};

export const GivenLoaderProps: Story = {
  args: { loading: true, loaderProps: { type: "dots" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Favorite" })).toHaveAttribute("data-loading");
    await expect(
      canvas.getByRole("button", { name: "Favorite" }).querySelector("[data-builtin]"),
    ).toHaveAttribute("data-builtin", "dots");
  },
};

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

export const AsHighAsInputsAndButtons: Story = {
  render: () => (
    <div>
      {sizes.map((size) => (
        <div>
          <Input aria-label={size} size={size} />
          <IconButton aria-label={`${size} input`} size={`input-${size}`}>
            ★
          </IconButton>
          <IconButton aria-label={`${size} button`} size={size}>
            ★
          </IconButton>
          <Button size={size}>{size}</Button>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const heightOf = (element: Element) => element.getBoundingClientRect().height;
    for (const size of sizes) {
      const input = heightOf(canvas.getByRole("textbox", { name: size }));
      await expect(input).toBeGreaterThan(24);
      for (const name of [`${size} input`, `${size} button`, size]) {
        await expect(heightOf(canvas.getByRole("button", { name }))).toBe(input);
      }
    }
  },
};

const namedVariants = eachVariantNamed(plainVariants, (variant) => (
  <IconButton variant={variant}>{variant}</IconButton>
));
export const EachVariantIsNamedOnTheRoot: Story = { ...namedVariants, play: namedVariants.play };

const lightColour = "oklch(0.92 0.1 95)";
const white = "rgb(255, 255, 255)";

export const ContrastingText: Story = {
  args: { color: lightColour, autoContrast: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("button", { name: "Favorite" })).color).not.toBe(
      white,
    );
  },
};

export const WhiteText: Story = {
  args: { color: givenColour, autoContrast: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("button", { name: "Favorite" })).color).toBe(
      white,
    );
  },
};

const ownLooks = createTheme({
  components: {
    IconButton: IconButton.extend({
      vars: (_theme, { mod, size }) => ({
        root: {
          ...(mod === "danger" && {
            "--ai-bg": "rgb(140, 30, 30)",
            "--ai-hover": "rgb(160, 40, 40)",
            "--ai-color": "rgb(255, 240, 240)",
          }),
          ...(size === "xxl" && {
            "--ai-size": "4rem",
          }),
        },
      }),
    }),
  },
});

export const OwnLookAndSizeFromTheTheme: Story = {
  render: (args) => (
    <OsechiProvider theme={ownLooks} withCssVariables={false}>
      <Group>
        <IconButton {...args} aria-label="Keep">
          ✕
        </IconButton>
        <IconButton {...args} mod="danger" aria-label="Delete">
          ✕
        </IconButton>
        <IconButton {...args} size="xxl" aria-label="Pay">
          ✕
        </IconButton>
      </Group>
    </OsechiProvider>
  ),
  play: async ({ canvas }) => {
    const looksOf = (name: string) => {
      const { backgroundColor, color, height } = getComputedStyle(
        canvas.getByRole("button", { name }),
      );
      return { backgroundColor, color, height };
    };
    const kept = looksOf("Keep");
    await expect(looksOf("Delete")).toEqual({
      backgroundColor: "rgb(140, 30, 30)",
      color: "rgb(255, 240, 240)",
      height: kept.height,
    });
    await expect(looksOf("Pay")).toEqual({ ...kept, height: "64px" });
  },
};
