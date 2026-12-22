import { Button, Loader } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Loader,
  argTypes: argTypesOf(Loader),
  args: {},
} satisfies ComponentMeta<typeof Loader>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const loader = canvas.getByRole("status", { name: "Loading" });
    await expect(loader).toHaveAttribute("data-type", "oval");
  },
};

const delaysIn = (loader: HTMLElement) =>
  [...loader.querySelectorAll("rect, circle")].map(
    (piece) => getComputedStyle(piece).animationDelay,
  );

export const Types: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", "align-items": "center" }}>
      <Loader type="oval" aria-label="Oval loader" />
      <Loader type="bars" aria-label="Bars loader" />
      <Loader type="dots" aria-label="Dots loader" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status", { name: "Oval loader" })).toHaveAttribute(
      "data-type",
      "oval",
    );
    await expect(canvas.getByRole("status", { name: "Bars loader" })).toHaveAttribute(
      "data-type",
      "bars",
    );
    await expect(canvas.getByRole("status", { name: "Dots loader" })).toHaveAttribute(
      "data-type",
      "dots",
    );
    await expect(delaysIn(canvas.getByRole("status", { name: "Bars loader" }))).toEqual([
      "-0.24s",
      "-0.12s",
      "0s",
    ]);
    await expect(delaysIn(canvas.getByRole("status", { name: "Dots loader" }))).toEqual([
      "0s",
      "0.4s",
      "0s",
    ]);
  },
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", "align-items": "center" }}>
      <Loader size="xs" aria-label="Extra small loader" />
      <Loader size="sm" aria-label="Small loader" />
      <Loader size="md" aria-label="Medium loader" />
      <Loader size="lg" aria-label="Large loader" />
      <Loader size="xl" aria-label="Extra large loader" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(
      getComputedStyle(canvas.getByRole("status", { name: "Extra large loader" })).width,
    ).toBe("40px");
  },
};

export const Colors: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", "align-items": "center" }}>
      <Loader color="red" aria-label="Red loader" />
      <Loader color="teal.6" aria-label="Teal loader" />
      <Loader color="rgb(250, 128, 114)" aria-label="Custom colour loader" />
    </div>
  ),
  play: async ({ canvas }) => {
    const path = canvas.getByRole("status", { name: "Custom colour loader" }).querySelector("path");
    await expect(path).not.toBeNull();
    await expect(path ? getComputedStyle(path).stroke : "").toBe("rgb(250, 128, 114)");
  },
};

export const CustomLoader: Story = {
  args: {
    type: "custom",
    loaders: { custom: (root) => <strong {...root}>...</strong> },
    "aria-label": "Custom loader",
  },
  play: async ({ canvas }) => {
    const loader = canvas.getByRole("status", { name: "Custom loader" });
    await expect(loader).toHaveTextContent("...");
    await expect(loader.localName).toBe("strong");
  },
};

export const CustomChildren: Story = {
  args: { children: "Wait", "aria-label": "Text loader" },
  play: async ({ canvas }) => {
    const loader = canvas.getByRole("status", { name: "Text loader" });
    await expect(loader).toHaveTextContent("Wait");
    await expect(loader.localName).toBe("div");
  },
};

export const ButtonAsChildren: Story = {
  args: { "aria-label": "Upload" },
  render: (args) => {
    const [cancelled, setCancelled] = createSignal(false);
    return (
      <Loader {...args}>
        <Button onClick={() => setCancelled(true)}>
          {cancelled() ? "Cancelled" : "Cancel the upload"}
        </Button>
      </Loader>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Cancel the upload" }));
    await expect(canvas.getByRole("button", { name: "Cancelled" })).toBeVisible();
  },
};
