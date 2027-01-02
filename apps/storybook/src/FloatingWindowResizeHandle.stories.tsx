import { Box, FloatingWindow, type FloatingWindowResizeHandleProps } from "@osechi/core";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const windowed = () => screen.getByRole("group", { name: "Notes" });
const handle = () => screen.getByRole("separator", { name: "Resize the notes" });

const sizes = {
  both: {
    initialWidth: 240,
    minWidth: 160,
    maxWidth: 320,
    initialHeight: 140,
    minHeight: 100,
    maxHeight: 220,
  },
  width: { initialWidth: 240, minWidth: 160, maxWidth: 320 },
  height: { initialHeight: 140, minHeight: 100, maxHeight: 220 },
};

const inAWindow = (resizes: keyof typeof sizes) => (args: FloatingWindowResizeHandleProps) => (
  <Box h={280}>
    <FloatingWindow
      aria-label="Notes"
      withinPortal={false}
      initialPosition={{ top: 20, left: 20 }}
      p="md"
      dimensions={sizes[resizes]}
    >
      Drag the corner, or press an arrow key on it
      <FloatingWindow.ResizeHandle {...args} />
    </FloatingWindow>
  </Box>
);

/** The handle changes the sides that `dimensions` of the window names. With no children it draws a grip. */
const meta = {
  component: FloatingWindow.ResizeHandle,
  argTypes: argTypesOf(FloatingWindow.ResizeHandle),
  args: { "aria-label": "Resize the notes" },
  render: inAWindow("both"),
} satisfies ComponentMeta<typeof FloatingWindow.ResizeHandle>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async () => {
    await userEvent.tab();
    await userEvent.tab();
    await expect(handle()).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowDown}");
    await waitFor(() => expect(windowed().getBoundingClientRect().width).toBe(250));
    await expect(windowed().getBoundingClientRect().height).toBe(150);
    await userEvent.keyboard("{Home}");
    await waitFor(() => expect(handle()).toHaveAttribute("aria-valuenow", "160"));
    await userEvent.keyboard("{End}");
    await waitFor(() => expect(handle()).toHaveAttribute("aria-valuenow", "320"));
  },
};

export const WidthAlone: Story = {
  render: inAWindow("width"),
  play: async () => {
    await expect(getComputedStyle(handle()).cursor).toBe("ew-resize");
    await expect(handle()).toHaveAttribute("aria-orientation", "vertical");
  },
};

export const HeightAlone: Story = {
  render: inAWindow("height"),
  play: async () => {
    await expect(getComputedStyle(handle()).cursor).toBe("ns-resize");
    await expect(handle()).toHaveAttribute("aria-valuenow", "140");
  },
};

export const AGripOfItsOwn: Story = {
  args: { children: "↘" },
  play: async () => {
    await expect(handle()).toHaveTextContent("↘");
    await expect(getComputedStyle(handle(), "::after").content).toBe("none");
  },
};
