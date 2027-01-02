import { Box, Button, FloatingWindow, type FloatingWindowProps } from "@osechi/core";
import { expect, fireEvent, fn, screen, userEvent, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const windowed = () => screen.getByRole("group", { name: "Notes" });
const handle = () => screen.getByRole("separator");

const placeOf = (element: Element) => {
  const { left, top } = element.getBoundingClientRect();
  return [Math.round(left), Math.round(top)];
};

const sizeOf = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return [Math.round(width), Math.round(height)];
};

const dragBy = async (part: Element, x: number, y: number) => {
  const [left = 0, top = 0] = placeOf(part);
  const from = { clientX: left + 4, clientY: top + 4 };
  await fireEvent.mouseDown(part, from);
  await fireEvent.mouseMove(document, { clientX: from.clientX + x, clientY: from.clientY + y });
  await fireEvent.mouseUp(document);
};

const pullBy = async (x: number, y: number) => {
  await fireEvent.pointerDown(handle(), { clientX: 200, clientY: 200 });
  await fireEvent.pointerMove(document, { clientX: 200 + x, clientY: 200 + y });
  await fireEvent.pointerUp(document, { clientX: 200 + x, clientY: 200 + y });
};

const dimensions = {
  initialWidth: 240,
  minWidth: 160,
  maxWidth: 320,
  initialHeight: 140,
  minHeight: 100,
  maxHeight: 220,
};

const withAHandle = (args: FloatingWindowProps) => (
  <FloatingWindow {...args}>
    {args.children}
    <FloatingWindow.ResizeHandle />
  </FloatingWindow>
);

/** The window is over the page wherever it is written. Give it a name, as the arrow keys move it while it has the focus. */
const meta = {
  component: FloatingWindow,
  argTypes: argTypesOf(FloatingWindow),
  args: { "aria-label": "Notes", withinPortal: false, p: "md" },
  decorators: [
    (Story) => (
      <Box h={280}>
        <Story />
      </Box>
    ),
  ],
  render: (args: FloatingWindowProps) => (
    <FloatingWindow {...args} initialPosition={args.initialPosition ?? { top: 40, left: 40 }}>
      {args.children ?? "Drag this window, or press an arrow key"}
    </FloatingWindow>
  ),
} satisfies ComponentMeta<typeof FloatingWindow>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onPositionChange: fn(), onDragStart: fn(), onDragEnd: fn() },
  play: async ({ args }) => {
    await waitFor(() => expect(placeOf(windowed())).toEqual([40, 40]));
    await dragBy(windowed(), 30, 20);
    await waitFor(() => expect(placeOf(windowed())).toEqual([70, 60]));
    await expect(args.onPositionChange).toHaveBeenLastCalledWith({ x: 70, y: 60 });
    await expect(args.onDragStart).toHaveBeenCalledOnce();
    await expect(args.onDragEnd).toHaveBeenCalledOnce();
  },
};

export const ByKeyboard: Story = {
  args: { enabled: true },
  play: async () => {
    await userEvent.tab();
    await expect(windowed()).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{Shift>}{ArrowDown}{/Shift}");
    await waitFor(() => expect(placeOf(windowed())).toEqual([50, 90]));
  },
};

export const ItCannotMove: Story = {
  args: { enabled: false },
  play: async () => {
    await expect(windowed()).not.toHaveAttribute("tabindex");
    await dragBy(windowed(), 30, 20);
    await expect(placeOf(windowed())).toEqual([40, 40]);
  },
};

export const AlongOneAxis: Story = {
  args: { axis: "x" },
  play: async () => {
    await dragBy(windowed(), 30, 20);
    await waitFor(() => expect(placeOf(windowed())).toEqual([70, 40]));
  },
};

export const AlongTheOtherAxis: Story = {
  args: { axis: "y" },
  play: async () => {
    await dragBy(windowed(), 30, 20);
    await waitFor(() => expect(placeOf(windowed())).toEqual([40, 60]));
  },
};

export const InsideTheViewport: Story = {
  args: { constrainToViewport: true, constrainOffset: 16 },
  play: async () => {
    await dragBy(windowed(), -500, -500);
    await waitFor(() => expect(placeOf(windowed())).toEqual([16, 16]));
  },
};

export const OutOfTheViewport: Story = {
  args: { constrainToViewport: false },
  play: async () => {
    await dragBy(windowed(), -60, 0);
    await waitFor(() => expect(placeOf(windowed())).toEqual([-20, 40]));
  },
};

export const InitialPosition: Story = {
  args: { initialPosition: { bottom: 20, right: 30 } },
  play: async () => {
    const { clientWidth, clientHeight } = document.documentElement;
    await waitFor(() => {
      const { bottom, right } = windowed().getBoundingClientRect();
      return expect([clientHeight - bottom, clientWidth - right].map(Math.round)).toEqual([20, 30]);
    });
  },
};

export const ByItsTitle: Story = {
  args: {
    dragHandleSelector: "[data-title]",
    excludeDragHandleSelector: "button",
  },
  render: (args) => (
    <FloatingWindow {...args} initialPosition={{ top: 40, left: 40 }}>
      <Box data-title style={{ cursor: "move" }}>
        <span aria-hidden="true">⠿ </span>
        <span>Shopping</span> <Button size="xs">Add</Button>
      </Box>
      Rice, miso, tea
    </FloatingWindow>
  ),
  play: async () => {
    await dragBy(windowed(), 30, 20);
    await dragBy(screen.getByRole("button", { name: "Add" }), 30, 20);
    await expect(placeOf(windowed())).toEqual([40, 40]);
    await dragBy(screen.getByText("Shopping"), 30, 20);
    await waitFor(() => expect(placeOf(windowed())).toEqual([70, 60]));
  },
};

export const MovedByTheApp: Story = {
  render: (args) => {
    const move: { to?: (edges: { top: number; left: number }) => void } = {};
    return (
      <>
        <Button onClick={() => move.to?.({ top: 100, left: 120 })}>Move the notes</Button>
        <FloatingWindow
          {...args}
          initialPosition={{ top: 60, left: 20 }}
          setPositionRef={(setPosition) => (move.to = setPosition)}
        >
          Notes
        </FloatingWindow>
      </>
    );
  },
  play: async () => {
    await userEvent.click(screen.getByRole("button", { name: "Move the notes" }));
    await waitFor(() => expect(placeOf(windowed())).toEqual([120, 100]));
  },
};

export const Resizable: Story = {
  args: {
    dimensions,
    onResizeStart: fn(),
    onSizeChange: fn(),
    onResizeEnd: fn(),
    initialPosition: { top: 20, left: 20 },
    children: "Drag the corner",
  },
  render: withAHandle,
  play: async ({ args }) => {
    await expect(sizeOf(windowed())).toEqual([240, 140]);
    await pullBy(30, 20);
    await waitFor(() => expect(sizeOf(windowed())).toEqual([270, 160]));
    await expect(args.onResizeStart).toHaveBeenCalledOnce();
    await expect(args.onSizeChange).toHaveBeenLastCalledWith({ width: 270, height: 160 });
    await expect(args.onResizeEnd).toHaveBeenCalledOnce();
    await pullBy(2000, 2000);
    await waitFor(() => expect(sizeOf(windowed())).toEqual([320, 220]));
  },
};

export const InPlace: Story = {
  args: { withinPortal: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(windowed())).toBe(true);
  },
};

export const InAPortal: Story = {
  args: { withinPortal: true, portalProps: { reuseTargetNode: false, id: "story-notes-portal" } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(windowed().closest("#story-notes-portal")).not.toBeNull());
    await expect(canvasElement.contains(windowed())).toBe(false);
  },
};

export const ZIndex: Story = {
  args: { zIndex: 10 },
  play: async () => {
    await expect(getComputedStyle(windowed()).zIndex).toBe("10");
  },
};

export const WithBorder: Story = {
  args: { withBorder: true },
  play: async () => {
    await expect(getComputedStyle(windowed()).borderTopStyle).toBe("solid");
  },
};

export const WithoutBorder: Story = {
  args: { withBorder: false },
  play: async () => {
    await expect(getComputedStyle(windowed()).borderTopStyle).toBe("none");
  },
};

export const ShadowAndRadius: Story = {
  args: { shadow: "xl", radius: "xs" },
  play: async () => {
    await expect(getComputedStyle(windowed()).borderTopLeftRadius).toBe("2px");
    await expect(getComputedStyle(windowed()).boxShadow).not.toBe("none");
  },
};

export const AsASection: Story = {
  render: () => (
    <FloatingWindow
      component="section"
      aria-label="Notes"
      withinPortal={false}
      initialPosition={{ top: 40, left: 40 }}
    >
      Drag this section
    </FloatingWindow>
  ),
  play: async () => {
    await expect(screen.getByRole("region", { name: "Notes" }).tagName).toBe("SECTION");
  },
};

export const WithItsOwnElement: Story = {
  render: (args) => (
    <FloatingWindow
      {...args}
      initialPosition={{ top: 40, left: 40 }}
      renderRoot={(root) => <section data-notes {...root} />}
    >
      Drag this element
    </FloatingWindow>
  ),
  play: async () => {
    await expect(screen.getByRole("region", { name: "Notes" })).toHaveAttribute("data-notes");
  },
};
