import { NumberFormatter, Stack } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf, type Observation } from "#/every-value.tsx";

const meta = {
  component: NumberFormatter,
  argTypes: argTypesOf(NumberFormatter),
  args: { value: "1234567.891", thousandSeparator: true },
} satisfies ComponentMeta<typeof NumberFormatter>;

export default meta;

type Story = ComponentStory<typeof meta>;

const textIn = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll(".osechi-NumberFormatter-root")].map(
    ({ textContent }) => textContent,
  );

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(textIn(canvasElement)).toEqual(["1,234,567.891"]);
  },
};

export const PrefixAndSuffix: Story = {
  render: () => (
    <Stack>
      <NumberFormatter value={-1280} prefix="$" thousandSeparator />
      <NumberFormatter value={72.5} suffix=" kg" />
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    await expect(textIn(canvasElement)).toEqual(["-$1,280", "72.5 kg"]);
  },
};

export const DecimalScale: Story = {
  args: { decimalScale: 2 },
  play: async ({ canvasElement }) => {
    await expect(textIn(canvasElement)).toEqual(["1,234,567.89"]);
  },
};

export const FixedDecimalScale: Story = {
  args: { value: 12.5, decimalScale: 2, fixedDecimalScale: true },
  play: async ({ canvasElement }) => {
    await expect(textIn(canvasElement)).toEqual(["12.50"]);
  },
};

export const Separators: Story = {
  args: { thousandSeparator: ".", decimalSeparator: "," },
  play: async ({ canvasElement }) => {
    await expect(textIn(canvasElement)).toEqual(["1.234.567,891"]);
  },
};

export const LongNumbers: Story = {
  args: { value: "98765432109876543210.129", decimalScale: 2 },
  play: async ({ canvasElement }) => {
    await expect(textIn(canvasElement)).toEqual(["98,765,432,109,876,543,210.13"]);
  },
};

const writtenNumber: Observation = {
  name: "the number it writes",
  of: (container) => [[container.textContent ?? ""]],
};

const everyThousandsGroupStyle = everyValueOf(meta, "thousandsGroupStyle", {
  observe: writtenNumber,
});

export const EveryThousandsGroupStyle: Story = {
  ...everyThousandsGroupStyle,
  play: everyThousandsGroupStyle.play,
};

const everyAllowNegative = everyValueOf(meta, "allowNegative", {
  args: { value: -1234.5 },
  observe: writtenNumber,
});

export const EveryAllowNegative: Story = { ...everyAllowNegative, play: everyAllowNegative.play };

const everyFixedDecimalScale = everyValueOf(meta, "fixedDecimalScale", {
  args: { value: 12.5, decimalScale: 2 },
  observe: writtenNumber,
});

export const EveryFixedDecimalScale: Story = {
  ...everyFixedDecimalScale,
  play: everyFixedDecimalScale.play,
};
