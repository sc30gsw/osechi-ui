import { Button, TextInput } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { createSignal, Show } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { fieldStoriesOf, inAContainer, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: TextInput,
  argTypes: argTypesOf(TextInput),
  args: { "aria-label": "Email", type: "email", placeholder: "you@example.com" },
} satisfies ComponentMeta<typeof TextInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const FocusedWhenItComes: Story = {
  render: (args) => {
    const [asked, setAsked] = createSignal(false);
    return (
      <>
        <Button onClick={() => setAsked((before) => !before)}>Ask for the email</Button>
        <Show when={asked()}>
          <TextInput {...args} autofocus />
        </Show>
      </>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Ask for the email" }));
    await waitFor(() => expect(canvas.getByRole("textbox")).toHaveFocus());
  },
};

const input = inputStories({ error: "Enter an address", success: "Looks good" });

const fieldStories = fieldStoriesOf();

export const Typed: Story = { ...input.Typed, play: input.Typed.play };

export const Disabled: Story = { ...input.Disabled, play: input.Disabled.play };

export const Enabled: Story = { ...input.Enabled, play: input.Enabled.play };

export const Labelled: Story = { ...fieldStories.Labelled, play: fieldStories.Labelled.play };

export const WithError: Story = { ...fieldStories.WithError, play: fieldStories.WithError.play };

export const WithSuccess: Story = {
  ...fieldStories.WithSuccess,
  play: fieldStories.WithSuccess.play,
};

export const Required: Story = { ...fieldStories.Required, play: fieldStories.Required.play };

export const NotRequired: Story = {
  ...fieldStories.NotRequired,
  play: fieldStories.NotRequired.play,
};

export const WithAsterisk: Story = {
  ...fieldStories.WithAsterisk,
  play: fieldStories.WithAsterisk.play,
};

export const WithoutAsterisk: Story = {
  ...fieldStories.WithoutAsterisk,
  play: fieldStories.WithoutAsterisk.play,
};

export const LabelElement: Story = {
  ...fieldStories.LabelElement,
  play: fieldStories.LabelElement.play,
};

export const LabelAsDiv: Story = { ...fieldStories.LabelAsDiv, play: fieldStories.LabelAsDiv.play };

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

export const PropsOfTheLabelAndTheDescription: Story = {
  ...fieldStories.PropsOfTheLabelAndTheDescription,
  play: fieldStories.PropsOfTheLabelAndTheDescription.play,
};

export const PropsOfTheError: Story = {
  ...fieldStories.PropsOfTheError,
  play: fieldStories.PropsOfTheError.play,
};

export const PropsOfTheSuccess: Story = {
  ...fieldStories.PropsOfTheSuccess,
  play: fieldStories.PropsOfTheSuccess.play,
};

export const Pointer: Story = { ...input.Pointer, play: input.Pointer.play };

export const NotPointer: Story = { ...input.NotPointer, play: input.NotPointer.play };

export const Multiline: Story = { ...input.Multiline, play: input.Multiline.play };

export const SingleLine: Story = { ...input.SingleLine, play: input.SingleLine.play };

export const WithAria: Story = { ...fieldStories.WithAria, play: fieldStories.WithAria.play };

export const WithoutAria: Story = {
  ...fieldStories.WithoutAria,
  play: fieldStories.WithoutAria.play,
};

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

export const InWrapperOrder: Story = {
  ...fieldStories.InWrapperOrder,
  play: fieldStories.InWrapperOrder.play,
};

export const InAContainer: Story = {
  args: { inputContainer: (field) => <div data-testid="container">{field}</div> },
  play: inAContainer,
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

function DigitsOnly() {
  const [code, setCode] = createSignal("150");
  return (
    <TextInput
      label="Postcode"
      description={`The app holds ${code()}`}
      value={code()}
      onInput={(event) => {
        if (/^\d*$/.test(event.currentTarget.value)) setCode(event.currentTarget.value);
      }}
    />
  );
}

export const TextTheAppRefuses: Story = {
  render: () => <DigitsOnly />,
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByLabelText("Postcode");
    await userEvent.type(field, "a0b");
    await expect(field).toHaveValue("1500");
  },
};
