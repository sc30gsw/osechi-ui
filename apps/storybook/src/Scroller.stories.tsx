import { Badge, Button, Group, Scroller, type ScrollerProps, Tabs } from "@osechi/core";
import { For } from "solid-js";
import { expect, userEvent, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const teas = [
  "Sencha",
  "Gyokuro",
  "Matcha",
  "Hojicha",
  "Genmaicha",
  "Bancha",
  "Kukicha",
  "Tencha",
  "Mecha",
  "Konacha",
];

const meta = {
  component: Scroller,
  argTypes: argTypesOf(Scroller),
  args: { maw: 400 },
  render: (args: ScrollerProps) => (
    <Scroller {...args}>
      {args.children ?? (
        <Group gap="xs" wrap="nowrap">
          <For each={teas}>{(tea) => <Button variant="default">{tea}</Button>}</For>
        </Group>
      )}
    </Scroller>
  ),
} satisfies ComponentMeta<typeof Scroller>;

export default meta;

type Story = ComponentStory<typeof meta>;

const containerIn = (canvasElement: HTMLElement) => {
  const container = canvasElement.querySelector(`.${Scroller.classes.container}`);
  if (container === null) throw new Error("the scroller has no container");
  return container;
};

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const later = await canvas.findByRole("button", { name: "Scroll right" });
    await expect(canvas.queryByRole("button", { name: "Scroll left" })).toBeNull();
    await userEvent.click(later);
    await waitFor(() => expect(containerIn(canvasElement).scrollLeft).toBe(200));
    await expect(canvas.getByRole("button", { name: "Scroll left" })).toBeVisible();
  },
};

export const Draggable: Story = {
  args: { draggable: true },
  play: async ({ canvasElement }) => {
    await expect(containerIn(canvasElement)).toHaveAttribute("data-draggable");
  },
};

export const NotDraggable: Story = {
  args: { draggable: false },
  play: async ({ canvasElement }) => {
    await expect(containerIn(canvasElement)).not.toHaveAttribute("data-draggable");
  },
};

export const ScrollAmount: Story = {
  args: { scrollAmount: 100 },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Scroll right" }));
    await waitFor(() => expect(containerIn(canvasElement).scrollLeft).toBe(100));
  },
};

export const ControlSize: Story = {
  args: { controlSize: "xl" },
  play: async ({ canvas }) => {
    const later = await canvas.findByRole("button", { name: "Scroll right" });
    await expect(getComputedStyle(later).width).toBe("70px");
  },
};

export const Icons: Story = {
  args: { startControlIcon: "←", endControlIcon: "→", showStartControl: true },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("button", { name: "Scroll right" })).toHaveTextContent(
      "→",
    );
    await expect(canvas.getByRole("button", { name: "Scroll left" })).toHaveTextContent("←");
  },
};

export const WithoutControls: Story = {
  args: { withControls: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByRole("button", { name: /^Scroll/ })).toHaveLength(0);
  },
};

export const BothControls: Story = {
  args: { children: "Three teas", showStartControl: true, showEndControl: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Scroll left" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Scroll right" })).toBeVisible();
  },
};

export const ControlsOnlyWhereContentWaits: Story = {
  args: { withControls: true, showStartControl: false, showEndControl: false },
  play: async ({ canvas }) => {
    await drawnIn(await canvas.findByRole("button", { name: "Scroll right" }));
    await expect(canvas.queryByRole("button", { name: "Scroll left" })).toBeNull();
  },
};

export const ControlProps: Story = {
  args: {
    showStartControl: true,
    showEndControl: true,
    startControlProps: { "aria-label": "Earlier teas", style: { opacity: "0.4" } },
    endControlProps: { "aria-label": "Later teas", style: { opacity: "0.4" } },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Earlier teas" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Later teas" })).toBeVisible();
  },
};

export const EdgeGradientColor: Story = {
  args: { bg: "blue.1", edgeGradientColor: "blue.1" },
  play: async ({ canvas, canvasElement }) => {
    const root = canvasElement.querySelector(`.${Scroller.classes.root}`);
    if (root === null) throw new Error("the scroller has no root");
    const later = await canvas.findByRole("button", { name: "Scroll right" });
    await expect(getComputedStyle(later).backgroundImage).toContain(
      getComputedStyle(root).backgroundColor,
    );
  },
};

export const NothingInItTakesFocus: Story = {
  args: { attributes: { container: { tabindex: 0 } } },
  render: (args: ScrollerProps) => (
    <Scroller {...args}>
      <Group gap="xs" wrap="nowrap">
        <For each={teas}>
          {(tea) => (
            <Badge size="lg" miw="fit-content">
              {tea}
            </Badge>
          )}
        </For>
      </Group>
    </Scroller>
  ),
  play: async ({ canvasElement }) => {
    const container = containerIn(canvasElement);
    await userEvent.tab();
    await expect(container).toHaveFocus();
  },
};

export const WithTabs: Story = {
  render: (args: ScrollerProps) => (
    <Tabs defaultValue="Sencha">
      <Scroller {...args}>
        <Tabs.List style={{ "flex-wrap": "nowrap" }}>
          <For each={teas}>{(tea) => <Tabs.Tab value={tea}>{tea}</Tabs.Tab>}</For>
        </Tabs.List>
      </Scroller>
      <For each={teas}>{(tea) => <Tabs.Panel value={tea}>{tea} is a tea.</Tabs.Panel>}</For>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const last = canvas.getByRole("tab", { name: "Konacha" });
    await expect(canvas.queryByRole("button", { name: "Scroll left" })).toBeNull();
    last.focus();
    const earlier = await canvas.findByRole("button", { name: "Scroll left" });
    await drawnIn(earlier);
    await userEvent.click(last);
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("Konacha is a tea.");
  },
};
