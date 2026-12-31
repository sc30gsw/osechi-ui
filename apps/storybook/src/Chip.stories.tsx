import { Chip } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnUntil, isVisible } from "#/popover-plays.ts";

const name = "Window seat";

const meta = {
  component: Chip,
  argTypes: argTypesOf(Chip),
  args: { children: name },
} satisfies ComponentMeta<typeof Chip>;

export default meta;

type Story = ComponentStory<typeof meta>;

const labelOf = (control: HTMLElement) =>
  (control as HTMLInputElement).labels?.[0] as HTMLLabelElement;

const heightOf = (control: HTMLElement) => getComputedStyle(labelOf(control)).height;

const tickOf = (control: HTMLElement) => labelOf(control).querySelector("svg");
const tickDrawnIn = (control: HTMLElement) =>
  drawnUntil(() => {
    const tick = tickOf(control);
    return tick !== null && isVisible(tick);
  }, "the tick is still not visible");

function looksAs(variant: "filled" | "outline" | "light"): NonNullable<Story["play"]> {
  return async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox").parentElement).toHaveAttribute(
      "data-variant",
      variant,
    );
  };
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onChange: fn(), onClick: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("checkbox", { name });
    await expect(tickOf(control)).toBeNull();
    await userEvent.click(control);
    await expect(control).toBeChecked();
    await tickDrawnIn(control);
    await expect(args.onChange).toHaveBeenCalledWith(true);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const OnFirst: Story = {
  args: { defaultChecked: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("checkbox");
    await expect(control).toBeChecked();
    await userEvent.click(control);
    await expect(control).not.toBeChecked();
    await expect(args.onChange).toHaveBeenCalledWith(false);
  },
};

export const HeldOnByTheApp: Story = {
  args: { checked: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("checkbox");
    await userEvent.click(control);
    await expect(args.onChange).toHaveBeenCalledWith(false);
    await waitFor(() => expect(control).toBeChecked());
  },
};

export const HeldOffByTheApp: Story = {
  args: { checked: false, onChange: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("checkbox");
    await userEvent.click(control);
    await expect(args.onChange).toHaveBeenCalledWith(true);
    await waitFor(() => expect(control).not.toBeChecked());
  },
};

export const WithEverySwitchOff: Story = {
  args: { defaultChecked: false, disabled: false, readOnly: false },
  play: async ({ canvas }) => {
    const control = canvas.getByRole("checkbox");
    await expect(control).toBeEnabled();
    await userEvent.click(control);
    await expect(control).toBeChecked();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultChecked: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("checkbox");
    await userEvent.click(control);
    await expect(control).toBeChecked();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toBeDisabled();
  },
};

export const DisabledAndOn: Story = {
  args: { disabled: true, defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toBeChecked();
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

export const OutlineAndOff: Story = {
  args: { variant: "outline" },
  play: looksAs("outline"),
};

export const Light: Story = {
  args: { variant: "light", defaultChecked: true },
  play: looksAs("light"),
};

export const Large: Story = {
  args: { size: "xl", radius: "md", defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(heightOf(canvas.getByRole("checkbox"))).toBe("40px");
  },
};

export const Small: Story = {
  args: { size: "xs" },
  play: async ({ canvas }) => {
    await expect(heightOf(canvas.getByRole("checkbox"))).toBe("24px");
  },
};

export const OfSizeSm: Story = {
  args: { size: "sm" },
  play: async ({ canvas }) => {
    await expect(heightOf(canvas.getByRole("checkbox"))).toBe("28px");
  },
};

export const OfSizeMd: Story = {
  args: { size: "md" },
  play: async ({ canvas }) => {
    await expect(heightOf(canvas.getByRole("checkbox"))).toBe("32px");
  },
};

export const OfSizeLg: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(heightOf(canvas.getByRole("checkbox"))).toBe("36px");
  },
};

const white = "rgb(255, 255, 255)";

export const Colours: Story = {
  args: { color: "yellow", autoContrast: true, defaultChecked: true },
  play: async ({ canvas }) => {
    const label = labelOf(canvas.getByRole("checkbox"));
    await expect(getComputedStyle(label).color).not.toBe(white);
  },
};

export const WithoutAutoContrast: Story = {
  args: { color: "#767676", autoContrast: false, defaultChecked: true },
  play: async ({ canvas }) => {
    const label = labelOf(canvas.getByRole("checkbox"));
    await waitFor(() => expect(getComputedStyle(label).color).toBe(white));
  },
};

export const OwnIcon: Story = {
  args: { icon: "★", defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("★")).toBeVisible();
  },
};

export const WithoutAnIcon: Story = {
  args: { icon: null, defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(tickOf(canvas.getByRole("checkbox"))).toBeNull();
  },
};

export const OfTypeCheckbox: Story = {
  args: { type: "checkbox" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox", { name })).toBeEnabled();
  },
};

export const OfTypeRadio: Story = {
  args: { type: "radio", name: "seat", value: "window", defaultChecked: true },
  render: (args) => (
    <form data-testid="form">
      <Chip {...args} />
      <Chip type="radio" name="seat" value="aisle">
        Aisle seat
      </Chip>
    </form>
  ),
  play: async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole("radio");
    await userEvent.click(second);
    await tickDrawnIn(second);
    await expect(tickOf(first)).toBeNull();
    const form = canvas.getByTestId<HTMLFormElement>("form");
    await expect(new FormData(form).get("seat")).toBe("aisle");
  },
};

export const PropsOfTheRoot: Story = {
  args: { rootRef: fn(), wrapperProps: { title: "The root" }, id: "seat" },
  play: async ({ args, canvas }) => {
    await expect(args.rootRef).toHaveBeenCalledWith(canvas.getByTitle("The root"));
    await expect(canvas.getByRole("checkbox", { name })).toHaveAttribute("id", "seat");
  },
};
