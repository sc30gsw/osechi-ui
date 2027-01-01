import { AppShell } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { beside, Orders, ownPage } from "#/app-shell-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: AppShell.Section,
  argTypes: argTypesOf(AppShell.Section),
  parameters: ownPage,
  args: { children: "Orders", bg: "surface", p: "md" },
  render: (args) => (
    <AppShell navbar={{ width: 140, breakpoint: beside }} padding="md" transitionDuration={0}>
      <AppShell.Navbar aria-label="Pages">
        <AppShell.Section p="md">Osechi Tours</AppShell.Section>
        <AppShell.Section {...args} data-testid="section" />
        <AppShell.Section p="md">Sign out</AppShell.Section>
      </AppShell.Navbar>
      <AppShell.Main>
        <Orders />
      </AppShell.Main>
    </AppShell>
  ),
} satisfies ComponentMeta<typeof AppShell.Section>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const heightOf = (element: HTMLElement) => element.getBoundingClientRect().height;

export const Default: Story = {
  args: { grow: true },
  play: async ({ canvas }) => {
    await expect(heightOf(canvas.getByTestId("section"))).toBeGreaterThan(
      heightOf(canvas.getByText("Sign out")) * 2,
    );
  },
};

export const WithoutGrow: Story = {
  args: { grow: false },
  play: async ({ canvas }) => {
    await expect(heightOf(canvas.getByTestId("section"))).toBe(
      heightOf(canvas.getByText("Sign out")),
    );
  },
};

export const RenderedAsAList: Story = {
  render: () => (
    <AppShell navbar={{ width: 140, breakpoint: beside }} transitionDuration={0}>
      <AppShell.Navbar aria-label="Pages">
        <AppShell.Section component="ul" m={0}>
          <li>Orders</li>
        </AppShell.Section>
      </AppShell.Navbar>
    </AppShell>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("list")).toBeVisible();
  },
};

export const RenderedByRenderRoot: Story = {
  render: () => (
    <AppShell navbar={{ width: 140, breakpoint: beside }} transitionDuration={0}>
      <AppShell.Navbar aria-label="Pages">
        <AppShell.Section
          p="md"
          renderRoot={(root) => <section aria-label="Your account" {...root} />}
        >
          Sign out
        </AppShell.Section>
      </AppShell.Navbar>
    </AppShell>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("region", { name: "Your account" })).toBeVisible();
  },
};
