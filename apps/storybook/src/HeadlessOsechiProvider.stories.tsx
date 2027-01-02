import {
  Button,
  Checkbox,
  createTheme,
  HeadlessOsechiProvider,
  type HeadlessOsechiProviderProps,
  OptionalPortal,
  Stack,
  Tabs,
  TextInput,
} from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const inside = "Inside the provider";
const ownBackground = "rgb(20, 83, 45)";
const ownLook = { padding: "0.5rem 1rem", color: "white", background: ownBackground };

const portalledText = "Portalled text";

function PortalInside(props: HeadlessOsechiProviderProps) {
  return (
    <section aria-label="Region">
      <HeadlessOsechiProvider {...props}>
        <OptionalPortal>{portalledText}</OptionalPortal>
      </HeadlessOsechiProvider>
    </section>
  );
}

const meta = {
  component: HeadlessOsechiProvider,
  argTypes: argTypesOf(HeadlessOsechiProvider),
  args: { children: inside },
} satisfies ComponentMeta<typeof HeadlessOsechiProvider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = {
  ...configuratorOf(meta),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("0 changed")).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Reset" })).toBeDisabled();
  },
};

export const KeepsTheBehaviourWithoutTheLook: Story = {
  render: (args: HeadlessOsechiProviderProps) => (
    <HeadlessOsechiProvider theme={args.theme} env={args.env}>
      <Stack data-testid="parts">
        <TextInput label="Name" description="As on the card" size="lg" />
        <p>The browser draws these parts.</p>
        <Checkbox label="Remember me" size="xl" color="red" />
      </Stack>
    </HeadlessOsechiProvider>
  ),
  play: async ({ canvas }) => {
    const parts = canvas.getByTestId("parts");
    await expect(parts.querySelectorAll("[class]")).toHaveLength(0);
    await expect(canvas.getByRole("textbox", { name: "Name" })).toHaveAccessibleDescription(
      "As on the card",
    );
    const checkbox = canvas.getByRole("checkbox", { name: "Remember me" });
    await userEvent.click(canvas.getByText("Remember me"));
    await expect(checkbox).toBeChecked();
  },
};

export const TakesTheLookOfTheTheme: Story = {
  args: {
    theme: createTheme({
      components: {
        Button: Button.extend({ classes: { root: "my-button" }, styles: { root: ownLook } }),
        TabsTab: Tabs.Tab.extend({ styles: { root: ownLook } }),
      },
    }),
  },
  render: (args: HeadlessOsechiProviderProps) => (
    <HeadlessOsechiProvider theme={args.theme} env={args.env}>
      <Button>Save</Button>
      <Tabs defaultValue="first">
        <Tabs.List>
          <Tabs.Tab value="first">First</Tabs.Tab>
          <Tabs.Tab value="second">Second</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="first">The first panel</Tabs.Panel>
        <Tabs.Panel value="second">The second panel</Tabs.Panel>
      </Tabs>
    </HeadlessOsechiProvider>
  ),
  play: async ({ canvas }) => {
    const save = canvas.getByRole("button", { name: "Save" });
    await expect(save).toHaveAttribute("class", "my-button");
    await expect(getComputedStyle(save).backgroundColor).toBe(ownBackground);
    const second = canvas.getByRole("tab", { name: "Second" });
    await expect(getComputedStyle(second).backgroundColor).toBe(ownBackground);
    await userEvent.click(second);
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("The second panel");
  },
};

export const EnvTestRendersAPortalInPlace: Story = {
  args: { env: "test" },
  render: (args: HeadlessOsechiProviderProps) => <PortalInside {...args} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("region")).toHaveTextContent(portalledText);
  },
};

export const EnvDefaultMovesAPortalToTheBody: Story = {
  args: { env: "default" },
  render: (args: HeadlessOsechiProviderProps) => <PortalInside {...args} />,
  play: async ({ canvas }) => {
    await waitFor(() => expect(document.body).toHaveTextContent(portalledText));
    await expect(canvas.getByRole("region")).not.toHaveTextContent(portalledText);
  },
};
