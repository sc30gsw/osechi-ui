import { Button, DownloadTrigger } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const order = "box,price\nThree-tier,18000";

const meta = {
  component: DownloadTrigger,
  argTypes: argTypesOf(DownloadTrigger),
  args: {
    data: order,
    fileName: "order.csv",
    mimeType: "text/csv",
    onDownloadComplete: fn(),
    onError: fn(),
    children: ({ download, loading }) => (
      <Button loading={loading()} onClick={download}>
        Download the order
      </Button>
    ),
  },
} satisfies ComponentMeta<typeof DownloadTrigger>;

export default meta;

type Story = ComponentStory<typeof meta>;

function filesTaken() {
  const names: string[] = [];
  const click = spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download);
  });
  return { names, [Symbol.dispose]: () => click.mockRestore() };
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ args, canvas }) => {
    using taken = filesTaken();
    await userEvent.click(canvas.getByRole("button"));
    await expect(taken.names).toEqual(["order.csv"]);
    await expect(args.onDownloadComplete).toHaveBeenCalledTimes(1);
  },
};

const heldOrder = Promise.withResolvers<string>();

export const LoadsWhileItsDataIsMade: Story = {
  args: { data: () => heldOrder.promise },
  play: async ({ args, canvas }) => {
    using taken = filesTaken();
    const control = canvas.getByRole("button");
    await userEvent.click(control);
    await waitFor(() => expect(control).toHaveAttribute("data-loading"));
    await expect(taken.names).toEqual([]);
    heldOrder.resolve(order);
    await waitFor(() => expect(control).not.toHaveAttribute("data-loading"));
    await expect(taken.names).toEqual(["order.csv"]);
    await expect(args.onDownloadComplete).toHaveBeenCalledTimes(1);
  },
};

const outOfStock = new Error("The order could not be read.");

export const TellsOnErrorWhenItsDataFails: Story = {
  args: { data: () => Promise.reject(outOfStock) },
  play: async ({ args, canvas }) => {
    using taken = filesTaken();
    await userEvent.click(canvas.getByRole("button"));
    await waitFor(() => expect(args.onError).toHaveBeenCalledWith(outOfStock));
    await expect(taken.names).toEqual([]);
  },
};
