import { AppShell } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { Orders, ownPage, styleOf } from "#/app-shell-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: AppShell.Header,
  argTypes: argTypesOf(AppShell.Header),
  parameters: ownPage,
  args: { children: "Osechi Tours", p: "md" },
  render: (args) => (
    <AppShell header={{ height: 56 }} padding="md" transitionDuration={0}>
      <AppShell.Header {...args} />
      <AppShell.Main>
        <Orders />
      </AppShell.Main>
    </AppShell>
  ),
} satisfies ComponentMeta<typeof AppShell.Header>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { withBorder: true },
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "header").borderBottomWidth).toBe("1px");
  },
};

export const WithoutBorder: Story = {
  args: { withBorder: false },
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "header").borderBottomWidth).toBe("0px");
  },
};

export const ZIndex: Story = {
  args: { zIndex: 200 },
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "header").zIndex).toBe("200");
  },
};
