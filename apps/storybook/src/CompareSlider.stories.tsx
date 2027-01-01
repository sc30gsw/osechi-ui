import { CompareSlider, type CompareSliderProps } from "@osechi/core";
import { createSignal } from "solid-js";
import { expect, fn, userEvent } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

function Hills(props: { readonly season: "spring" | "autumn" }) {
  const isSpring = () => props.season === "spring";
  return (
    <svg
      role="img"
      aria-label={isSpring() ? "The hills in spring" : "The hills in autumn"}
      viewBox="0 0 480 240"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      style={{ display: "block" }}
    >
      <path d="M0 0h480v240H0z" fill={isSpring() ? "#bfe3f5" : "#f7d9b0"} />
      <circle cx="370" cy="60" r="28" fill={isSpring() ? "#fff3b0" : "#ff9d5c"} />
      <path d="M0 170 110 80l90 80 80-60 200 120v20H0z" fill={isSpring() ? "#6fae7d" : "#b5652f"} />
      <path d="M0 205q120-50 240-10t240-20v65H0z" fill={isSpring() ? "#3f7f52" : "#7d3f20"} />
    </svg>
  );
}

const meta = {
  component: CompareSlider,
  argTypes: argTypesOf(CompareSlider),
  args: { "aria-label": "Compare spring and autumn", h: 240, maw: 480, onPositionChange: fn() },
  render: (args: CompareSliderProps) => (
    <CompareSlider before={<Hills season="spring" />} after={<Hills season="autumn" />} {...args} />
  ),
} satisfies ComponentMeta<typeof CompareSlider>;

export default meta;

type Story = ComponentStory<typeof meta>;

const configuratorArgs = { before: "Spring", after: "Autumn" };

export const Configurator: Story = {
  ...configuratorOf({ ...meta, args: { ...meta.args, ...configuratorArgs } }),
  args: configuratorArgs,
};

export const Default: Story = {
  play: async ({ canvas, args }) => {
    const handle = canvas.getByRole("slider", { name: "Compare spring and autumn" });
    await expect(handle).toHaveAttribute("aria-valuenow", "50");
    handle.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(handle).toHaveAttribute("aria-valuenow", "55");
    await expect(args.onPositionChange).toHaveBeenCalledWith(55);
  },
};

export const DefaultPosition: Story = {
  args: { defaultPosition: 20 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider")).toHaveAttribute("aria-valuenow", "20");
  },
};

export const Horizontal: Story = {
  args: { orientation: "horizontal" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider")).toHaveAttribute("aria-orientation", "horizontal");
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider")).toHaveAttribute("aria-orientation", "vertical");
  },
};

export const Controlled: Story = {
  render: (args: CompareSliderProps) => {
    const [position, setPosition] = createSignal(30);
    return (
      <>
        <CompareSlider
          before={<Hills season="spring" />}
          after={<Hills season="autumn" />}
          {...args}
          position={position()}
          onPositionChange={(position) => setPosition(position)}
        />
        <p>{Math.round(position())}% of spring</p>
      </>
    );
  },
  play: async ({ canvas }) => {
    canvas.getByRole("slider").focus();
    await userEvent.keyboard("{Home}");
    await expect(canvas.getByText("0% of spring")).toBeVisible();
  },
};

const moveOverAQuarterOf = async (canvasElement: HTMLElement) => {
  const root = canvasElement.querySelector(`.${CompareSlider.classes.root}`);
  if (root === null) throw new Error("the slider has no root");
  const { left, top, width } = root.getBoundingClientRect();
  await userEvent.pointer({
    target: root,
    coords: { clientX: left + width / 4, clientY: top + 10 },
  });
};

export const ChangePositionOnHover: Story = {
  args: { changePositionOnHover: true },
  play: async ({ canvas, canvasElement }) => {
    await moveOverAQuarterOf(canvasElement);
    await expect(canvas.getByRole("slider")).toHaveAttribute("aria-valuenow", "25");
  },
};

export const StaysUnderAHover: Story = {
  args: { changePositionOnHover: false },
  play: async ({ canvas, canvasElement }) => {
    await moveOverAQuarterOf(canvasElement);
    await expect(canvas.getByRole("slider")).toHaveAttribute("aria-valuenow", "50");
  },
};

export const CustomHandle: Story = {
  render: (args: CompareSliderProps) => (
    <CompareSlider
      before={<Hills season="spring" />}
      after={<Hills season="autumn" />}
      {...args}
      handle={
        <span
          style={{
            background: "#111",
            "border-radius": "4px",
            color: "#fff",
            padding: "4px 8px",
          }}
        >
          Drag
        </span>
      }
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider")).toHaveTextContent("Drag");
  },
};

export const WithHandle: Story = {
  args: { disabled: false, withHandle: true },
  play: async ({ canvas }) => {
    const handle = canvas.getByRole("slider");
    await expect(getComputedStyle(handle).opacity).toBe("1");
    await expect(handle).not.toHaveAttribute("aria-disabled", "true");
  },
};

export const WithoutHandle: Story = {
  args: { withHandle: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("slider")).opacity).toBe("0");
  },
};

export const Transition: Story = {
  args: { transition: 300, keyboardStep: 25 },
  play: async ({ canvas }) => {
    const divider = canvas.getByRole("slider").parentElement;
    if (divider === null) throw new Error("the handle has no divider");
    await expect(getComputedStyle(divider).transitionDuration).toBe("0.3s");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider")).toHaveAttribute("aria-disabled", "true");
  },
};

const everyOrientation = everyValueOf(meta, "orientation", {
  observe: {
    name: "the direction of the handle",
    of: (container) => {
      const handle = container.querySelector('[role="slider"]');
      return [[handle?.getAttribute("aria-orientation") ?? "none"]];
    },
  },
});

export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };
