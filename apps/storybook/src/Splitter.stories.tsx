import {
  Box,
  Button,
  Center,
  Group,
  Splitter,
  type SplitterApi,
  type SplitterPaneSize,
  type SplitterProps,
} from "@osechi/core";
import { createSignal, flush, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const look = { bg: "surface", p: "sm" } as const;

const meta = {
  component: Splitter,
  argTypes: argTypesOf(Splitter),
  args: { h: 200 },
  render: (args) => (
    <Splitter {...args}>
      <Splitter.Pane defaultSize={50} min={20} aria-label="Files" {...look}>
        Files
      </Splitter.Pane>
      <Splitter.Pane defaultSize={50} min={20} {...look}>
        Editor
      </Splitter.Pane>
    </Splitter>
  ),
} satisfies ComponentMeta<typeof Splitter>;

export default meta;

type Story = ComponentStory<typeof meta>;

const all = (element: HTMLElement, part: string) => [
  ...element.querySelectorAll<HTMLElement>(`.osechi-Splitter-${part}`),
];

const first = (element: HTMLElement, part: string) => {
  const [found] = all(element, part);
  if (found === undefined) throw new Error(`no ${part}`);
  return found;
};

const styleOf = (element: Element) => getComputedStyle(element);
const widths = (element: HTMLElement) =>
  all(element, "pane").map((pane) => Math.round(pane.getBoundingClientRect().width));

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { orientation: "horizontal", withHandle: true, onSizeChange: fn() },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const handle = canvas.getByRole("separator", { name: "Files" });
    const [before = 0] = widths(canvasElement);
    await expect(all(canvasElement, "thumb")).toHaveLength(1);
    handle.focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expect(args.onSizeChange).toHaveBeenLastCalledWith([60, 40]);
    await expect(handle).toHaveAttribute("aria-valuenow", "60");
    await expect(widths(canvasElement)[0]).toBeGreaterThan(before);
  },
};

export const CssUnits: Story = {
  render: (args) => (
    <Splitter {...args}>
      <Splitter.Pane defaultSize="240px" min="160px" max="50%" aria-label="Files" {...look}>
        240px
      </Splitter.Pane>
      <Splitter.Pane defaultSize={100} {...look}>
        The rest
      </Splitter.Pane>
    </Splitter>
  ),
  play: async ({ canvasElement }) => {
    await expect(widths(canvasElement)[0]).toBe(240);
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical", h: 320 },
  play: async ({ canvas, canvasElement }) => {
    await expect(styleOf(first(canvasElement, "root")).flexDirection).toBe("column");
    await expect(canvas.getByRole("separator")).toHaveAttribute("aria-orientation", "horizontal");
  },
};

export const InAFrame: Story = {
  args: {
    h: 320,
    bd: "1px solid var(--osechi-color-border)",
    style: { "border-radius": "var(--osechi-radius-lg)", overflow: "hidden" },
  },
  render: (args) => (
    <Splitter {...args}>
      <Splitter.Pane defaultSize={50} min={20} aria-label="One">
        <Center h="100%">One</Center>
      </Splitter.Pane>
      <Splitter.Pane defaultSize={50} min={20}>
        <Splitter orientation="vertical" h="100%">
          <Splitter.Pane defaultSize={25} min={20} aria-label="Two">
            <Center h="100%">Two</Center>
          </Splitter.Pane>
          <Splitter.Pane defaultSize={75} min={20}>
            <Center h="100%">Three</Center>
          </Splitter.Pane>
        </Splitter>
      </Splitter.Pane>
    </Splitter>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(styleOf(first(canvasElement, "root")).borderTopWidth).toBe("1px");
    await expect(canvas.getByRole("separator", { name: "One" })).toBeVisible();
  },
};

export const Collapsible: Story = {
  args: { onCollapseChange: fn() },
  render: (args) => {
    const [api, setApi] = createSignal<SplitterApi>();
    return (
      <>
        <Splitter {...args} splitterRef={(splitter) => setApi(splitter)}>
          <Splitter.Pane defaultSize={30} min={20} collapsible aria-label="Files" {...look}>
            Files
          </Splitter.Pane>
          <Splitter.Pane defaultSize={70} min={30} {...look}>
            Editor
          </Splitter.Pane>
        </Splitter>
        <Group mt="md">
          <Button onClick={() => api()?.toggleCollapse(0)}>Toggle files</Button>
        </Group>
      </>
    );
  },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Toggle files" });
    await userEvent.click(toggle);
    await expect(widths(canvasElement)[0]).toBe(0);
    await expect(first(canvasElement, "pane")).toHaveAttribute("inert");
    await userEvent.click(toggle);
    await expect(widths(canvasElement)[0]).toBeGreaterThan(0);
    await expect(args.onCollapseChange).toHaveBeenLastCalledWith(0, false);
  },
};

const ratios = [
  [30, 70],
  [50, 50],
  [70, 30],
] as const;

export const Controlled: Story = {
  render: (args) => {
    const [sizes, setSizes] = createSignal<readonly SplitterPaneSize[]>([50, 50]);
    const shown = () => sizes().map((size) => Math.round(Number(size)));
    return (
      <>
        <Splitter {...args} sizes={sizes()} onSizeChange={(next) => setSizes(next)}>
          <Splitter.Pane defaultSize={50} min={20} aria-label="Files" {...look}>
            Files, {shown()[0]}%
          </Splitter.Pane>
          <Splitter.Pane defaultSize={50} min={20} {...look}>
            Editor, {shown()[1]}%
          </Splitter.Pane>
        </Splitter>
        <Group mt="md">
          <For each={ratios}>
            {(ratio) => <Button onClick={() => setSizes(ratio)}>{ratio.join(" / ")}</Button>}
          </For>
        </Group>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "30 / 70" }));
    await expect(canvas.getByRole("separator")).toHaveAttribute("aria-valuenow", "30");
    canvas.getByRole("separator").focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByText("Files, 31%")).toBeVisible();
  },
};

const names = ["Files", "Editor", "Preview", "Notes"] as const;

const fourPanes = (args: SplitterProps) => (
  <Splitter {...args}>
    <For each={names}>
      {(name) => (
        <Splitter.Pane defaultSize={25} min={10} aria-label={name} {...look}>
          {name}
        </Splitter.Pane>
      )}
    </For>
  </Splitter>
);

export const MultiplePanes: Story = {
  render: fourPanes,
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("separator").map((handle) => handle.getAttribute("aria-label")),
    ).toEqual(["Files", "Editor", "Preview"]);
  },
};

export const Nested: Story = {
  args: { h: 320 },
  render: (args) => (
    <Splitter {...args}>
      <Splitter.Pane defaultSize={30} min={15} aria-label="Files" {...look}>
        Files
      </Splitter.Pane>
      <Splitter.Pane defaultSize={70} min={30}>
        <Splitter orientation="vertical" h="100%">
          <Splitter.Pane defaultSize={60} min={20} aria-label="Editor" {...look}>
            Editor
          </Splitter.Pane>
          <Splitter.Pane defaultSize={40} min={20} {...look}>
            Terminal
          </Splitter.Pane>
        </Splitter>
      </Splitter.Pane>
    </Splitter>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("separator").map((handle) => handle.getAttribute("aria-orientation")),
    ).toEqual(["vertical", "horizontal"]);
  },
};

const pushesTheFirstHandle =
  (sizes: readonly number[]): NonNullable<Story["play"]> =>
  async ({ args, canvas, userEvent }) => {
    canvas.getByRole("separator", { name: "Files" }).focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowRight}{ArrowRight}{/Shift}");
    await expect(args.onSizeChange).toHaveBeenLastCalledWith(
      sizes.map((size): unknown => expect.closeTo(size, 3)),
    );
  };

export const TakesFromItsNeighbour: Story = {
  args: { onSizeChange: fn() },
  render: fourPanes,
  play: pushesTheFirstHandle([40, 10, 25, 25]),
};

export const RedistributeNearest: Story = {
  args: { redistribute: "nearest", onSizeChange: fn() },
  render: fourPanes,
  play: pushesTheFirstHandle([55, 10, 10, 25]),
};

export const RedistributeEqual: Story = {
  args: { redistribute: "equal", onSizeChange: fn() },
  render: fourPanes,
  play: pushesTheFirstHandle([55, 15, 15, 15]),
};

export const LineSize: Story = {
  args: { lineSize: 8 },
  play: async ({ canvasElement }) => {
    await expect(styleOf(first(canvasElement, "handle")).width).toBe("8px");
  },
};

export const Bar: Story = {
  args: { handleVariant: "bar" },
  play: async ({ canvasElement }) => {
    await expect(styleOf(first(canvasElement, "thumb")).width).toBe("4px");
    await expect(styleOf(first(canvasElement, "thumb")).borderTopWidth).toBe("0px");
  },
};

export const Dots: Story = {
  args: { handleVariant: "dots" },
  play: async ({ canvasElement }) => {
    await expect(styleOf(first(canvasElement, "thumb")).width).toBe("12px");
    await expect(styleOf(first(canvasElement, "thumb")).borderTopWidth).toBe("1px");
  },
};

export const WithoutHandle: Story = {
  args: { withHandle: false },
  play: async ({ canvas, canvasElement }) => {
    await expect(all(canvasElement, "thumb")).toHaveLength(0);
    await expect(canvas.getByRole("separator")).toBeVisible();
  },
};

export const HandleProps: Story = {
  args: {
    getHandleProps: (index) =>
      index === 0
        ? { "aria-label": "Resize the files", bg: "red.6" }
        : { "aria-label": "Fixed", withHandle: false, disabled: true },
  },
  render: (args) => (
    <Splitter {...args}>
      <Splitter.Pane defaultSize={30} {...look}>
        Files
      </Splitter.Pane>
      <Splitter.Pane defaultSize={40} {...look}>
        Editor
      </Splitter.Pane>
      <Splitter.Pane defaultSize={30} {...look}>
        Preview
      </Splitter.Pane>
    </Splitter>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(all(canvasElement, "thumb")).toHaveLength(1);
    await expect(canvas.getByRole("separator", { name: "Fixed" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  },
};

export const HandleColor: Story = {
  args: { handleColor: "blue" },
  play: async ({ canvasElement }) => {
    const { backgroundColor } = styleOf(first(canvasElement, "handle"));
    await expect(backgroundColor).not.toBe(styleOf(first(canvasElement, "thumb")).borderTopColor);
    await expect(styleOf(first(canvasElement, "thumb")).color).toBe(backgroundColor);
  },
};

export const HandleIcon: Story = {
  args: {
    handleIcon: () => <Box w={2} h={24} bg="currentColor" style={{ "border-radius": "1px" }} />,
  },
  play: async ({ canvasElement }) => {
    await expect(first(canvasElement, "thumb").querySelector("svg")).toBeNull();
    await expect(first(canvasElement, "thumb").children).toHaveLength(1);
  },
};

export const WithoutAnIcon: Story = {
  args: { handleIcon: null },
  play: async ({ canvasElement }) => {
    await expect(first(canvasElement, "thumb")).toBeEmptyDOMElement();
  },
};

export const Steps: Story = {
  args: { step: 5, shiftStep: 20, onSizeChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    canvas.getByRole("separator").focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onSizeChange).toHaveBeenLastCalledWith([55, 45]);
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await expect(args.onSizeChange).toHaveBeenLastCalledWith([35, 65]);
  },
};

export const ResetOnDoubleClick: Story = {
  args: { resetOnDoubleClick: true, onSizeChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const handle = canvas.getByRole("separator");
    handle.focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await userEvent.dblClick(handle);
    await expect(args.onSizeChange).toHaveBeenLastCalledWith([50, 50]);
  },
};

export const KeepsItsSizesOnDoubleClick: Story = {
  args: { resetOnDoubleClick: false, onSizeChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const handle = canvas.getByRole("separator");
    handle.focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await userEvent.dblClick(handle);
    await expect(args.onSizeChange).toHaveBeenLastCalledWith([60, 40]);
  },
};

export const TellsOfADrag: Story = {
  args: { onResizeStart: fn(), onResizeEnd: fn() },
  play: async ({ args, canvas, canvasElement }) => {
    const handle = canvas.getByRole("separator");
    const { x, y } = handle.getBoundingClientRect();
    const at = (type: string, by: number) =>
      new PointerEvent(type, {
        bubbles: true,
        button: 0,
        cancelable: true,
        clientX: x + by,
        clientY: y + 10,
        isPrimary: true,
        pointerId: 1,
      });
    handle.dispatchEvent(at("pointerdown", 0));
    flush();
    await expect(first(canvasElement, "thumb")).toHaveAttribute("data-active");
    handle.dispatchEvent(at("pointermove", 40));
    await waitFor(() => expect(args.onResizeStart).toHaveBeenCalledWith(0));
    handle.dispatchEvent(at("pointerup", 40));
    await waitFor(() => expect(args.onResizeEnd).toHaveBeenCalledOnce());
  },
};
