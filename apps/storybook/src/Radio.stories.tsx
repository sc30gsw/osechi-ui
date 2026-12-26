import { Button, Radio, type RadioIconComponentProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Radio,
  argTypes: argTypesOf(Radio),
  args: { label: "By train" },
} satisfies ComponentMeta<typeof Radio>;

export default meta;

type Story = ComponentStory<typeof meta>;

function looksAs(variant: "filled" | "outline" | "light"): NonNullable<Story["play"]> {
  return async ({ canvas }) => {
    await expect(canvas.getByRole("radio").closest("[data-variant]")).toHaveAttribute(
      "data-variant",
      variant,
    );
  };
}

function colourOfTheIcon(radio: HTMLElement): string {
  return getComputedStyle(radio.nextElementSibling as Element).color;
}

export const Configurator: Story = configuratorOf(meta);

const white = "rgb(255, 255, 255)";

export const Default: Story = {
  args: { onChange: fn(), onClick: fn() },
  play: async ({ args, canvas }) => {
    const radio = canvas.getByRole("radio", { name: "By train" });
    await userEvent.click(canvas.getByText("By train"));
    await expect(radio).toBeChecked();
    await expect(args.onChange).toHaveBeenCalledOnce();
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const ChosenFirst: Story = {
  args: { defaultChecked: true },
  play: async ({ canvas }) => {
    const radio = canvas.getByRole("radio");
    await expect(radio).toBeChecked();
  },
};

export const HeldByTheApp: Story = {
  args: { checked: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const radio = canvas.getByRole("radio");
    await userEvent.click(radio);
    await expect(radio).toBeChecked();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const HeldNotChosenByTheApp: Story = {
  args: { checked: false, onChange: fn() },
  play: async ({ args, canvas }) => {
    const radio = canvas.getByRole("radio");
    await expect(radio).not.toBeChecked();
    await userEvent.click(radio);
    await expect(args.onChange).toHaveBeenCalledOnce();
    await waitFor(() => expect(radio).not.toBeChecked());
  },
};

export const WithEverySwitchOff: Story = {
  args: { defaultChecked: false, readOnly: false, disabled: false },
  play: async ({ canvas }) => {
    const radio = canvas.getByRole("radio");
    await expect(radio).toBeEnabled();
    await expect(radio).not.toBeChecked();
    await userEvent.click(radio);
    await expect(radio).toBeChecked();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const radio = canvas.getByRole("radio");
    await userEvent.click(radio);
    await expect(radio).not.toBeChecked();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const Disabled: Story = {
  args: { disabled: true, defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("radio")).toBeDisabled();
  },
};

export const WithMessages: Story = {
  args: { description: "Two hours", error: "Choose how to go" },
  play: async ({ canvas }) => {
    const radio = canvas.getByRole("radio");
    await expect(radio).toBeInvalid();
    await expect(radio).toHaveAccessibleDescription("Two hours Choose how to go");
  },
};

export const WithErrorStyles: Story = {
  args: { error: true, withErrorStyles: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("radio")).borderTopWidth).toBe("2px");
  },
};

export const WithoutErrorStyles: Story = {
  args: { error: true, withErrorStyles: false },
  play: async ({ canvas }) => {
    const radio = canvas.getByRole("radio");
    await expect(radio).toBeInvalid();
    await expect(getComputedStyle(radio).borderTopWidth).toBe("1px");
  },
};

export const LabelAtTheRight: Story = {
  args: { labelPosition: "right" },
  play: async ({ canvas }) => {
    const [radio, label] = [canvas.getByRole("radio"), canvas.getByText("By train")];
    await expect(label.getBoundingClientRect().left).toBeGreaterThan(
      radio.getBoundingClientRect().left,
    );
  },
};

export const LabelAtTheLeft: Story = {
  args: { labelPosition: "left" },
  play: async ({ canvas }) => {
    const [radio, label] = [canvas.getByRole("radio"), canvas.getByText("By train")];
    await expect(label.getBoundingClientRect().left).toBeLessThan(
      radio.getBoundingClientRect().left,
    );
  },
};

export const Filled: Story = {
  args: { variant: "filled", defaultChecked: true },
  play: looksAs("filled"),
};

export const Outline: Story = {
  args: { variant: "outline", defaultChecked: true },
  play: looksAs("outline"),
};

export const Light: Story = {
  args: { variant: "light", defaultChecked: true },
  play: looksAs("light"),
};

export const Large: Story = {
  args: { size: "xl", radius: "xs", defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("radio").getBoundingClientRect().width).toBe(30);
  },
};

export const Colours: Story = {
  args: { color: "yellow", autoContrast: true, defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(colourOfTheIcon(canvas.getByRole("radio"))).not.toBe(white);
  },
};

export const WhiteIcon: Story = {
  args: { color: "yellow", autoContrast: false, defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(colourOfTheIcon(canvas.getByRole("radio"))).toBe(white);
  },
};

export const ColourOfTheIcon: Story = {
  args: { iconColor: "yellow", autoContrast: false, defaultChecked: true },
};

function Heart(props: RadioIconComponentProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width={props.width} height={props.height}>
      <path
        fill="currentColor"
        d="M12 21 3.5 12.5a5.5 5.5 0 0 1 8.5-7 5.5 5.5 0 0 1 8.5 7Z"
        data-testid="heart"
      />
    </svg>
  );
}

export const OwnIcon: Story = {
  args: { icon: Heart, defaultChecked: true, color: "red", size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("heart")).toBeVisible();
  },
};

export const PropsOfTheRoot: Story = {
  args: { rootRef: fn(), wrapperProps: { title: "The root" } },
  play: async ({ args, canvas }) => {
    await expect(args.rootRef).toHaveBeenCalledWith(canvas.getByTitle("The root"));
  },
};

export const InAForm: Story = {
  args: { name: "way", value: "train", required: true },
  render: (args) => (
    <form data-testid="form">
      <Radio {...args} />
      <Radio label="By bus" name="way" value="bus" />
      <Button type="reset">Reset</Button>
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByTestId<HTMLFormElement>("form");
    await expect(form.checkValidity()).toBe(false);
    await userEvent.click(canvas.getByRole("radio", { name: "By train" }));
    await userEvent.click(canvas.getByRole("radio", { name: "By bus" }));
    await expect(new FormData(form).get("way")).toBe("bus");
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }));
    await expect(new FormData(form).get("way")).toBeNull();
  },
};
