import { ColorSchemeToggle, type ColorSchemeToggleProps } from "@osechi/animated";
import {
  Group,
  type OsechiColorScheme,
  OsechiProvider,
  type OsechiProviderProps,
  Paper,
  Text,
} from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

type InAPanelProps = Pick<OsechiProviderProps, "forceColorScheme"> & {
  toggle: ColorSchemeToggleProps;
};

function InAPanel(props: InAPanelProps) {
  const [root, setRoot] = createSignal<HTMLElement>();
  let saved: OsechiColorScheme = "light";
  return (
    <OsechiProvider
      getRootElement={root}
      colorSchemeManager={{
        get: () => saved,
        set: (scheme) => (saved = scheme),
        clear: () => (saved = "light"),
        subscribe: () => undefined,
        unsubscribe: () => undefined,
      }}
      forceColorScheme={props.forceColorScheme}
    >
      <Paper ref={setRoot} p="xl" withBorder>
        <Group>
          <ColorSchemeToggle {...props.toggle} />
          <Text>The panel follows the button</Text>
        </Group>
      </Paper>
    </OsechiProvider>
  );
}

const meta = {
  component: ColorSchemeToggle,
  argTypes: argTypesOf(ColorSchemeToggle),
  args: { "aria-label": "Dark mode", onClick: fn() },
  render: (args) => <InAPanel toggle={args} />,
} satisfies ComponentMeta<typeof ColorSchemeToggle>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Dark mode" });
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "false"));
  },
};

export const WithoutAnimation: Story = {
  args: { animated: false },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Dark mode" });
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
  },
};

export const Slow: Story = { args: { transitionDuration: 1500 } };

export const OwnIcons: Story = {
  args: { lightIcon: "☀", darkIcon: "☾", variant: "default" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("☀")).toBeVisible();
    await expect(canvas.getByText("☾")).not.toBeVisible();
  },
};

export const ForcedScheme: Story = {
  render: (args) => <InAPanel toggle={args} forceColorScheme="dark" />,
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Dark mode" });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute("aria-pressed", "true");
  },
};

const everyAnimated = everyValueOf(meta, "animated", {
  alike: [
    {
      values: ["true", "false"],
      because: { kind: "design", reason: "the two differ only while the scheme changes" },
    },
  ],
});
export const EveryAnimated: Story = { ...everyAnimated, play: everyAnimated.play };

const everyVariant = everyValueOf(meta, "variant", {
  alike: [
    {
      values: ["subtle", "transparent"],
      because: { kind: "design", reason: "subtle differs from transparent only while hovered" },
    },
  ],
});
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyLoading = everyValueOf(meta, "loading");
export const EveryLoading: Story = { ...everyLoading, play: everyLoading.play };

export const GivenLoaderProps: Story = {
  args: { loading: true, loaderProps: { type: "dots" } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Dark mode" }).querySelector('[data-builtin="dots"]'),
    ).toBeInTheDocument();
  },
};

const lightColour = "oklch(0.92 0.1 95)";
const colourOf = (button: Element) => getComputedStyle(button).color;

const everyAutoContrast = everyValueOf(meta, "autoContrast", {
  args: { variant: "filled", color: lightColour },
  observe: {
    name: "the colour of its icon",
    of: (container) => [[...container.querySelectorAll("button")].map(colourOf)],
  },
});
export const EveryAutoContrast: Story = { ...everyAutoContrast, play: everyAutoContrast.play };

export const GivenLook: Story = {
  args: { variant: "filled", size: 60, radius: 8, color: "oklch(0.45 0.15 150)" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Dark mode" })).toHaveStyle({
      width: "60px",
      borderRadius: "8px",
      backgroundColor: "oklch(0.45 0.15 150)",
    });
  },
};

export const GivenGradient: Story = {
  args: { variant: "gradient", gradient: { from: "#862e9c", to: "#a61e4d", deg: 90 } },
  play: async ({ canvas }) => {
    await expect(
      getComputedStyle(canvas.getByRole("button", { name: "Dark mode" })).backgroundImage,
    ).toBe("linear-gradient(90deg, rgb(134, 46, 156), rgb(166, 30, 77))");
  },
};
