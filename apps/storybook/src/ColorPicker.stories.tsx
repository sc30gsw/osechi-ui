import { ColorPicker, Group, Stack, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { expect, fireEvent, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

type Canvas = ReturnType<typeof within>;

const swatches = [
  "#2e2e2e",
  "#868e96",
  "#fa5252",
  "#e64980",
  "#be4bdb",
  "#7950f2",
  "#4c6ef5",
  "#228be6",
  "#15aabf",
  "#12b886",
  "#40c057",
  "#82c91e",
  "#fab005",
  "#fd7e14",
];

const areaIn = (canvas: Canvas) => canvas.getByRole("slider", { name: "Shade" });

const pressArea = async (canvas: Canvas, x: number, y: number) => {
  const { left, top, width, height } = areaIn(canvas).getBoundingClientRect();
  const place = { clientX: left + width * x, clientY: top + height * y };
  await fireEvent.mouseDown(areaIn(canvas), place);
  await waitFor(() => expect(areaIn(canvas).querySelector("[data-dragging]")).not.toBeNull());
  await fireEvent.mouseUp(document);
};

/** Give `saturationLabel`, `hueLabel` and, with an opacity, `alphaLabel`: a screen reader reads them out. */
const meta = {
  component: ColorPicker,
  argTypes: argTypesOf(ColorPicker),
  args: {
    defaultValue: "#228be6",
    saturationLabel: "Shade",
    hueLabel: "Hue",
    alphaLabel: "Opacity",
  },
} satisfies ComponentMeta<typeof ColorPicker>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { withPicker: true, fullWidth: false },
  play: async ({ canvas }) => {
    await expect(areaIn(canvas)).toHaveAttribute("aria-valuetext", "rgba(34, 139, 230, 1)");
    await expect(canvas.getAllByRole("slider")).toHaveLength(2);
    await expect(areaIn(canvas).clientWidth).toBeLessThan(320);
  },
};

export const Live: Story = {
  args: { format: "rgba", focusable: true },
  render: (props) => {
    const [value, setValue] = createSignal("rgba(47, 119, 150, 0.7)");
    return (
      <Stack gap="xs">
        <ColorPicker {...props} value={value()} onChange={(next) => setValue(next)} />
        <Text data-testid="text">{value()}</Text>
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(areaIn(canvas)).toHaveFocus();
    await userEvent.keyboard("{End}");
    await expect(canvas.getByTestId("text")).toHaveTextContent("rgba(0, 105, 150, 0.7)");
    await userEvent.tab();
    await userEvent.keyboard("{Home}");
    await expect(canvas.getByTestId("text")).toHaveTextContent("rgba(150, 0, 0, 0.7)");
    await userEvent.tab();
    await userEvent.keyboard("{End}");
    await expect(canvas.getByTestId("text")).toHaveTextContent("rgba(150, 0, 0, 1)");
  },
};

export const Dragged: Story = {
  args: { format: "hex", defaultValue: "#ff0000", onChange: fn(), onChangeEnd: fn() },
  play: async ({ args, canvas }) => {
    await pressArea(canvas, 0.5, 0);
    await waitFor(() => expect(args.onChangeEnd).toHaveBeenCalledExactlyOnceWith("#ff8080"));
    await expect(args.onChange).toHaveBeenLastCalledWith("#ff8080");
  },
};

export const Formats: Story = {
  render: (props) => (
    <Group align="flex-start">
      <For each={["hex", "hexa", "rgb", "rgba", "hsl", "hsla"] as const}>
        {(format) => {
          const [value, setValue] = createSignal("#228be6");
          return (
            <Stack gap={4}>
              <Text>{format}</Text>
              <ColorPicker
                {...props}
                size="xs"
                format={format}
                saturationLabel={format}
                value={value()}
                onChange={(next) => setValue(next)}
              />
              <Text data-testid={format}>{value()}</Text>
            </Stack>
          );
        }}
      </For>
    </Group>
  ),
  play: async ({ canvas }) => {
    const written = {
      hex: "#1786e6",
      hexa: "#1786e6ff",
      rgb: "rgb(23, 134, 230)",
      rgba: "rgba(23, 134, 230, 1)",
      hsl: "hsl(208, 82%, 50%)",
      hsla: "hsla(208, 82%, 50%, 1)",
    };
    for (const [format, text] of Object.entries(written)) {
      canvas.getByRole("slider", { name: format }).focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(canvas.getByTestId(format)).toHaveTextContent(text);
    }
  },
};

export const Swatches: Story = {
  args: {
    swatches,
    swatchesPerRow: 7,
    onChange: fn(),
    onColorSwatchClick: fn(),
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "#40c057" }));
    await expect(args.onColorSwatchClick).toHaveBeenCalledExactlyOnceWith("#40c057");
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("#40c057");
    await expect(canvas.getByRole("button", { name: "#40c057" })).toHaveAttribute("data-chosen");
  },
};

export const OnlySwatches: Story = {
  args: { withPicker: false, swatches, swatchesPerRow: 7 },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("slider")).toBeNull();
    await expect(canvas.getAllByRole("button")).toHaveLength(14);
  },
};

export const Sizes: Story = {
  render: (props) => (
    <Group align="flex-start">
      <For each={["xs", "sm", "md", "lg", "xl"] as const}>
        {(size) => <ColorPicker {...props} format="rgba" size={size} saturationLabel={size} />}
      </For>
    </Group>
  ),
  play: async ({ canvas }) => {
    const heights = ["xs", "sm", "md", "lg", "xl"].map(
      (name) => canvas.getByRole("slider", { name }).clientHeight,
    );
    await expect(heights).toEqual([100, 110, 120, 140, 160]);
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true, format: "rgba", swatches, swatchesPerRow: 14 },
  play: async ({ canvas }) => {
    await expect(areaIn(canvas).clientWidth).toBeGreaterThan(320);
  },
};

export const Radius: Story = {
  args: { radius: 0, format: "rgba", swatches, swatchesPerRow: 7 },
  play: async ({ canvas }) => {
    const swatch = canvas.getByRole("button", { name: "#40c057" });
    await expect(getComputedStyle(swatch).borderTopLeftRadius).toBe("0px");
  },
};

export const OutOfTheTabOrder: Story = {
  args: { focusable: false, swatches },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(areaIn(canvas)).not.toHaveFocus();
  },
};

export const InAForm: Story = {
  args: { name: "ink", hiddenInputProps: { id: "ink-field" } },
  render: (props) => (
    <form aria-label="Pen">
      <ColorPicker {...props} />
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form", { name: "Pen" });
    await expect(new FormData(form).get("ink")).toBe("#228be6");
    await expect(form.querySelector("#ink-field")).not.toBeNull();
  },
};
