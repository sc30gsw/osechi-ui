import { Button, FileButton } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: FileButton,
  argTypes: argTypesOf(FileButton),
  args: {
    accept: "image/png,image/jpeg",
    inputProps: { "aria-label": "Photo" },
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

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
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
