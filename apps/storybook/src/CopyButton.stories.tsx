import { Button, CopyButton } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, spyOn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const link = "https://example.com/menu";

const meta = {
  component: CopyButton,
  argTypes: argTypesOf(CopyButton),
  args: {
    value: link,
    children: ({ copied, copy }) => (
      <Button color={copied() ? "teal" : undefined} onClick={copy}>
        {copied() ? "Copied" : "Copy link"}
      </Button>
    ),
  },
} satisfies ComponentMeta<typeof CopyButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

function acceptedCopies() {
  return spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button")).toHaveTextContent("Copy link");
  },
};

export const CopiesItsValueAndSaysSo: Story = {
  play: async ({ canvas }) => {
    using writeText = acceptedCopies();
    const control = canvas.getByRole("button");
    await userEvent.click(control);
    await waitFor(() => expect(control).toHaveTextContent("Copied"));
    await expect(writeText).toHaveBeenCalledWith(link);
    await expect(control).toHaveFocus();
    await waitFor(() => expect(control).toHaveTextContent("Copy link"), { timeout: 3000 });
  },
};

export const StaysCopiedForItsTimeout: Story = {
  args: { timeout: 60_000 },
  play: async ({ canvas }) => {
    using _writeText = acceptedCopies();
    const control = canvas.getByRole("button");
    await userEvent.click(control);
    await waitFor(() => expect(control).toHaveTextContent("Copied"));
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await expect(control).toHaveTextContent("Copied");
  },
};
