import { Input, InputClearButton } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { clickedOnceWith, subtleLikeTransparent } from "#/story-plays.ts";

const meta = {
  component: InputClearButton,
  argTypes: argTypesOf(InputClearButton),
  args: { "aria-label": "Clear", onClick: fn() },
} satisfies ComponentMeta<typeof InputClearButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: clickedOnceWith("Clear", {
    type: "button",
    "data-variant": "transparent",
    "data-size": "sm",
  }),
};

export const InAnInput: Story = {
  render: (args) => (
    <Input
      aria-label="Search"
      size="lg"
      rightSection={<InputClearButton {...args} />}
      rightSectionPointerEvents="all"
    />
  ),
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Clear" });
    await expect(button, "the Input's size").toHaveAttribute("data-size", "lg");
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Sized: Story = {
  args: { size: "xl" },
  render: (args) => (
    <Input aria-label="Search" size="xs" rightSection={<InputClearButton {...args} />} />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear" }), "its own size").toHaveAttribute(
      "data-size",
      "xl",
    );
  },
};

export const Transparent: Story = {
  args: { variant: "transparent" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear" })).toHaveAttribute(
      "data-variant",
      "transparent",
    );
  },
};

export const Subtle: Story = {
  args: { variant: "subtle" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear" })).toHaveAttribute(
      "data-variant",
      "subtle",
    );
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Clear" });
    await expect(button).toBeDisabled();
    await userEvent.click(button, { pointerEventsCheck: 0 });
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

export const Enabled: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear" })).toBeEnabled();
  },
};

const everyVariant = everyValueOf(meta, "variant", {
  alike: [subtleLikeTransparent],
});
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

export const EveryDisabled: Story = {
  ...everyValueOf(meta, "disabled"),
  play: everyValueOf(meta, "disabled").play,
};

export const AsALink: Story = {
  render: () => <InputClearButton component="a" href="#clear" aria-label="Clear" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Clear" })).toHaveAttribute("href", "#clear");
  },
};

export const RenderRootAsALink: Story = {
  render: () => (
    <InputClearButton aria-label="Clear" renderRoot={(root) => <a {...root} href="#clear" />} />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Clear" })).toHaveAttribute("href", "#clear");
  },
};
