import { Button, type ButtonProps, createTheme, Group, OsechiProvider } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, spyOn, userEvent, within } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import { eachVariantNamed, plainVariants, ownLookAndSizePlay } from "#/variant-plays.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Button,
  argTypes: argTypesOf(Button),
  args: { children: "Save", onClick: fn() },
} satisfies ComponentMeta<typeof Button>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Pressed: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

export const NeverBelowTheTargetSize: Story = {
  args: { size: 1, radius: 1, fz: "sm", children: "S" },
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("button", { name: "S" }).getBoundingClientRect();
    await expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
  },
};

const givenColour = "oklch(0.45 0.15 260)";

export const GivenColors: Story = {
  render: () => (
    <div>
      <Button color="red.6" autoContrast>
        Given shade
      </Button>
      <Button autoContrast={false}>Primary without auto contrast</Button>
      <Button color={givenColour}>Given colour</Button>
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
    const button = canvas.getByRole("button", { name: "Save" });
    await expect(button).toHaveAttribute("data-variant", "gradient");
    await expect(getComputedStyle(button).backgroundImage).toMatch(/^linear-gradient\(135deg, /);
  },
};

const notColours = ["red-6", "bleu", "inherit", "Red"];

function propsWithColor(color: string): ButtonProps {
  const props: ButtonProps = { children: color };
  Reflect.set(props, "color", color);
  return props;
}

export const ColorFallsBack: Story = {
  render: () => (
    <div>
      {notColours.map((color) => (
        <Button {...propsWithColor(color)} />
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
    <Button component="a" href="#as-a-link">
      Go
    </Button>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Go" })).toHaveAttribute("href", "#as-a-link");
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <Button renderRoot={(root) => <a href="#rendered-as-a-link" {...root} />}>Open</Button>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "#rendered-as-a-link",
    );
  },
};

export const Justified: Story = {
  args: { justify: "space-between", fullWidth: true, leftSection: "L", rightSection: "R" },
  play: async ({ canvas }) => {
    const inner = canvas.getByRole("button", { name: /Save/ }).firstElementChild;
    await expect(inner).not.toBeNull();
    await expect(getComputedStyle(inner as Element).justifyContent).toBe("space-between");
  },
};

export const EveryUnstyled: Story = {
  ...everyValueOf(meta, "unstyled"),
  play: everyValueOf(meta, "unstyled").play,
};

export const EveryFullWidth: Story = {
  ...everyValueOf(meta, "fullWidth"),
  play: everyValueOf(meta, "fullWidth").play,
};

export const EveryDisabled: Story = {
  ...everyValueOf(meta, "disabled"),
  play: everyValueOf(meta, "disabled").play,
};

export const EveryLoading: Story = {
  ...everyValueOf(meta, "loading"),
  play: everyValueOf(meta, "loading").play,
};

export const LoadingWithSections: Story = {
  args: { loading: true, leftSection: "L", rightSection: "R" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: /Save/ });
    await expect(within(button).getByText("L")).not.toBeVisible();
    await expect(within(button).getByText("R")).not.toBeVisible();
  },
};

export const GivenLoaderProps: Story = {
  args: { loading: true, loaderProps: { type: "dots" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toHaveAttribute("data-loading");
    await expect(
      canvas.getByRole("button", { name: "Save" }).querySelector("[data-builtin]"),
    ).toHaveAttribute("data-builtin", "dots");
  },
};

const namedVariants = eachVariantNamed(plainVariants, (variant) => (
  <Button variant={variant}>{variant}</Button>
));
export const EachVariantIsNamedOnTheRoot: Story = { ...namedVariants, play: namedVariants.play };

export const ContrastingText: Story = {
  args: { color: "oklch(0.92 0.1 95)", autoContrast: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("button", { name: "Save" })).color).not.toBe(
      "rgb(255, 255, 255)",
    );
  },
};

export const WhiteTextWithoutAutoContrast: Story = {
  args: { color: "#767676", autoContrast: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("button", { name: "Save" })).color).toBe(
      "rgb(255, 255, 255)",
    );
  },
};

const ownLooks = createTheme({
  components: {
    Button: Button.extend({
      vars: (_theme, { mod, size }) => ({
        root: {
          ...(mod === "danger" && {
            "--button-bg": "rgb(140, 30, 30)",
            "--button-hover": "rgb(160, 40, 40)",
            "--button-color": "rgb(255, 240, 240)",
          }),
          ...(size === "xxl" && {
            "--button-height": "4rem",
            "--button-padding-x": "2.5rem",
            "--button-fz": "1.5rem",
          }),
        },
      }),
    }),
  },
});

export const OwnLookAndSizeFromTheTheme: Story = {
  render: (args) => (
    <OsechiProvider
      theme={ownLooks}
      withCssVariables={false}
      getRootElement={() => document.getElementById("own-looks") ?? undefined}
    >
      <Group id="own-looks">
        <Button {...args}>Keep</Button>
        <Button {...args} mod="danger">
          Delete
        </Button>
        <Button {...args} size="xxl">
          Large
        </Button>
      </Group>
    </OsechiProvider>
  ),
  play: ownLookAndSizePlay,
};
