import type { InputProps } from "@osechi/core";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

type Canvas = ReturnType<typeof within>;

type CanvasContext = { readonly canvas: Canvas };

type ElementContext = { readonly canvasElement: HTMLElement };

type PointerEvents = NonNullable<InputProps["leftSectionPointerEvents"]>;

type FieldRole = "textbox" | "combobox" | "group" | "radiogroup" | null;

type FieldWords = { readonly label: string; readonly error: string };

const emailWords: FieldWords = { label: "Email address", error: "Enter an address" };

const fieldNamed = (role: FieldRole, label: string, name?: string) => (canvas: Canvas) =>
  role === null ? canvas.getByLabelText(label, { exact: false }) : canvas.getByRole(role, { name });

export function inputStories<const Mark extends true | string>({
  error,
  success,
  role = "textbox",
  name = "Email",
}: {
  readonly error: Mark;
  readonly success: Mark;
  readonly role?: FieldRole;
  readonly name?: string;
}) {
  const box = fieldNamed(role, name, name);
  return {
    Typed: {
      play: async ({ canvas }: CanvasContext) => {
        const input = box(canvas);
        await userEvent.type(input, "someone@example.com");
        await expect(input).toHaveValue("someone@example.com");
      },
    },
    Disabled: {
      args: { disabled: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).toBeDisabled();
      },
    },
    Enabled: {
      args: { disabled: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).toBeEnabled();
      },
    },
    DefaultVariant: {
      args: { variant: "default" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).toHaveAttribute("data-variant", "default");
      },
    },
    FilledVariant: {
      args: { variant: "filled" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).toHaveAttribute("data-variant", "filled");
      },
    },
    UnstyledVariant: {
      args: { variant: "unstyled" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).toHaveAttribute("data-variant", "unstyled");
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
        await expect(box(canvas)).toHaveAttribute("size", "20");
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
        await expect(canvas.getByTitle("The root")).toContainElement(box(canvas));
      },
    },
    Pointer: {
      args: { pointer: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).toHaveAttribute("data-pointer");
      },
    },
    NotPointer: {
      args: { pointer: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).not.toHaveAttribute("data-pointer");
      },
    },
    Multiline: {
      args: { multiline: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).toHaveAttribute("data-multiline");
      },
    },
    SingleLine: {
      args: { multiline: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).not.toHaveAttribute("data-multiline");
      },
    },
    WithErrorStyles: {
      args: { error, withErrorStyles: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).toHaveAttribute("data-error");
      },
    },
    WithoutErrorStyles: {
      args: { error, withErrorStyles: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).not.toHaveAttribute("data-error");
      },
    },
    WithSuccessStyles: {
      args: { success, withSuccessStyles: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).toHaveAttribute("data-success");
      },
    },
    WithoutSuccessStyles: {
      args: { success, withSuccessStyles: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(box(canvas)).not.toHaveAttribute("data-success");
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
  const fieldIn = fieldNamed(role, label);
  return async ({ canvas }: CanvasContext) => {
    const input = fieldIn(canvas);
    await expect(
      input.compareDocumentPosition(canvas.getByText(label)) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
  };
}

export async function inAContainer({ canvas }: CanvasContext): Promise<void> {
  const container = canvas.getByTestId("container");
  await expect(within(container).getByLabelText("Email")).toBeInTheDocument();
}

function labelAndDescription(label: string) {
  return {
    args: {
      label,
      description: "We keep it private",
      labelProps: { component: "h2", size: "lg", my: 0 },
      descriptionProps: { fs: "italic" },
    },
    play: async ({ canvas }: CanvasContext) => {
      await expect(canvas.getByRole("heading", { name: label })).toHaveAttribute("data-size", "lg");
      await expect(canvas.getByText("We keep it private")).toHaveStyle({ fontStyle: "italic" });
      await expect(canvas.getByLabelText(label)).toBeInTheDocument();
    },
  } as const;
}

export const propsOfTheLabelAndTheDescription = labelAndDescription(emailWords.label);

export function propsOfTheMessage(
  message: "error" | "success",
  role: FieldRole = "textbox",
  { label, error }: FieldWords = emailWords,
) {
  const fieldIn = fieldNamed(role, label);
  const text = message === "error" ? error : "Looks good";
  const given = { id: `the-${message}`, fw: 700 };
  return {
    args:
      message === "error"
        ? { label, error: text, errorProps: given }
        : { label, success: text, successProps: given },
    play: async ({ canvas }: CanvasContext) => {
      await expect(canvas.getByText(text)).toHaveStyle({ fontWeight: "700" });
      await expect(fieldIn(canvas)).toHaveAccessibleDescription(text);
    },
  };
}

export function fieldStoriesOf(role: FieldRole = "textbox", words: FieldWords = emailWords) {
  const { label, error } = words;
  const fieldIn = fieldNamed(role, label);
  return {
    Labelled: {
      args: { label, description: "We keep it private" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).toHaveAccessibleDescription("We keep it private");
      },
    },
    WithError: {
      args: { label, error },
      play: async ({ canvas }: CanvasContext) => {
        const input = fieldIn(canvas);
        await expect(input).toHaveAttribute("aria-invalid", "true");
        await expect(input).toHaveAccessibleDescription(error);
      },
    },
    WithSuccess: {
      args: { label, success: "Looks good" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).toHaveAccessibleDescription("Looks good");
      },
    },
    Required: {
      args: { label, required: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).toBeRequired();
        await expect(canvas.getByText("*")).toBeInTheDocument();
      },
    },
    NotRequired: {
      args: { label, required: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).not.toBeRequired();
      },
    },
    WithAsterisk: {
      args: { label, withAsterisk: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByText("*")).toBeInTheDocument();
      },
    },
    WithoutAsterisk: {
      args: { label, required: true, withAsterisk: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.queryByText("*")).toBeNull();
      },
    },
    LabelElement: {
      args: { label, labelElement: "label" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByText(label).tagName).toBe("LABEL");
      },
    },
    LabelAsDiv: {
      args: { label, labelElement: "div" },
      play: async ({ canvas }: CanvasContext) => {
        await expect(canvas.getByText(label).tagName).toBe("DIV");
      },
    },
    WithAria: {
      args: { label, description: "We keep it private", withAria: true },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).toHaveAttribute("aria-describedby");
      },
    },
    WithoutAria: {
      args: { label, description: "We keep it private", withAria: false },
      play: async ({ canvas }: CanvasContext) => {
        await expect(fieldIn(canvas)).not.toHaveAttribute("aria-describedby");
      },
    },
    PropsOfTheLabelAndTheDescription: labelAndDescription(label),
    PropsOfTheError: propsOfTheMessage("error", role, words),
    PropsOfTheSuccess: propsOfTheMessage("success", role, words),
    InWrapperOrder: {
      args: {
        label,
        description: "We keep it private",
        inputWrapperOrder: ["input", "description", "label"],
      },
      play: inWrapperOrder(label, role),
    },
  } as const;
}

function givenInlineBy(element: Element, property: string): string | undefined {
  const holder = element.closest(`[style*="${property}"]`);
  return holder instanceof HTMLElement ? holder.style.getPropertyValue(property) : undefined;
}

const pressedSections = {
  left: {
    variable: "--sx-input-left-section-pointer-events",
    args: (value: PointerEvents) => ({ leftSection: "L", leftSectionPointerEvents: value }),
  },
  right: {
    variable: "--sx-input-right-section-pointer-events",
    args: (value: PointerEvents) => ({ rightSection: "R", rightSectionPointerEvents: value }),
  },
  bottom: {
    variable: "--sx-textarea-bottom-section-pointer-events",
    args: (value: PointerEvents) => ({ bottomSection: "B", bottomSectionPointerEvents: value }),
  },
} as const;

export function pointerEventsOf(
  side: keyof typeof pressedSections,
  value: PointerEvents,
  name = "Email",
) {
  const { variable, args } = pressedSections[side];
  return {
    tags: ["play-fn"],
    args: args(value),
    play: async ({ canvas }: CanvasContext) => {
      await expect(givenInlineBy(canvas.getByLabelText(name), variable)).toBe(value);
    },
  };
}

/** What a field that loads does with its clear button: the button stands before the loader, inside the right section, and empties the field while the loader stays. */
export async function clearsBesideALoader({
  canvasElement,
}: {
  canvasElement: HTMLElement;
}): Promise<void> {
  const one = (selector: string) => canvasElement.querySelector<HTMLElement>(selector);
  const button = () => one('[data-position="right"] .osechi-InputClearButton-root');
  const loader = () => one('[data-position="right"] .osechi-Loader-root');
  const [section, pressed, turning] = [one('[data-position="right"]'), button(), loader()].map(
    (each) => {
      if (each === null) throw new Error("The loader took the place of the clear button.");
      return each.getBoundingClientRect();
    },
  ) as [DOMRect, DOMRect, DOMRect];
  await expect(pressed.left).toBeGreaterThanOrEqual(section.left);
  await expect(turning.left).toBeGreaterThanOrEqual(pressed.right - 1);
  await expect(turning.right).toBeLessThanOrEqual(section.right);
  await userEvent.click(button() as HTMLElement);
  await waitFor(() => expect(button()).toBeNull());
  await expect(loader()).toBeVisible();
}
