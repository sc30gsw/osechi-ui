import { FileSize } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: FileSize,
  argTypes: argTypesOf(FileSize),
  args: { value: 1_450_000, locale: "en-US" },
} satisfies ComponentMeta<typeof FileSize>;

export default meta;

type Story = ComponentStory<typeof meta>;

const writes =
  (text: string) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await expect(canvasElement.textContent).toBe(text);
  };

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { unit: "byte", unitSystem: "decimal", unitDisplay: "short" },
  play: writes("1.45 MB"),
};

export const Binary: Story = { args: { unitSystem: "binary" }, play: writes("1.38 MiB") };

export const Bits: Story = { args: { unit: "bit" }, play: writes("1.45 Mb") };

export const Long: Story = { args: { unitDisplay: "long" }, play: writes("1.45 megabytes") };

export const Narrow: Story = { args: { unitDisplay: "narrow" }, play: writes("1.45MB") };

export const WholeNumber: Story = { args: { maximumFractionDigits: 0 }, play: writes("1 MB") };

export const German: Story = {
  args: { locale: "de-DE", unitDisplay: "long" },
  play: writes("1,45 Megabyte"),
};
