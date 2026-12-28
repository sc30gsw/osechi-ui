import { Tabs } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { expectLook } from "#/story-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Tabs.List,
  argTypes: argTypesOf(Tabs.List),
  args: { "aria-label": "Account" },
  render: (args) => (
    <Tabs defaultValue="profile">
      <Tabs.List {...args}>
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="security">Security</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
    </Tabs>
  ),
} satisfies ComponentMeta<typeof Tabs.List>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Grown: Story = {
  args: { grow: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("tab", { name: "Profile" })).flexGrow).toBe("1");
  },
};

export const NotGrown: Story = {
  args: { grow: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("tab", { name: "Profile" })).flexGrow).toBe("0");
  },
};

export const Justified: Story = {
  args: { justify: "center" },
};

export const LastTabAtTheEnd: Story = {
  render: (args) => (
    <Tabs defaultValue="profile">
      <Tabs.List {...args}>
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="security">Security</Tabs.Tab>
        <Tabs.Tab value="help" ml="auto">
          Help
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
      <Tabs.Panel value="help">Help panel</Tabs.Panel>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const { right } = canvas.getByRole("tablist").getBoundingClientRect();
    const help = canvas.getByRole("tab", { name: "Help" });
    await expect(help.getBoundingClientRect().right).toBeCloseTo(right, 0);
    await userEvent.click(help);
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("Help panel");
  },
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: async ({ canvas }) => {
    await expectLook(canvas.getByRole("tablist"), {
      "background-color": "transparent",
      "border-block-end-color": "var(--osechi-color-border)",
      "border-block-end-width": "1px",
    });
  },
};

export const OutlineVariant: Story = {
  args: { variant: "outline" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("tablist")).toHaveAttribute("data-variant", "outline");
    await expectLook(canvas.getByRole("tablist"), {
      "background-color": "transparent",
      "border-block-end-color": "var(--osechi-color-muted)",
      "border-block-end-width": "1px",
    });
  },
};

export const InsetVariant: Story = {
  args: { variant: "inset" },
  play: async ({ canvas }) => {
    await expectLook(canvas.getByRole("tablist"), {
      "background-color": "transparent",
      "border-block-end-color": "var(--osechi-color-border)",
      "border-block-end-width": "1px",
    });
  },
};

export const PillCompactVariant: Story = {
  args: { variant: "pill-compact" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("tablist")).toHaveAttribute("data-variant", "pill-compact");
    await expectLook(canvas.getByRole("tablist"), {
      "background-color": "transparent",
      "border-block-end-width": "0px",
      "column-gap": "4px",
    });
  },
};

export const ContainedVariant: Story = {
  args: { variant: "contained" },
  play: async ({ canvas }) => {
    await expectLook(canvas.getByRole("tablist"), {
      "background-color": "var(--osechi-color-fill)",
      "align-self": "flex-start",
    });
  },
};

export const EnclosedVariant: Story = {
  args: { variant: "enclosed" },
  play: async ({ canvas }) => {
    await expectLook(canvas.getByRole("tablist"), {
      "background-color": "transparent",
      "border-block-end-width": "0px",
      "margin-block-end": "-1px",
    });
  },
};

export const PillsVariant: Story = {
  args: { variant: "pills" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("tablist")).toHaveAttribute("data-variant", "pills");
    await expectLook(canvas.getByRole("tablist"), {
      "background-color": "var(--osechi-color-fill)",
      "border-block-end-width": "0px",
    });
  },
};
