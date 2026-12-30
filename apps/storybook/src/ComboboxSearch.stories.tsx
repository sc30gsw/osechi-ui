import { Button, Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen, userEvent } from "storybook/test";
import { ComboboxScene, shownDropdown } from "#/combobox-scene.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { inputStories, pointerEventsOf } from "#/input-plays.ts";

const meta = {
  component: Combobox.Search,
  argTypes: argTypesOf(Combobox.Search),
  args: { "aria-label": "Email" },
  render: (args) => (
    <ComboboxScene
      target={
        <Combobox.Target targetType="button">
          <Button aria-label="Address">Address</Button>
        </Combobox.Target>
      }
      before={<Combobox.Search {...args} />}
    />
  ),
} satisfies ComponentMeta<typeof Combobox.Search>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const input = inputStories({ error: true, success: true });

const field = () => screen.getByRole("textbox", { name: "Email" });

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

export const NotLoading: Story = {
  args: { loading: false },
  play: async () => {
    const dropdown = await shownDropdown();
    await expect(dropdown.querySelector("[data-position]")).toBeNull();
  },
};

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

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const Required: Story = {
  args: { required: true },
  play: async () => {
    await shownDropdown();
    await expect(field()).toBeRequired();
  },
};

export const NotRequired: Story = {
  args: { required: false },
  play: async () => {
    await shownDropdown();
    await expect(field()).not.toBeRequired();
  },
};

export const WithError: Story = {
  args: { error: true, withAria: true },
  play: async () => {
    await shownDropdown();
    await expect(field()).toHaveAttribute("aria-invalid", "true");
  },
};

export const WithoutError: Story = {
  args: { error: false },
  play: async () => {
    await shownDropdown();
    await expect(field()).not.toHaveAttribute("data-error");
  },
};

export const WithoutAria: Story = {
  args: { error: true, withAria: false },
  play: async () => {
    await shownDropdown();
    await expect(field()).not.toHaveAttribute("aria-invalid");
  },
};

export const WithSuccess: Story = {
  args: { success: true },
  play: async () => {
    await shownDropdown();
    await expect(field()).toHaveAttribute("data-success");
  },
};

export const WithoutSuccess: Story = {
  args: { success: false },
  play: async () => {
    await shownDropdown();
    await expect(field()).not.toHaveAttribute("data-success");
  },
};

const selected = () => document.querySelector("[data-combobox-selected]")?.textContent;

export const AnswersTheKeys: Story = {
  args: { withKeyboardNavigation: true },
  play: async () => {
    await shownDropdown();
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(selected()).toBe("Lemon");
  },
};

export const LeavesTheKeysToTheApp: Story = {
  args: { withKeyboardNavigation: false },
  play: async () => {
    await shownDropdown();
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(selected()).toBeUndefined();
  },
};

export const WithAriaAttributes: Story = {
  args: { withAriaAttributes: true },
  play: async () => {
    await shownDropdown();
    await expect(field()).toHaveAttribute("aria-haspopup", "listbox");
  },
};

export const WithoutAriaAttributes: Story = {
  args: { withAriaAttributes: false },
  play: async () => {
    await shownDropdown();
    await expect(field()).not.toHaveAttribute("aria-haspopup");
  },
};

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
