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
