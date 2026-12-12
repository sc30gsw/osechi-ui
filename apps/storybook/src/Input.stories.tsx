import { Input, type InputProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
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

export const Typed: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Email" });
    await userEvent.type(input, "someone@example.com");
    await expect(input).toHaveValue("someone@example.com");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toBeDisabled();
  },
};

export const Enabled: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toBeEnabled();
  },
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute(
      "data-variant",
      "default",
    );
  },
};

export const FilledVariant: Story = {
  args: { variant: "filled" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute(
      "data-variant",
      "filled",
    );
  },
};

export const UnstyledVariant: Story = {
  args: { variant: "unstyled" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute(
      "data-variant",
      "unstyled",
    );
  },
};

export const LoadingOnTheRight: Story = {
  args: { loading: true, loadingPosition: "right", loaderProps: { size: "sm" } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="right"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-position="left"]')).toBeNull();
  },
};

export const LoadingOnTheLeft: Story = {
  args: { loading: true, loadingPosition: "left" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="left"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-position="right"]')).toBeNull();
  },
};

export const NotLoading: Story = {
  args: { loading: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("[data-position]")).toBeNull();
  },
};

export const Sections: Story = {
  args: {
    leftSection: "L",
    leftSectionWidth: 40,
    rightSection: "R",
    rightSectionWidth: 40,
    bottomSection: "B",
    size: "lg",
    radius: "xs",
    inputSize: "20",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("L")).toBeInTheDocument();
    await expect(canvas.getByText("R")).toBeInTheDocument();
    await expect(canvas.getByText("B")).toBeInTheDocument();
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("size", "20");
  },
};

export const Pointer: Story = {
  args: { pointer: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-pointer");
  },
};

export const NotPointer: Story = {
  args: { pointer: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "data-pointer",
    );
  },
};

export const Multiline: Story = {
  args: { multiline: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-multiline");
  },
};

export const SingleLine: Story = {
  args: { multiline: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "data-multiline",
    );
  },
};

export const WithErrorStyles: Story = {
  args: { error: true, withErrorStyles: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-error");
  },
};

export const WithoutErrorStyles: Story = {
  args: { error: true, withErrorStyles: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute("data-error");
  },
};

export const WithSuccessStyles: Story = {
  args: { success: true, withSuccessStyles: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-success");
  },
};

export const WithoutSuccessStyles: Story = {
  args: { success: true, withSuccessStyles: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "data-success",
    );
  },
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
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-success");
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

export const GivesItsRoot: Story = {
  args: { rootRef: fn() },
  play: async ({ args }) => {
    await expect(args.rootRef).toHaveBeenCalledOnce();
  },
};

function givenInlineBy(element: Element, property: string): string | undefined {
  const holder = element.closest(`[style*="${property}"]`);
  return holder instanceof HTMLElement ? holder.style.getPropertyValue(property) : undefined;
}

type PointerEvents = NonNullable<InputProps["leftSectionPointerEvents"]>;

function pointerEventsOf(side: "left" | "right", value: PointerEvents): Story {
  const variable = `--sx-input-${side}-section-pointer-events`;
  return {
    args:
      side === "left"
        ? { leftSection: "L", leftSectionPointerEvents: value }
        : { rightSection: "R", rightSectionPointerEvents: value },
    play: async ({ canvas }) => {
      const input = canvas.getByRole("textbox", { name: "Email" });
      await expect(givenInlineBy(input, variable)).toBe(value);
    },
  };
}

export const LeftSectionMozInitial: Story = pointerEventsOf("left", "-moz-initial");
export const LeftSectionAll: Story = pointerEventsOf("left", "all");
export const LeftSectionAuto: Story = pointerEventsOf("left", "auto");
export const LeftSectionFill: Story = pointerEventsOf("left", "fill");
export const LeftSectionInherit: Story = pointerEventsOf("left", "inherit");
export const LeftSectionInitial: Story = pointerEventsOf("left", "initial");
export const LeftSectionNone: Story = pointerEventsOf("left", "none");
export const LeftSectionPainted: Story = pointerEventsOf("left", "painted");
export const LeftSectionRevert: Story = pointerEventsOf("left", "revert");
export const LeftSectionRevertLayer: Story = pointerEventsOf("left", "revert-layer");
export const LeftSectionStroke: Story = pointerEventsOf("left", "stroke");
export const LeftSectionUnset: Story = pointerEventsOf("left", "unset");
export const LeftSectionVisible: Story = pointerEventsOf("left", "visible");
export const LeftSectionVisibleFill: Story = pointerEventsOf("left", "visibleFill");
export const LeftSectionVisiblePainted: Story = pointerEventsOf("left", "visiblePainted");
export const LeftSectionVisibleStroke: Story = pointerEventsOf("left", "visibleStroke");
export const RightSectionMozInitial: Story = pointerEventsOf("right", "-moz-initial");
export const RightSectionAll: Story = pointerEventsOf("right", "all");
export const RightSectionAuto: Story = pointerEventsOf("right", "auto");
export const RightSectionFill: Story = pointerEventsOf("right", "fill");
export const RightSectionInherit: Story = pointerEventsOf("right", "inherit");
export const RightSectionInitial: Story = pointerEventsOf("right", "initial");
export const RightSectionNone: Story = pointerEventsOf("right", "none");
export const RightSectionPainted: Story = pointerEventsOf("right", "painted");
export const RightSectionRevert: Story = pointerEventsOf("right", "revert");
export const RightSectionRevertLayer: Story = pointerEventsOf("right", "revert-layer");
export const RightSectionStroke: Story = pointerEventsOf("right", "stroke");
export const RightSectionUnset: Story = pointerEventsOf("right", "unset");
export const RightSectionVisible: Story = pointerEventsOf("right", "visible");
export const RightSectionVisibleFill: Story = pointerEventsOf("right", "visibleFill");
export const RightSectionVisiblePainted: Story = pointerEventsOf("right", "visiblePainted");
export const RightSectionVisibleStroke: Story = pointerEventsOf("right", "visibleStroke");
