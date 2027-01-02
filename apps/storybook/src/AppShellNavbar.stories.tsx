import { AppShell } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { beside, Orders, ownPage, styleOf } from "#/app-shell-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: AppShell.Navbar,
  argTypes: argTypesOf(AppShell.Navbar),
  parameters: ownPage,
  args: { children: "Orders", p: "md", "aria-label": "Pages" },
  render: (args) => (
    <AppShell navbar={{ width: 140, breakpoint: beside }} padding="md" transitionDuration={0}>
      <AppShell.Navbar {...args} />
      <AppShell.Main>
        <Orders />
      </AppShell.Main>
    </AppShell>
  ),
} satisfies ComponentMeta<typeof AppShell.Navbar>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { withBorder: true },
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "navbar").borderRightWidth).toBe("1px");
  },
};

export const WithoutBorder: Story = {
  args: { withBorder: false },
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "navbar").borderRightWidth).toBe("0px");
  },
};

export const ZIndex: Story = {
  args: { zIndex: 200 },
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "navbar").zIndex).toBe("200");
  },
};
