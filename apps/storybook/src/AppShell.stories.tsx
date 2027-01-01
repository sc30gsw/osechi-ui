import {
  AppShell,
  type AppShellResizeSizes,
  Box,
  Burger,
  Button,
  createAppShellResize,
  Group,
  Stack,
  Text,
} from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import { beside, boxOf, Orders, ownPage, sectionOf, styleOf } from "#/app-shell-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: AppShell,
  argTypes: argTypesOf(AppShell),
  parameters: ownPage,
  args: {
    header: { height: 56 },
    navbar: { width: 140, breakpoint: beside },
    padding: "md",
  },
  render: (args) => (
    <AppShell {...args}>
      <AppShell.Header p="md">Osechi Tours</AppShell.Header>
      <AppShell.Navbar p="md" aria-label="Pages">
        Orders
      </AppShell.Navbar>
      <AppShell.Main>
        <Orders />
      </AppShell.Main>
      <AppShell.Aside p="md" aria-label="On this page">
        On this page
      </AppShell.Aside>
      <AppShell.Footer p="md">60 orders</AppShell.Footer>
    </AppShell>
  ),
} satisfies ComponentMeta<typeof AppShell>;

export default meta;

type Story = ComponentStory<typeof meta>;

const headerAndNavbar: Story["render"] = (args) => (
  <AppShell {...args}>
    <AppShell.Header p="md">Osechi Tours</AppShell.Header>
    <AppShell.Navbar p="md" aria-label="Pages">
      Orders
    </AppShell.Navbar>
    <AppShell.Main>
      <Orders />
    </AppShell.Main>
  </AppShell>
);

const everySection = {
  aside: { width: 90, breakpoint: beside },
  footer: { height: 56 },
} as const;

const configuratorArgs = { mode: "static" } as const;

export const Configurator: Story = {
  ...configuratorOf({ ...meta, args: { ...meta.args, ...configuratorArgs } }),
  args: configuratorArgs,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("0 changed")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Reset" })).toBeDisabled();
  },
};

export const Default: Story = {
  args: { mode: "fixed", withBorder: true },
  render: headerAndNavbar,
  play: async ({ canvasElement }) => {
    await expect(boxOf(canvasElement, "navbar").width).toBe(140);
    await expect(styleOf(canvasElement, "navbar").borderRightWidth).toBe("1px");
    window.scrollTo(0, 300);
    await waitFor(() => expect(window.scrollY).toBeGreaterThan(0));
    await expect(boxOf(canvasElement, "header").y).toBe(0);
    window.scrollTo(0, 0);
  },
};

export const EverySection: Story = {
  args: { ...everySection, layout: "default" },
  play: async ({ canvasElement }) => {
    await expect(boxOf(canvasElement, "header").x).toBe(0);
    await expect(boxOf(canvasElement, "navbar").y).toBe(56);
  },
};

export const AltLayout: Story = {
  args: { ...everySection, layout: "alt" },
  play: async ({ canvasElement }) => {
    await expect(boxOf(canvasElement, "header").x).toBe(140);
    await expect(boxOf(canvasElement, "navbar").y).toBe(0);
  },
};

export const Static: Story = {
  args: { mode: "static", footer: { height: 56 } },
  render: (args) => (
    <Box h={360} style={{ border: "1px solid var(--osechi-color-separator)" }}>
      <AppShell {...args}>
        <AppShell.Header p="md">Osechi Tours</AppShell.Header>
        <AppShell.Navbar p="md" aria-label="Pages">
          Orders
        </AppShell.Navbar>
        <AppShell.Main>
          <Button>Add an order</Button>
          <Orders />
        </AppShell.Main>
        <AppShell.Footer p="md">60 orders</AppShell.Footer>
      </AppShell>
    </Box>
  ),
  play: async ({ canvasElement }) => {
    const shell = sectionOf(canvasElement, "root");
    await expect(styleOf(canvasElement, "header").position).toBe("sticky");
    await expect(shell.scrollHeight).toBeGreaterThan(shell.clientHeight);
  },
};

export const ResponsiveSizes: Story = {
  args: {
    header: { height: { base: 48, sm: 60, lg: 72 } },
    navbar: { width: { base: 120, md: 220, lg: 300 }, breakpoint: beside },
    padding: { base: "xs", md: "xl" },
  },
  render: headerAndNavbar,
  play: async ({ canvasElement }) => {
    await expect([48, 60, 72]).toContain(boxOf(canvasElement, "header").height);
  },
};

export const Padding: Story = {
  args: { padding: "xl" },
  render: headerAndNavbar,
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "main").paddingTop).toBe("88px");
  },
};

export const HeaderWithoutRoom: Story = {
  args: { header: { height: 56, offset: false } },
  render: headerAndNavbar,
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "main").paddingTop).toBe("16px");
  },
};

export const CollapsedByABurger: Story = {
  args: { transitionDuration: 200 },
  render: (args) => {
    const [collapsed, setCollapsed] = createSignal(false);
    return (
      <AppShell
        {...args}
        navbar={{
          width: 140,
          breakpoint: beside,
          collapsed: { mobile: collapsed(), desktop: collapsed() },
        }}
      >
        <AppShell.Header p="md">
          <Group>
            <Burger
              aria-label="Pages"
              size="sm"
              opened={!collapsed()}
              onClick={() => setCollapsed((before) => !before)}
            />
            Osechi Tours
          </Group>
        </AppShell.Header>
        <AppShell.Navbar p="md" aria-label="Pages">
          Orders
        </AppShell.Navbar>
        <AppShell.Main>
          <Orders />
        </AppShell.Main>
      </AppShell>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Pages" }));
    await waitFor(() => expect(styleOf(canvasElement, "navbar").visibility).toBe("hidden"));
    await waitFor(() => expect(styleOf(canvasElement, "main").paddingLeft).toBe("16px"));
    await userEvent.click(canvas.getByRole("button", { name: "Pages" }));
    await waitFor(() => expect(styleOf(canvasElement, "main").paddingLeft).toBe("156px"));
  },
};

export const CollapsedBars: Story = {
  args: {
    header: { height: 56, collapsed: true },
    footer: { height: 56, collapsed: true },
  },
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "header").visibility).toBe("hidden");
    await expect(styleOf(canvasElement, "main").paddingTop).toBe("16px");
  },
};

export const WithoutBorder: Story = {
  args: { withBorder: false },
  render: headerAndNavbar,
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "navbar").borderRightWidth).toBe("0px");
  },
};

export const ZIndex: Story = {
  args: { zIndex: 300 },
  render: headerAndNavbar,
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "header").zIndex).toBe("300");
    await expect(styleOf(canvasElement, "navbar").zIndex).toBe("301");
  },
};

export const SlowTransition: Story = {
  args: { transitionDuration: 500, transitionTimingFunction: "linear" },
  render: headerAndNavbar,
  play: async ({ canvasElement }) => {
    await expect(styleOf(canvasElement, "navbar").transitionTimingFunction).toBe("linear");
    await waitFor(() => expect(styleOf(canvasElement, "navbar").transitionDuration).toBe("0.5s"));
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  render: headerAndNavbar,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole("navigation")).toBeNull();
    await expect(styleOf(canvasElement, "main").paddingLeft).toBe("16px");
  },
};

export const Enabled: Story = {
  args: { disabled: false },
  render: headerAndNavbar,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("navigation")).toBeVisible();
  },
};

const resizeHeard = { onResizeEnd: fn(), onCollapseChange: fn() };

export const Resizable: Story = {
  args: everySection,
  render: (args) => {
    const [sizes, setSizes] = createSignal<AppShellResizeSizes>({});
    const resize = createAppShellResize({
      navbar: { min: 100, max: 220 },
      aside: { min: 60, max: 160 },
      header: { min: 40, max: 120 },
      footer: { min: 40, max: 120 },
      onResizeEnd: (next) => {
        resizeHeard.onResizeEnd(next);
        setSizes(next);
      },
    });
    return (
      <AppShell {...args} resize={resize}>
        <AppShell.Header p="md">Osechi Tours</AppShell.Header>
        <AppShell.Navbar p="md" aria-label="Pages">
          Orders
        </AppShell.Navbar>
        <AppShell.Main>
          <Stack align="flex-start">
            <Text data-testid="sizes">{JSON.stringify(sizes())}</Text>
            <Button onClick={() => resize.resetAll()}>First sizes</Button>
          </Stack>
        </AppShell.Main>
        <AppShell.Aside p="md" aria-label="On this page">
          Outline
        </AppShell.Aside>
        <AppShell.Footer p="md">60 orders</AppShell.Footer>
      </AppShell>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    resizeHeard.onResizeEnd.mockClear();
    const handle = canvas.getByRole("separator", { name: "Resize navbar" });
    await expect(canvas.getAllByRole("separator")).toHaveLength(4);
    handle.focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expect(boxOf(canvasElement, "navbar").width).toBe(190);
    await expect(resizeHeard.onResizeEnd).toHaveBeenLastCalledWith({ navbar: 190 });
    await expect(handle).toHaveAttribute("aria-valuenow", "190");
    await userEvent.dblClick(handle);
    await expect(boxOf(canvasElement, "navbar").width).toBe(140);
  },
};

export const DragToCollapse: Story = {
  args: { navbar: { width: 140, breakpoint: beside } },
  render: (args) => {
    const [collapsed, setCollapsed] = createSignal(false);
    const resize = createAppShellResize({
      navbar: { min: 100, max: 220, collapseThreshold: 80 },
      onCollapseChange: (section, isCollapsed) => {
        resizeHeard.onCollapseChange(section, isCollapsed);
        setCollapsed(isCollapsed);
      },
    });
    return (
      <AppShell
        {...args}
        navbar={{ width: 140, breakpoint: beside, collapsed: { desktop: collapsed() } }}
        resize={resize}
      >
        <AppShell.Header p="md">Osechi Tours</AppShell.Header>
        <AppShell.Navbar p="md" aria-label="Pages">
          Orders
        </AppShell.Navbar>
        <AppShell.Main>
          <Button onClick={() => setCollapsed(false)}>Show the pages</Button>
        </AppShell.Main>
      </AppShell>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    resizeHeard.onCollapseChange.mockClear();
    canvas.getByRole("separator").focus();
    await userEvent.keyboard("{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}");
    await expect(resizeHeard.onCollapseChange).toHaveBeenLastCalledWith("navbar", true);
    await waitFor(() => expect(styleOf(canvasElement, "navbar").visibility).toBe("hidden"));
    await userEvent.click(canvas.getByRole("button", { name: "Show the pages" }));
    await waitFor(() => expect(styleOf(canvasElement, "navbar").visibility).toBe("visible"));
  },
};
