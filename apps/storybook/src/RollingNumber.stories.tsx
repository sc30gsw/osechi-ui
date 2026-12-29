import { Button, Group, RollingNumber, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { expect, userEvent } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf, type Observation } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: RollingNumber,
  argTypes: argTypesOf(RollingNumber),
  args: { value: 1234.56, prefix: "$ ", thousandSeparator: true },
} satisfies ComponentMeta<typeof RollingNumber>;

export default meta;

type Story = ComponentStory<typeof meta>;

const rootsIn = (canvasElement: Element) => [
  ...canvasElement.querySelectorAll(".osechi-RollingNumber-root"),
];

const namesIn = (canvasElement: Element) =>
  rootsIn(canvasElement).map((root) => root.getAttribute("aria-label"));

const directionsIn = (canvasElement: Element) =>
  [...canvasElement.querySelectorAll(".osechi-RollingNumber-digitColumn")].map((column) =>
    column.getAttribute("data-direction"),
  );

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(namesIn(canvasElement)).toEqual(["$ 1,234.56"]);
  },
};

export const RollsToANewValue: Story = {
  args: { value: 98, prefix: undefined },
  render: (args) => {
    const [value, setValue] = createSignal(98);
    return (
      <Stack>
        <RollingNumber {...args} value={value()} fz={40} />
        <Group>
          <Button onClick={() => setValue((now) => now + 3)}>Add 3</Button>
          <Button onClick={() => setValue((now) => now - 3)}>Take 3</Button>
        </Group>
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(directionsIn(canvasElement)).toEqual([null, null]);
    await userEvent.click(canvas.getByRole("button", { name: "Add 3" }));
    await expect(namesIn(canvasElement)).toEqual(["101"]);
    await expect(directionsIn(canvasElement)).toEqual([null, "up", "up"]);
    await userEvent.click(canvas.getByRole("button", { name: "Take 3" }));
    await expect(namesIn(canvasElement)).toEqual(["98"]);
    await expect(directionsIn(canvasElement)).toEqual(["down", "down", "down"]);
  },
};

export const SlowAndEven: Story = {
  ...RollsToANewValue,
  args: { ...RollsToANewValue.args, animationDuration: 2000, timingFunction: "linear" },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add 3" }));
    const rolling = canvasElement.querySelector('[data-direction="up"]');
    if (rolling === null) throw new Error("no digit rolls");
    const style = getComputedStyle(rolling);
    await expect(style.animationDuration).toBe("2s");
    await expect(style.animationTimingFunction).toBe("linear");
  },
};

export const PrefixAndSuffix: Story = {
  render: () => (
    <Stack>
      <RollingNumber value={-1280} prefix="$ " thousandSeparator />
      <RollingNumber value={72.5} suffix=" kg" />
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    await expect(namesIn(canvasElement)).toEqual(["$ -1,280", "72.5 kg"]);
  },
};

export const Separators: Story = {
  args: { value: 1234567.891, thousandSeparator: ".", decimalSeparator: "," },
  play: async ({ canvasElement }) => {
    await expect(namesIn(canvasElement)).toEqual(["$ 1.234.567,891"]);
  },
};

export const DecimalScale: Story = {
  args: { value: 12.999, decimalScale: 1 },
  play: async ({ canvasElement }) => {
    await expect(namesIn(canvasElement)).toEqual(["$ 13"]);
  },
};

export const ReadAfterEachChange: Story = {
  ...RollsToANewValue,
  args: { ...RollsToANewValue.args, withLiveRegion: true },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add 3" }));
    await expect(canvas.getByRole("status")).toBe(rootsIn(canvasElement)[0]);
    await expect(canvas.getByText("101")).toBeInTheDocument();
  },
};

const writtenNumber: Observation = {
  name: "the number it shows",
  of: (container) => namesIn(container).map((name) => [name ?? ""]),
};

const everyFixedDecimalScale = everyValueOf(meta, "fixedDecimalScale", {
  args: { value: 12.5, decimalScale: 2 },
  observe: writtenNumber,
});

export const EveryFixedDecimalScale: Story = {
  ...everyFixedDecimalScale,
  play: everyFixedDecimalScale.play,
};

const everyTabularNumbers = everyValueOf(meta, "tabularNumbers", {
  args: { value: 1111.11 },
  observe: {
    name: "the shapes of the digits it asks the font for",
    of: (container) =>
      rootsIn(container).map((root) => [getComputedStyle(root).fontVariantNumeric]),
  },
});

export const EveryTabularNumbers: Story = {
  ...everyTabularNumbers,
  play: everyTabularNumbers.play,
};

const everyWithLiveRegion = everyValueOf(meta, "withLiveRegion", {
  observe: {
    name: "the role a screen reader hears",
    of: (container) => rootsIn(container).map((root) => [root.getAttribute("role") ?? ""]),
  },
});

export const EveryWithLiveRegion: Story = {
  ...everyWithLiveRegion,
  play: everyWithLiveRegion.play,
};
