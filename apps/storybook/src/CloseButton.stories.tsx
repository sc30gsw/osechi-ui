import { CloseButton } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: CloseButton,
  argTypes: argTypesOf(CloseButton),
  args: { "aria-label": "Close", onClick: fn() },
} satisfies ComponentMeta<typeof CloseButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Close" });
    await expect(button).toHaveAttribute("type", "button");
    await expect(button).toHaveAttribute("data-variant", "subtle");
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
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

export const EveryVariant: Story = everyValueOf(meta, "variant", {
  alike: [
    {
      values: ["subtle", "transparent"],
      because: { kind: "design", reason: "subtle differs from transparent only while hovered" },
    },
  ],
});

export const EveryDisabled: Story = everyValueOf(meta, "disabled");
