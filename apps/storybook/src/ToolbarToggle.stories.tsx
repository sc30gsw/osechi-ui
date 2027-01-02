import { Toolbar } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Toolbar.Toggle,
  argTypes: argTypesOf(Toolbar.Toggle),
  args: { children: "Bold", autoWidth: true },
  render: (args) => (
    <Toolbar aria-label="Text formatting">
      <Toolbar.Toggle {...args} />
    </Toolbar>
  ),
} satisfies ComponentMeta<typeof Toolbar.Toggle>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { active: false, disabled: false, onClick: fn() },
  play: async ({ args, canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold", pressed: false });
    await userEvent.click(toggle);
    await expect(args.onClick).toHaveBeenCalledOnce();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
  },
};

export const Square: Story = {
  args: { autoWidth: false, children: "B", "aria-label": "Bold" },
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Bold" });
    await expect(toggle.offsetWidth).toBe(toggle.offsetHeight);
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Bold" })).toBeDisabled();
  },
};

export const AsALink: Story = {
  render: () => (
    <Toolbar aria-label="Text formatting">
      <Toolbar.Toggle component="a" href="#as-a-link" autoWidth>
        Help
      </Toolbar.Toggle>
    </Toolbar>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Help" })).toHaveAttribute("href", "#as-a-link");
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <Toolbar aria-label="Text formatting">
      <Toolbar.Toggle autoWidth renderRoot={(root) => <a href="#rendered-as-a-link" {...root} />}>
        Help
      </Toolbar.Toggle>
    </Toolbar>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Help" })).toHaveAttribute(
      "href",
      "#rendered-as-a-link",
    );
  },
};

const everyActive = everyValueOf(meta, "active");
export const EveryActive: Story = { ...everyActive, play: everyActive.play };

const everyDisabled = everyValueOf(meta, "disabled", { args: { active: true } });
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyAutoWidth = everyValueOf(meta, "autoWidth", {
  args: { children: "Bold and italic" },
  within: { padding: "0 4rem" },
});
export const EveryAutoWidth: Story = { ...everyAutoWidth, play: everyAutoWidth.play };
