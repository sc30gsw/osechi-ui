import { Button, FileButton, Group } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: FileButton,
  argTypes: argTypesOf(FileButton),
  args: {
    accept: "image/png,image/jpeg",
    onChange: fn(),
    children: ({ onClick }) => <Button onClick={onClick}>Upload a photo</Button>,
  },
} satisfies ComponentMeta<typeof FileButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

const inputIn = (canvasElement: HTMLElement) => {
  const input = canvasElement.querySelector("input");
  if (input === null) throw new Error("The story drew no file input.");
  return input;
};

const photo = new File(["a"], "photo.png", { type: "image/png" });
const menu = new File(["b"], "menu.png", { type: "image/png" });

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { disabled: false, multiple: false },
  play: async ({ args, canvas, canvasElement }) => {
    const input = inputIn(canvasElement);
    using click = spyOn(input, "click").mockImplementation(() => undefined);
    await userEvent.click(canvas.getByRole("button"));
    await expect(click).toHaveBeenCalledTimes(1);
    await userEvent.upload(input, photo);
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(photo));
  },
};

export const OpensNothingWhileDisabled: Story = {
  args: {
    disabled: true,
    children: ({ onClick }) => <Button onClick={onClick}>Uploads are closed</Button>,
  },
  play: async ({ canvas, canvasElement }) => {
    using click = spyOn(inputIn(canvasElement), "click").mockImplementation(() => undefined);
    await userEvent.click(canvas.getByRole("button"));
    await expect(click).not.toHaveBeenCalled();
  },
};

export const SeveralFiles: Story = {
  args: { multiple: true },
  play: async ({ args, canvasElement }) => {
    await userEvent.upload(inputIn(canvasElement), [photo, menu]);
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith([photo, menu]));
  },
};

export const SentWithAForm: Story = {
  args: { form: "order", name: "photo", ref: fn() },
  render: (args) => (
    <>
      <form id="order" aria-label="Order" />
      <FileButton {...args} />
    </>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const input = inputIn(canvasElement);
    await expect(args.ref).toHaveBeenCalledWith(input);
    const form = canvas.getByRole<HTMLFormElement>("form", { name: "Order" });
    await expect(form.elements.namedItem("photo")).toBe(input);
  },
};

export const EmptiedByTheApp: Story = {
  render: (args) => {
    const held = { reset: () => {} };
    return (
      <Group>
        <FileButton
          {...args}
          resetRef={(reset) => {
            held.reset = reset;
          }}
        />
        <Button variant="subtle" onClick={() => held.reset()}>
          Remove
        </Button>
      </Group>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const input = inputIn(canvasElement);
    await userEvent.upload(input, photo);
    await expect(input.files).toHaveLength(1);
    await userEvent.click(canvas.getByRole("button", { name: "Remove" }));
    await expect(input.files).toHaveLength(0);
  },
};

export const InputWithATitle: Story = {
  args: { inputProps: { title: "Photo of the box" } },
  play: async ({ canvasElement }) => {
    await expect(inputIn(canvasElement)).toHaveAttribute("title", "Photo of the box");
  },
};

export const CameraAtTheBack: Story = {
  args: { capture: "environment" },
  play: async ({ canvasElement }) => {
    await expect(inputIn(canvasElement)).toHaveAttribute("capture", "environment");
  },
};

export const CameraAtTheFront: Story = {
  args: { capture: "user" },
  play: async ({ canvasElement }) => {
    await expect(inputIn(canvasElement)).toHaveAttribute("capture", "user");
  },
};

export const NoCamera: Story = {
  args: { capture: false },
  play: async ({ canvasElement }) => {
    await expect(inputIn(canvasElement)).not.toHaveAttribute("capture");
  },
};
