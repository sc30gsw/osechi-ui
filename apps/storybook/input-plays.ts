import type { InputProps } from "@osechi/core";
import { expect, fn, userEvent, within } from "storybook/test";

type Canvas = ReturnType<typeof within>;

type CanvasContext = { readonly canvas: Canvas };

type ElementContext = { readonly canvasElement: HTMLElement };

type PointerEvents = NonNullable<InputProps["leftSectionPointerEvents"]>;

type FieldRole = "textbox" | "combobox";

const fieldNamed = (role: FieldRole, name?: string) => (canvas: Canvas) =>
  canvas.getByRole(role, { name });

export function inputStories<const Mark extends true | string>({
  error,
  success,
  role = "textbox",
}: {
  readonly error: Mark;
  readonly success: Mark;
  readonly role?: FieldRole;
}) {
  const emailBox = fieldNamed(role, "Email");
  return {
    Typed: {
      play: async ({ canvas }: CanvasContext) => {
        const input = emailBox(canvas);
        await userEvent.type(input, "someone@example.com");
        await expect(input).toHaveValue("someone@example.com");
      },
    },
    Disabled: {
      args: { disabled: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).toBeDisabled();
      },
    },
    Enabled: {
      args: { disabled: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).toBeEnabled();
      },
    },
    DefaultVariant: {
      args: { variant: "default" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).toHaveAttribute("data-variant", "default");
      },
    },
    FilledVariant: {
      args: { variant: "filled" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).toHaveAttribute("data-variant", "filled");
      },
    },
    UnstyledVariant: {
      args: { variant: "unstyled" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).toHaveAttribute("data-variant", "unstyled");
      },
    },
    LoadingOnTheRight: {
      args: { loading: true, loadingPosition: "right", loaderProps: { size: "sm" } },
      play: async ({ canvasElement }: ElementContext) => {
        await expect(canvasElement.querySelector('[data-position="right"]')).not.toBeNull();
        await expect(canvasElement.querySelector('[data-position="left"]')).toBeNull();
      },
    },
    LoadingOnTheLeft: {
      args: { loading: true, loadingPosition: "left" },
      play: async ({ canvasElement }: ElementContext) => {
        await expect(canvasElement.querySelector('[data-position="left"]')).not.toBeNull();
        await expect(canvasElement.querySelector('[data-position="right"]')).toBeNull();
      },
    },
    NotLoading: {
      args: { loading: false },
      play: async ({ canvasElement }: ElementContext) => {
        await expect(canvasElement.querySelector("[data-position]")).toBeNull();
      },
    },
    Sections: {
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
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByText("L")).toBeInTheDocument();
        await expect(canvas.getByText("R")).toBeInTheDocument();
        await expect(canvas.getByText("B")).toBeInTheDocument();
        await expect(emailBox(canvas)).toHaveAttribute("size", "20");
      },
    },
    PropsOfTheSectionsAndTheRoot: {
      args: {
        leftSection: "L",
        rightSection: "R",
        bottomSection: "B",
        leftSectionProps: { title: "The left section" },
        rightSectionProps: { title: "The right section" },
        bottomSectionProps: { title: "The bottom section" },
        wrapperProps: { title: "The root" },
      },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByTitle("The left section")).toHaveTextContent("L");
        await expect(canvas.getByTitle("The right section")).toHaveTextContent("R");
        await expect(canvas.getByTitle("The bottom section")).toHaveTextContent("B");
        await expect(canvas.getByTitle("The root")).toContainElement(emailBox(canvas));
      },
    },
    Pointer: {
      args: { pointer: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).toHaveAttribute("data-pointer");
      },
    },
    NotPointer: {
      args: { pointer: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).not.toHaveAttribute("data-pointer");
      },
    },
    Multiline: {
      args: { multiline: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).toHaveAttribute("data-multiline");
      },
    },
    SingleLine: {
      args: { multiline: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).not.toHaveAttribute("data-multiline");
      },
    },
    WithErrorStyles: {
      args: { error, withErrorStyles: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).toHaveAttribute("data-error");
      },
    },
    WithoutErrorStyles: {
      args: { error, withErrorStyles: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).not.toHaveAttribute("data-error");
      },
    },
    WithSuccessStyles: {
      args: { success, withSuccessStyles: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).toHaveAttribute("data-success");
      },
    },
    WithoutSuccessStyles: {
      args: { success, withSuccessStyles: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(emailBox(canvas)).not.toHaveAttribute("data-success");
      },
    },
    GivesItsRoot: {
      args: { rootRef: fn() },
      play: async ({ args }: { readonly args: { readonly rootRef?: unknown } }) => {
        await expect(args.rootRef).toHaveBeenCalledOnce();
      },
    },
  } as const;
}

export function inWrapperOrder(label: string, role: FieldRole = "textbox") {
  const fieldIn = fieldNamed(role);
  return async ({ canvas }: CanvasContext) => {
    const input = fieldIn(canvas);
    await expect(
      input.compareDocumentPosition(canvas.getByText(label)) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
  };
}

const playInAContainer =
  (role: FieldRole) =>
  async ({ canvas }: CanvasContext): Promise<void> => {
    const container = canvas.getByTestId("container");
    await expect(fieldNamed(role, "Email")(within(container))).toBeInTheDocument();
  };

export const inAContainer = playInAContainer("textbox");

const labelAndDescriptionStory = (role: FieldRole) =>
  ({
    args: {
      label: "Email address",
      description: "We keep it private",
      labelProps: { component: "h2", size: "lg", my: 0 },
      descriptionProps: { fs: "italic" },
    },
    play: async ({ canvas }: CanvasContext) => {
      await expect(canvas.getByRole("heading", { name: "Email address" })).toHaveAttribute(
        "data-size",
        "lg",
      );
      await expect(canvas.getByText("We keep it private")).toHaveStyle({ fontStyle: "italic" });
      await expect(fieldNamed(role, "Email address")(canvas)).toBeInTheDocument();
    },
  }) as const;

export const propsOfTheLabelAndTheDescription = labelAndDescriptionStory("textbox");

export function propsOfTheMessage(message: "error" | "success", role: FieldRole = "textbox") {
  const fieldIn = fieldNamed(role);
  const text = message === "error" ? "Enter an address" : "Looks good";
  const given = { id: `the-${message}`, fw: 700 };
  return {
    args:
      message === "error"
        ? { label: "Email address", error: text, errorProps: given }
        : { label: "Email address", success: text, successProps: given },
    play: async ({ canvas }: CanvasContext) => {
      await expect(canvas.getByText(text)).toHaveStyle({ fontWeight: "700" });
      await expect(fieldIn(canvas)).toHaveAccessibleDescription(text);
    },
  };
}

export function fieldStoriesOf(role: FieldRole) {
  const fieldIn = fieldNamed(role);
  return {
    Labelled: {
      args: { label: "Email address", description: "We keep it private" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).toHaveAccessibleDescription("We keep it private");
      },
    },
    WithError: {
      args: { label: "Email address", error: "Enter an address" },
      play: async ({ canvas }: CanvasContext) => {
        const input = fieldIn(canvas);
        await expect(input).toHaveAttribute("aria-invalid", "true");
        await expect(input).toHaveAccessibleDescription("Enter an address");
      },
    },
    WithSuccess: {
      args: { label: "Email address", success: "Looks good" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).toHaveAccessibleDescription("Looks good");
      },
    },
    Required: {
      args: { label: "Email address", required: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).toBeRequired();
        await expect(canvas.getByText("*")).toBeInTheDocument();
      },
    },
    NotRequired: {
      args: { label: "Email address", required: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).not.toBeRequired();
      },
    },
    WithAsterisk: {
      args: { label: "Email address", withAsterisk: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByText("*")).toBeInTheDocument();
      },
    },
    WithoutAsterisk: {
      args: { label: "Email address", required: true, withAsterisk: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.queryByText("*")).toBeNull();
      },
    },
    LabelElement: {
      args: { label: "Email address", labelElement: "label" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByText("Email address").tagName).toBe("LABEL");
      },
    },
    LabelAsDiv: {
      args: { label: "Email address", labelElement: "div" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByText("Email address").tagName).toBe("DIV");
      },
    },
    WithAria: {
      args: { label: "Email address", description: "We keep it private", withAria: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).toHaveAttribute("aria-describedby");
      },
    },
    WithoutAria: {
      args: { label: "Email address", description: "We keep it private", withAria: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).not.toHaveAttribute("aria-describedby");
      },
    },
    PropsOfTheLabelAndTheDescription: labelAndDescriptionStory(role),
    PropsOfTheError: propsOfTheMessage("error", role),
    PropsOfTheSuccess: propsOfTheMessage("success", role),
    InWrapperOrder: {
      args: {
        label: "Email address",
        description: "We keep it private",
        inputWrapperOrder: ["input", "description", "label"],
      },
      play: inWrapperOrder("Email address", role),
    },
    InAContainer: { play: playInAContainer(role) },
  } as const;
}

export const fieldStories = fieldStoriesOf("textbox");

function givenInlineBy(element: Element, property: string): string | undefined {
  const holder = element.closest(`[style*="${property}"]`);
  return holder instanceof HTMLElement ? holder.style.getPropertyValue(property) : undefined;
}

export function pointerEventsOf(
  side: "left" | "right",
  value: PointerEvents,
  role: FieldRole = "textbox",
) {
  const variable = `--sx-input-${side}-section-pointer-events`;
  return {
    tags: ["play-fn"],
    args:
      side === "left"
        ? { leftSection: "L", leftSectionPointerEvents: value }
        : { rightSection: "R", rightSectionPointerEvents: value },
    play: async ({ canvas }: CanvasContext) => {
      await expect(givenInlineBy(fieldNamed(role, "Email")(canvas), variable)).toBe(value);
    },
  };
}
