import { AppShell } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { beside, Orders, ownPage, styleOf } from "#/app-shell-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: AppShell.Main,
  argTypes: argTypesOf(AppShell.Main),
  parameters: ownPage,
  render: (args) => (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 140, breakpoint: beside }}
      padding="md"
      transitionDuration={0}
    >
      <AppShell.Header p="md">Osechi Tours</AppShell.Header>
      <AppShell.Navbar p="md" aria-label="Pages">
        Orders
      </AppShell.Navbar>
      <AppShell.Main {...args}>
        <Orders />
      </AppShell.Main>
    </AppShell>
  ),
} satisfies ComponentMeta<typeof AppShell.Main>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const { paddingTop, paddingLeft } = styleOf(canvasElement, "main");
    await expect([paddingTop, paddingLeft]).toEqual(["72px", "156px"]);
  },
};
