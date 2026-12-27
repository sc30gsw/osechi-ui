import { Tabs } from "@osechi/core";
import { merge } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor } from "storybook/test";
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
};

export const WithItsOwnColor: Story = {
  args: { color: "red" },
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Security" }));
    await waitFor(() =>
      expect(canvasElement.querySelector("[role='presentation']")).toHaveAttribute("data-visible"),
    );
    const mark = canvasElement.querySelector("[role='presentation']") as HTMLElement;
    await expectLook(mark, {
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
      "border-inline-start-color": "var(--osechi-color-border)",
      "border-block-end-width": "1px",
      "border-inline-start-width": "1px",
    });
  },
};

export const PillsVariant: Story = {
  args: { variant: "pills" },
  play: async ({ canvas }) => {
    const security = canvas.getByRole("tab", { name: "Security" });
    await userEvent.click(security);
    await expectLook(security, {
      "background-color": "var(--osechi-color-segment)",
      "border-block-end-width": "0px",
      "border-inline-start-width": "0px",
    });
  },
};
