import { Button, Popover } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Popover.Target,
  argTypes: argTypesOf(Popover.Target),
  args: { children: undefined },
  render: (args) => (
    <Popover>
      <Popover.Target {...args}>{args.children ?? <Button>Show details</Button>}</Popover.Target>
      <Popover.Dropdown>Ships in two days</Popover.Dropdown>
    </Popover>
  ),
} satisfies ComponentMeta<typeof Popover.Target>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const settling = { timeout: 3000 };

const isShown = () =>
  waitFor(
    () => expect(screen.getByText("Ships in two days", { selector: "div" })).toBeVisible(),
    settling,
  );

export const AnElement: Story = {
  args: { class: "ships" },
  play: async ({ canvas }) => {
    const target = canvas.getByRole("button", { name: "Show details" });
    await expect(target).toHaveClass("ships");
    await userEvent.click(target);
    await expect(target).toHaveAttribute("aria-expanded", "true");
    await isShown();
  },
};

export const AFunctionOfItsProps: Story = {
  args: {
    children: (props) => <Button {...props}>Show details</Button>,
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show details" }));
    await isShown();
  },
};

export const OpensADialog: Story = {
  args: { popupType: "dialog" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Show details" })).toHaveAttribute(
      "aria-haspopup",
      "dialog",
    );
  },
};

export const OpensAGrid: Story = {
  args: { popupType: "grid" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Show details" })).toHaveAttribute(
      "aria-haspopup",
      "grid",
    );
  },
};

export const OpensAListbox: Story = {
  args: { popupType: "listbox" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Show details" })).toHaveAttribute(
      "aria-haspopup",
      "listbox",
    );
  },
};

export const OpensAMenu: Story = {
  args: { popupType: "menu" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Show details" })).toHaveAttribute(
      "aria-haspopup",
      "menu",
    );
  },
};

export const OpensATree: Story = {
  args: { popupType: "tree" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Show details" })).toHaveAttribute(
      "aria-haspopup",
      "tree",
    );
  },
};
