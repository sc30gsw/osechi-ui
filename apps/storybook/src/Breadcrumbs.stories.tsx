import { Breadcrumbs, Button, Link, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, within } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Breadcrumbs,
  argTypes: argTypesOf(Breadcrumbs),
  render: (args) => (
    <Breadcrumbs {...args}>
      <Link href="#home">Home</Link>
      <Link href="#library">Library</Link>
      <Text span inherit aria-current="page">
        Data
      </Text>
    </Breadcrumbs>
  ),
} satisfies ComponentMeta<typeof Breadcrumbs>;

export default meta;

type Story = ComponentStory<typeof meta>;

const separatorsIn = (canvasElement: HTMLElement) => [
  ...canvasElement.querySelectorAll<HTMLElement>(".osechi-Breadcrumbs-separator"),
];

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const TextSeparator: Story = { args: { separator: "/" } };

export const IconSeparator: Story = {
  args: {
    separator: () => (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" stroke-width="1.5" />
      </svg>
    ),
  },
  play: async ({ canvasElement }) => {
    const icons = separatorsIn(canvasElement).map((separator) => separator.querySelector("svg"));
    await expect(icons.map((icon) => icon?.getBoundingClientRect().width)).toEqual([16, 16]);
  },
};

export const WideSeparatorMargin: Story = { args: { separatorMargin: "xl" } };

export const RightToLeft: Story = { args: { dir: "rtl" } };

export const OnAPhone: Story = {
  render: (args) => (
    <div style={{ width: "15rem" }}>
      <Breadcrumbs {...args}>
        <Link href="#workspace">Workspace</Link>
        <Link href="#projects">Projects</Link>
        <Link href="#design-system">Design system</Link>
        <Link href="#components">Components</Link>
        <Text span inherit aria-current="page">
          Breadcrumbs
        </Text>
      </Breadcrumbs>
    </div>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByRole("navigation").getBoundingClientRect();
    const links = canvas.getAllByRole("link").map((link) => link.getBoundingClientRect());
    await expect(Math.max(...links.map(({ right }) => right))).toBeLessThanOrEqual(box.right);
    await expect(new Set(links.map(({ top }) => top)).size).toBeGreaterThan(1);
  },
};

const longPath: Story["render"] = (args) => (
  <div style={{ width: "20rem", "max-width": "100%" }}>
    <Breadcrumbs {...args}>
      <Link href="#workspace">Workspace</Link>
      <Link href="#projects">Projects</Link>
      <Link href="#design-system">Design system</Link>
      <Link href="#components">Components</Link>
      <Text span inherit aria-current="page">
        Breadcrumbs
      </Text>
    </Breadcrumbs>
  </div>
);

const opener = { name: "Show collapsed breadcrumbs" } as const;

export const Collapsed: Story = {
  args: { collapse: true },
  render: longPath,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const nav = canvas.getByRole("navigation");
    await expect(await canvas.findByRole("button", opener)).toBeVisible();
    await expect(nav.scrollWidth).toBe(nav.clientWidth);
    await userEvent.click(canvas.getByRole("button", opener));
    const menu = within(canvasElement.ownerDocument.body);
    const items = await menu.findAllByRole("menuitem");
    await expect(items).toHaveLength(3);
    await userEvent.keyboard("{Escape}");
  },
};

const everyCollapse = everyValueOf(meta, "collapse", {
  within: { width: "8rem" },
  observe: {
    name: "whether a button stands for the breadcrumbs that do not fit",
    of: (container) => [[container.querySelector("button") === null ? "no button" : "a button"]],
  },
});

export const EveryCollapse: Story = { ...everyCollapse, play: everyCollapse.play };

const everyCollapseFrom = everyValueOf(meta, "collapseFrom", {
  args: { collapse: true },
  within: { width: "8rem" },
  observe: {
    name: "what stands first and last in the path",
    of: (container) => {
      const drawn = [...container.querySelectorAll("[data-breadcrumb], button")]
        .filter((each) => each.getClientRects().length > 0)
        .map((each) => (each.localName === "button" ? "the button" : each.textContent));
      return [[drawn.at(0) ?? "none", drawn.at(-1) ?? "none"]];
    },
  },
});

export const EveryCollapseFrom: Story = { ...everyCollapseFrom, play: everyCollapseFrom.play };

export const CollapsedWithAFewestNumber: Story = {
  args: { collapse: true, minVisibleItems: 3 },
  render: longPath,
};

export const CollapsedWithItsOwnButton: Story = {
  args: {
    collapse: true,
    overflowButtonProps: { variant: "light", "aria-label": "More folders" },
    menuProps: { withArrow: true },
  },
  render: longPath,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("button", { name: "More folders" })).toBeVisible();
  },
};

const folders = ["Home", "Library", "Data", "2026"] as const;

export const PathThatChanges: Story = {
  render: (args) => {
    const [depth, setDepth] = createSignal(2);
    return (
      <>
        <Breadcrumbs {...args}>
          <For each={folders.slice(0, depth() - 1)}>
            {(folder, index) => (
              <Link
                href="#path"
                onClick={(event) => {
                  event.preventDefault();
                  setDepth(index() + 1);
                }}
              >
                {folder}
              </Link>
            )}
          </For>
          <Text span inherit aria-current="page">
            {folders[depth() - 1]}
          </Text>
        </Breadcrumbs>
        <Button mt="md" onClick={() => setDepth((last) => Math.min(last + 1, folders.length))}>
          Open the next folder
        </Button>
      </>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(separatorsIn(canvasElement)).toHaveLength(1);
    await userEvent.click(canvas.getByRole("button", { name: "Open the next folder" }));
    await expect(separatorsIn(canvasElement)).toHaveLength(2);
    await userEvent.click(canvas.getByRole("link", { name: "Home" }));
    await expect(separatorsIn(canvasElement)).toHaveLength(0);
    await expect(canvas.getByText("Home")).toHaveAttribute("aria-current", "page");
  },
};
