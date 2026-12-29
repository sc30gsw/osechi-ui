import { Input } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, waitFor, userEvent } from "storybook/test";
import { inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Input,
  argTypes: argTypesOf(Input),
  args: { "aria-label": "Email", type: "email", placeholder: "you@example.com" },
} satisfies ComponentMeta<typeof Input>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({ error: true, success: true });

export const Typed: Story = { ...input.Typed, play: input.Typed.play };

export const Disabled: Story = { ...input.Disabled, play: input.Disabled.play };

export const Enabled: Story = { ...input.Enabled, play: input.Enabled.play };

export const DefaultVariant: Story = { ...input.DefaultVariant, play: input.DefaultVariant.play };

export const FilledVariant: Story = { ...input.FilledVariant, play: input.FilledVariant.play };

export const UnstyledVariant: Story = {
  ...input.UnstyledVariant,
  play: input.UnstyledVariant.play,
};

export const LoadingOnTheRight: Story = {
  ...input.LoadingOnTheRight,
  play: input.LoadingOnTheRight.play,
};

export const LoadingOnTheLeft: Story = {
  ...input.LoadingOnTheLeft,
  play: input.LoadingOnTheLeft.play,
};

export const NotLoading: Story = { ...input.NotLoading, play: input.NotLoading.play };

export const Sections: Story = { ...input.Sections, play: input.Sections.play };

export const PropsOfTheSectionsAndTheRoot: Story = {
  ...input.PropsOfTheSectionsAndTheRoot,
  play: input.PropsOfTheSectionsAndTheRoot.play,
};

export const Pointer: Story = { ...input.Pointer, play: input.Pointer.play };

export const NotPointer: Story = { ...input.NotPointer, play: input.NotPointer.play };

export const Multiline: Story = { ...input.Multiline, play: input.Multiline.play };

export const SingleLine: Story = { ...input.SingleLine, play: input.SingleLine.play };

export const WithErrorStyles: Story = {
  ...input.WithErrorStyles,
  play: input.WithErrorStyles.play,
};

export const WithoutErrorStyles: Story = {
  ...input.WithoutErrorStyles,
  play: input.WithoutErrorStyles.play,
};

export const WithSuccessStyles: Story = {
  ...input.WithSuccessStyles,
  play: input.WithSuccessStyles.play,
};

export const WithoutSuccessStyles: Story = {
  ...input.WithoutSuccessStyles,
  play: input.WithoutSuccessStyles.play,
};

export const Invalid: Story = {
  args: { error: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  },
};

export const Valid: Story = {
  args: { error: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "aria-invalid",
    );
  },
};

export const Succeeded: Story = {
  args: { success: true },
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Email" });
    await expect(input).toHaveAttribute("data-success");
    const teal = canvasElement.appendChild(document.createElement("span"));
    teal.style.color = "var(--osechi-color-teal-8)";
    const { color } = getComputedStyle(teal);
    teal.remove();
    await waitFor(() => expect(getComputedStyle(input).outlineColor).toBe(color));
  },
};

export const NotSucceeded: Story = {
  args: { success: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "data-success",
    );
  },
};

export const Required: Story = {
  args: { required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toBeRequired();
  },
};

export const NotRequired: Story = {
  args: { required: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toBeRequired();
  },
};

export const WithAria: Story = {
  args: { error: true, withAria: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid");
  },
};

export const WithoutAria: Story = {
  args: { error: true, withAria: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "aria-invalid",
    );
  },
};

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = {
  ...pointerEventsOf("left", "-moz-initial"),
  play: pointerEventsOf("left", "-moz-initial").play,
};
export const LeftSectionAll: Story = {
  ...pointerEventsOf("left", "all"),
  play: pointerEventsOf("left", "all").play,
};
export const LeftSectionAuto: Story = {
  ...pointerEventsOf("left", "auto"),
  play: pointerEventsOf("left", "auto").play,
};
export const LeftSectionFill: Story = {
  ...pointerEventsOf("left", "fill"),
  play: pointerEventsOf("left", "fill").play,
};
export const LeftSectionInherit: Story = {
  ...pointerEventsOf("left", "inherit"),
  play: pointerEventsOf("left", "inherit").play,
};
export const LeftSectionInitial: Story = {
  ...pointerEventsOf("left", "initial"),
  play: pointerEventsOf("left", "initial").play,
};
export const LeftSectionNone: Story = {
  ...pointerEventsOf("left", "none"),
  play: pointerEventsOf("left", "none").play,
};
export const LeftSectionPainted: Story = {
  ...pointerEventsOf("left", "painted"),
  play: pointerEventsOf("left", "painted").play,
};
export const LeftSectionRevert: Story = {
  ...pointerEventsOf("left", "revert"),
  play: pointerEventsOf("left", "revert").play,
};
export const LeftSectionRevertLayer: Story = {
  ...pointerEventsOf("left", "revert-layer"),
  play: pointerEventsOf("left", "revert-layer").play,
};
export const LeftSectionStroke: Story = {
  ...pointerEventsOf("left", "stroke"),
  play: pointerEventsOf("left", "stroke").play,
};
export const LeftSectionUnset: Story = {
  ...pointerEventsOf("left", "unset"),
  play: pointerEventsOf("left", "unset").play,
};
export const LeftSectionVisible: Story = {
  ...pointerEventsOf("left", "visible"),
  play: pointerEventsOf("left", "visible").play,
};
export const LeftSectionVisibleFill: Story = {
  ...pointerEventsOf("left", "visibleFill"),
  play: pointerEventsOf("left", "visibleFill").play,
};
export const LeftSectionVisiblePainted: Story = {
  ...pointerEventsOf("left", "visiblePainted"),
  play: pointerEventsOf("left", "visiblePainted").play,
};
export const LeftSectionVisibleStroke: Story = {
  ...pointerEventsOf("left", "visibleStroke"),
  play: pointerEventsOf("left", "visibleStroke").play,
};
export const RightSectionMozInitial: Story = {
  ...pointerEventsOf("right", "-moz-initial"),
  play: pointerEventsOf("right", "-moz-initial").play,
};
export const RightSectionAll: Story = {
  ...pointerEventsOf("right", "all"),
  play: pointerEventsOf("right", "all").play,
};
export const RightSectionAuto: Story = {
  ...pointerEventsOf("right", "auto"),
  play: pointerEventsOf("right", "auto").play,
};
export const RightSectionFill: Story = {
  ...pointerEventsOf("right", "fill"),
  play: pointerEventsOf("right", "fill").play,
};
export const RightSectionInherit: Story = {
  ...pointerEventsOf("right", "inherit"),
  play: pointerEventsOf("right", "inherit").play,
};
export const RightSectionInitial: Story = {
  ...pointerEventsOf("right", "initial"),
  play: pointerEventsOf("right", "initial").play,
};
export const RightSectionNone: Story = {
  ...pointerEventsOf("right", "none"),
  play: pointerEventsOf("right", "none").play,
};
export const RightSectionPainted: Story = {
  ...pointerEventsOf("right", "painted"),
  play: pointerEventsOf("right", "painted").play,
};
export const RightSectionRevert: Story = {
  ...pointerEventsOf("right", "revert"),
  play: pointerEventsOf("right", "revert").play,
};
export const RightSectionRevertLayer: Story = {
  ...pointerEventsOf("right", "revert-layer"),
  play: pointerEventsOf("right", "revert-layer").play,
};
export const RightSectionStroke: Story = {
  ...pointerEventsOf("right", "stroke"),
  play: pointerEventsOf("right", "stroke").play,
};
export const RightSectionUnset: Story = {
  ...pointerEventsOf("right", "unset"),
  play: pointerEventsOf("right", "unset").play,
};
export const RightSectionVisible: Story = {
  ...pointerEventsOf("right", "visible"),
  play: pointerEventsOf("right", "visible").play,
};
export const RightSectionVisibleFill: Story = {
  ...pointerEventsOf("right", "visibleFill"),
  play: pointerEventsOf("right", "visibleFill").play,
};
export const RightSectionVisiblePainted: Story = {
  ...pointerEventsOf("right", "visiblePainted"),
  play: pointerEventsOf("right", "visiblePainted").play,
};
export const RightSectionVisibleStroke: Story = {
  ...pointerEventsOf("right", "visibleStroke"),
  play: pointerEventsOf("right", "visibleStroke").play,
};

export const AsAButton: Story = {
  render: () => (
    <Input component="button" type="button" pointer>
      Pick a city
    </Input>
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Pick a city" });
    await expect(button).toHaveAttribute("type", "button");
    await expect(button).toHaveAttribute("data-pointer");
  },
};

export const AsATextarea: Story = {
  render: () => <Input component="textarea" multiline rows={4} aria-label="Notes" />,
  play: async ({ canvas }) => {
    const area = canvas.getByRole("textbox", { name: "Notes" });
    await userEvent.type(area, "One{enter}Two");
    await expect(area).toHaveValue("One\nTwo");
  },
};

export const AsASelect: Story = {
  render: () => (
    <Input component="select" aria-label="Tea">
      <option value="sencha">Sencha</option>
      <option value="hojicha">Hojicha</option>
    </Input>
  ),
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Tea" });
    await userEvent.selectOptions(select, "hojicha");
    await expect(select).toHaveValue("hojicha");
  },
};

export const AsASelectWithADefaultValue: Story = {
  render: () => (
    <Input component="select" aria-label="Tea" defaultValue="hojicha">
      <option value="sencha">Sencha</option>
      <option value="hojicha">Hojicha</option>
    </Input>
  ),
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Tea" });
    await expect(select).toHaveValue("hojicha");
    await userEvent.selectOptions(select, "sencha");
    await expect(select).toHaveValue("sencha");
  },
};

export const RenderedAsAButton: Story = {
  render: () => (
    <Input
      renderRoot={(control) => (
        <button {...control} type="button">
          Pick a city
        </button>
      )}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Pick a city" })).toHaveClass(
      "osechi-Input-input",
    );
  },
};
