import { CloseButton } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { clickedOnceWith, subtleLikeTransparent } from "#/story-plays.ts";

const meta = {
  component: CloseButton,
  argTypes: argTypesOf(CloseButton),
  args: { "aria-label": "Close", onClick: fn() },
} satisfies ComponentMeta<typeof CloseButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: clickedOnceWith("Close", { type: "button", "data-variant": "subtle" }),
};

export const Transparent: Story = {
  args: { variant: "transparent" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Close" });
    await expect(button).toHaveAttribute("data-variant", "transparent");
  },
};

export const CustomSizeAndIconSize: Story = {
  args: { size: "xl", radius: "xs", iconSize: 24 },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Close" });
    await expect(button).toHaveAttribute("data-size", "xl");
  },
};

export const IconSizeInPercent: Story = {
  args: { size: "xl", iconSize: "50%" },
  play: async ({ canvas }) => {
    const icon = canvas.getByRole("button", { name: "Close" }).querySelector("svg");
    await expect(icon?.getBoundingClientRect().width).toBe(22);
  },
};

export const CustomIcon: Story = {
  render: (args) => <CloseButton {...args} icon="×" />,
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Close" });
    await expect(button).toHaveTextContent("×");
  },
};

export const WithChildren: Story = {
  args: { children: "Dismiss", "aria-label": "Dismiss" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Dismiss" });
    await expect(button).toHaveTextContent("Dismiss");
  },
};

export const AsALink: Story = {
  render: () => <CloseButton component="a" href="#as-a-link" aria-label="Close" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Close" })).toHaveAttribute("href", "#as-a-link");
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <CloseButton
      renderRoot={(root) => <a href="#rendered-as-a-link" {...root} />}
      aria-label="Close"
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Close" })).toHaveAttribute(
      "href",
      "#rendered-as-a-link",
    );
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Close" });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute("data-disabled");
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
