import { Breadcrumbs, Button, Link, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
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
