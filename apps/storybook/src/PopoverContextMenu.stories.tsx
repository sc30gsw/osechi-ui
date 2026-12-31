import { Box, Button, Popover, Stack } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fireEvent, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn, drawnUntil } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const area = "Right-click here, or hold a finger";

const meta = {
  component: Popover.ContextMenu,
  argTypes: argTypesOf(Popover.ContextMenu),
  args: { children: undefined },
  render: (args) => (
    <Popover>
      <Popover.ContextMenu {...args}>
        {args.children ?? (
          <Box bd="1px dashed" p="xl" maw="24rem">
            {area}
          </Box>
        )}
      </Popover.ContextMenu>
      <Popover.Dropdown aria-label="Actions">
        <Stack gap="xs">
          <Button variant="subtle">Rename</Button>
          <Button variant="subtle">Move to the bin</Button>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  ),
} satisfies ComponentMeta<typeof Popover.ContextMenu>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const menu = () => screen.queryByRole("dialog", { name: "Actions" });

const settling = { timeout: 3000 };

async function shownMenu(): Promise<HTMLElement> {
  const found = await screen.findByRole("dialog", { name: "Actions" }, settling);
  await drawnIn(found);
  return found;
}

async function opensAt(element: HTMLElement, across: number, down: number): Promise<void> {
  const box = element.getBoundingClientRect();
  const [clientX, clientY] = [box.left + across, box.top + down];
  await fireEvent.contextMenu(element, { button: 2, clientX, clientY });
  const found = await shownMenu();
  await drawnUntil(
    () => Math.round(found.getBoundingClientRect().top) === Math.round(clientY + 8),
    "the menu is still not at the pointer",
  );
}

export const AtThePointer: Story = {
  args: { class: "actions", disabled: false },
  play: async ({ canvas }) => {
    const element = canvas.getByText(area);
    await expect(element).toHaveClass("actions");
    await opensAt(element, 40, 20);
    await expect(element).toHaveAttribute("data-expanded", "true");
    await opensAt(element, 120, 50);
    await userEvent.click(element);
    await waitFor(() => expect(menu()).toBeNull(), settling);
  },
};

async function touch(element: HTMLElement, type: "touchstart" | "touchend"): Promise<void> {
  const box = element.getBoundingClientRect();
  const finger = { clientX: box.left + 40, clientY: box.top + 20 };
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, {
    touches: type === "touchend" ? [] : [finger],
    changedTouches: [finger],
  });
  await fireEvent(element, event);
}

export const HeldByAFinger: Story = {
  args: { longPressDelay: 100 },
  play: async ({ canvas }) => {
    const element = canvas.getByText(area);
    await touch(element, "touchstart");
    await shownMenu();
    await touch(element, "touchend");
    await shownMenu();
  },
};

export const LeftToTheBrowser: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const element = canvas.getByText(area);
    const wasLeftToTheBrowser = await fireEvent.contextMenu(element);
    await expect(wasLeftToTheBrowser).toBe(true);
    await expect(menu()).toBeNull();
  },
};

export const AFunctionOfItsProps: Story = {
  args: {
    children: (props) => (
      <Box {...props} bd="1px dashed" p="xl">
        {area}
      </Box>
    ),
  },
  play: async ({ canvas }) => {
    await opensAt(canvas.getByText(area), 40, 20);
  },
};
