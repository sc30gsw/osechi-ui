import { Tabs } from "@osechi/core";
import { merge } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { expectLook } from "#/story-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Tabs.Tab,
  argTypes: argTypesOf(Tabs.Tab),
  args: { value: "security", children: "Security" },
  render: (args) => (
    <Tabs defaultValue="profile">
      <Tabs.List aria-label="Account">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab {...args} />
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
    </Tabs>
  ),
} satisfies ComponentMeta<typeof Tabs.Tab>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const SelectedByAPress: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Security" }));
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("Security panel");
  },
};

export const WithSections: Story = {
  render: (args) =>
    meta.render(merge(args, { leftSection: <span>L</span>, rightSection: <span>R</span> })),
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("tab", { name: "Security" })).toBeDisabled();
  },
};

export const AsALink: Story = {
  render: () => (
    <Tabs defaultValue="profile">
      <Tabs.List aria-label="Account">
        <Tabs.Tab value="profile" component="a" href="#profile" target="_self">
          Profile
        </Tabs.Tab>
        <Tabs.Tab value="security" component="a" href="#security" target="_self">
          Security
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await userEvent.click(security);
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("Security panel");
    await expect(security).toHaveAttribute("href", "#security");
    await expectLook(security, { "text-decoration-line": "none" });
  },
};

export const RenderRoot: Story = {
  render: () => (
    <Tabs defaultValue="profile">
      <Tabs.List aria-label="Account">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab
          value="security"
          renderRoot={(root) => <a {...root} href="#security" target="_self" />}
        >
          Security
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await expect(security).toHaveAttribute("href", "#security");
    await userEvent.click(security);
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("Security panel");
  },
};

export const WithItsOwnColor: Story = {
  args: { color: "red" },
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await userEvent.click(security);
    await expectLook(security, {
      "background-color": "transparent",
      "border-block-end-color": "var(--osechi-color-primary-6)",
      "border-block-end-width": "2px",
      "border-inline-start-width": "0px",
    });
  },
};

export const OutlineVariant: Story = {
  args: { variant: "outline" },
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await userEvent.click(security);
    await expectLook(security, {
      "background-color": "var(--osechi-color-surface)",
      "border-inline-start-color": "var(--osechi-color-muted)",
      "border-block-end-width": "0px",
      "border-inline-start-width": "1px",
    });
  },
};

export const InsetVariant: Story = {
  args: { variant: "inset" },
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await userEvent.click(security);
    await expectLook(security, {
      "background-color": "transparent",
      "border-block-end-width": "0px",
      height: "40px",
    });
  },
};

export const PillCompactVariant: Story = {
  args: { variant: "pill-compact" },
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await userEvent.click(security);
    await expectLook(security, {
      "background-color": "var(--osechi-color-primary-6)",
      color: "var(--osechi-color-primary-contrast)",
      height: "26px",
    });
  },
};

export const ContainedVariant: Story = {
  args: { variant: "contained" },
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await userEvent.click(security);
    await expect(security).toHaveAttribute("data-variant", "contained");
    await expectLook(security, {
      "background-color": "var(--osechi-color-segment)",
      color: "var(--osechi-color-segment-foreground)",
    });
  },
};

export const EnclosedVariant: Story = {
  args: { variant: "enclosed" },
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await userEvent.click(security);
    await expectLook(security, {
      "background-color": "var(--osechi-color-surface)",
      "border-block-start-color": "var(--osechi-color-border)",
      "border-block-end-color": "transparent",
      "border-end-start-radius": "0px",
    });
  },
};

export const PillsVariant: Story = {
  args: { variant: "pills" },
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await userEvent.click(security);
    await expect(security).toHaveAttribute("data-variant", "pills");
    await expectLook(security, {
      "background-color": "var(--osechi-color-segment)",
      "border-block-end-width": "0px",
      "border-inline-start-width": "0px",
    });
  },
};
