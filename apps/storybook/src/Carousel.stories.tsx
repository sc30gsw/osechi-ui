import { Carousel } from "@osechi/carousel";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import type { within } from "storybook/test";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const colours = ["#0b5fae", "#0f6b4f", "#7a3fa0", "#a1421c", "#4b5563", "#9a2463"];

const slideStyle = (index: number): JSX.CSSProperties => ({
  display: "grid",
  "place-items": "center",
  height: "100%",
  "min-height": "11rem",
  "border-radius": "0.5rem",
  color: "#fff",
  "background-color": colours[index % colours.length],
});

function Photos(props: { count: number }) {
  return (
    <For each={Array.from({ length: props.count }, (_, index) => index)}>
      {(index) => (
        <Carousel.Slide>
          <div style={slideStyle(index)}>Photo {index + 1}</div>
        </Carousel.Slide>
      )}
    </For>
  );
}

const meta = {
  component: Carousel,
  argTypes: argTypesOf(Carousel),
  args: { "aria-label": "Photos", height: 200, withIndicators: true, onSlideChange: fn() },
  render: (args) => (
    <Carousel {...args}>
      <Photos count={6} />
    </Carousel>
  ),
} satisfies ComponentMeta<typeof Carousel>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

type Canvas = ReturnType<typeof within>;

const shows = (canvas: Canvas, slide: number, count = 6) =>
  waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent(`Slide ${slide} of ${count}`));

const next = (canvas: Canvas) => canvas.getByRole("button", { name: "Next slide" });

export const Default: Story = {
  play: async ({ canvas, args }) => {
    await shows(canvas, 1);
    await userEvent.click(next(canvas));
    await shows(canvas, 2);
    await expect(args.onSlideChange).toHaveBeenLastCalledWith(1);
  },
};

export const Indicators: Story = {
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await userEvent.click(canvas.getByRole("tab", { name: "Go to slide 4" }));
    await shows(canvas, 4);
    await expect(canvas.getByRole("tab", { selected: true })).toHaveAccessibleName("Go to slide 4");
  },
};

export const ArrowKeys: Story = {
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    next(canvas).focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await shows(canvas, 3);
    await userEvent.keyboard("{Home}");
    await shows(canvas, 1);
  },
};

export const SeveralSlidesInView: Story = {
  args: { slideSize: "50%", slideGap: "md", options: { align: "start", slidesToScroll: 2 } },
  play: async ({ canvas }) => {
    await shows(canvas, 1, 3);
    await userEvent.click(next(canvas));
    await shows(canvas, 2, 3);
  },
};

export const SizedByThePage: Story = {
  args: {
    slideSize: { base: "100%", sm: "50%", md: "33.333333%" },
    slideGap: { base: 0, sm: "md" },
  },
};

export const SizedByItsOwnWidth: Story = {
  args: {
    type: "container",
    slideSize: { base: "100%", "300px": "50%", "500px": "33.333333%" },
    slideGap: { base: 0, "300px": "md" },
  },
};

export const Loop: Story = {
  args: { options: { loop: true } },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await userEvent.click(canvas.getByRole("button", { name: "Previous slide" }));
    await shows(canvas, 6);
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await userEvent.click(next(canvas));
    await shows(canvas, 2);
  },
};

export const RightToLeft: Story = {
  args: { dir: "rtl", slideSize: "50%", slideGap: "md" },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    const [first, second] = canvas.getAllByRole("group", { hidden: true });
    await expect(second?.getBoundingClientRect().left).toBeLessThan(
      first?.getBoundingClientRect().left ?? 0,
    );
  },
};

export const LargeControlsWithIcons: Story = {
  args: { controlSize: 48, controlsOffset: "xl", nextControlIcon: "→", previousControlIcon: "←" },
};

export const WithoutControls: Story = {
  args: { withControls: false },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await expect(canvas.queryByRole("button", { name: "Next slide" })).toBeNull();
  },
};

export const Autoplay: Story = {
  args: { autoplay: { delay: 2000 } },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await userEvent.click(canvas.getByRole("button", { name: "Stop automatic slide show" }));
    await expect(canvas.getByRole("button", { name: "Start automatic slide show" })).toBeVisible();
  },
};

export const AutoplayWithJump: Story = {
  args: { autoplay: { delay: 2000, jump: true } },
};
