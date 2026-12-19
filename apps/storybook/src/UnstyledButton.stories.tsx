import { UnstyledButton } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { clickedOnceWith } from "#/story-plays.ts";

const meta = {
  component: UnstyledButton,
  argTypes: argTypesOf(UnstyledButton),
  args: { children: "Action", onClick: fn() },
} satisfies ComponentMeta<typeof UnstyledButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: clickedOnceWith("Action", { type: "button" }),
};

export const SubmitType: Story = {
  args: { type: "submit", children: "Submit" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Submit" })).toHaveAttribute("type", "submit");
  },
};

export const AsALink: Story = {
  render: () => (
    <UnstyledButton component="a" href="#unstyled-link">
      Link action
    </UnstyledButton>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Link action" });
    await expect(link).not.toHaveAttribute("type");
    await expect(link).toHaveAttribute("href", "#unstyled-link");
  },
};

export const RenderRoot: Story = {
  render: () => (
    <UnstyledButton renderRoot={(root) => <a href="#render-root" {...root} />}>
      Rendered root link
    </UnstyledButton>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Rendered root link" })).toHaveAttribute(
      "href",
      "#render-root",
    );
  },
};
