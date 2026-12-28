import { Carousel, type CarouselApi } from "@osechi/carousel";
import { Progress, Stack } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { createSignal, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import type { within } from "storybook/test";
import { expect, fn, mocked, userEvent, waitFor } from "storybook/test";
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

function firstTwoSlides(canvas: Canvas) {
  const [first, second] = canvas.getAllByRole("group", { hidden: true });
  if (first === undefined || second === undefined) throw new Error("the carousel has one slide.");
  return { first: first.getBoundingClientRect(), second: second.getBoundingClientRect() };
}

const carouselBox = (canvas: Canvas) =>
  canvas.getByRole("region", { name: "Photos" }).getBoundingClientRect();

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
    await userEvent.click(canvas.getByRole("button", { name: "Go to slide 4" }));
    await shows(canvas, 4);
    await expect(canvas.getByRole("button", { current: true })).toHaveAccessibleName(
      "Go to slide 4",
    );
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

const narrowCarousel = { w: 250, slideSize: { base: "100%", xs: "50%" } };

export const NarrowCarouselSizedByThePage: Story = {
  args: { ...narrowCarousel, type: "media" },
  play: async ({ canvas }) => {
    const isWidePage = window.matchMedia("(min-width: 36em)").matches;
    await waitFor(() =>
      expect(firstTwoSlides(canvas).first.width).toBeCloseTo(isWidePage ? 125 : 250, 0),
    );
  },
};

export const NarrowCarouselSizedByItsOwnWidth: Story = {
  args: { ...narrowCarousel, type: "container" },
  play: async ({ canvas }) => {
    await waitFor(() => expect(firstTwoSlides(canvas).first.width).toBeCloseTo(250, 0));
  },
};

export const GapInsideTheSlideSize: Story = {
  args: { includeGapInSize: true, slideSize: "50%", slideGap: "md" },
  play: async ({ canvas }) => {
    const { right } = carouselBox(canvas);
    await waitFor(() => expect(firstTwoSlides(canvas).second.right).toBeCloseTo(right, 0));
  },
};

export const GapAddedToTheSlideSize: Story = {
  args: { includeGapInSize: false, slideSize: "50%", slideGap: "md" },
  play: async ({ canvas }) => {
    const { width } = carouselBox(canvas);
    await waitFor(() => expect(firstTwoSlides(canvas).first.width).toBeCloseTo(width / 2, 0));
  },
};

export const StartsAtTheThirdSlide: Story = {
  args: { initialSlide: 2 },
  play: async ({ canvas }) => shows(canvas, 3),
};

export const RequestsForASlide: Story = {
  args: { onNextSlide: fn(), onPreviousSlide: fn() },
  play: async ({ canvas, args }) => {
    await shows(canvas, 1);
    await userEvent.click(next(canvas));
    await expect(args.onNextSlide).toHaveBeenCalledOnce();
    await shows(canvas, 2);
    await userEvent.click(canvas.getByRole("button", { name: "Previous slide" }));
    await expect(args.onPreviousSlide).toHaveBeenCalledOnce();
  },
};

export const MovedByTheApp: Story = {
  args: { getApi: fn() },
  play: async ({ canvas, args }) => {
    if (args.getApi === undefined) throw new Error("the story gives getApi.");
    const { calls } = mocked(args.getApi).mock;
    await shows(canvas, 1);
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]?.[0].scrollTo(3);
    await shows(canvas, 4);
  },
};

export const WithAProgressBar: Story = {
  args: { initialSlide: 2, withIndicators: false },
  render: (args) => {
    const [progress, setProgress] = createSignal(0);
    const follow = (api: CarouselApi) => {
      const read = () => setProgress(Math.round(api.scrollProgress() * 100));
      read();
      api.on("scroll", read);
    };
    return (
      <Stack gap="sm">
        <Carousel {...args} getApi={follow}>
          <Photos count={6} />
        </Carousel>
        <Progress aria-label="Photos passed" value={progress()} />
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Photos passed" });
    await waitFor(() => expect(bar).toHaveAttribute("aria-valuenow", "40"));
    await userEvent.click(next(canvas));
    await waitFor(() => expect(bar).toHaveAttribute("aria-valuenow", "60"));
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

export const Horizontal: Story = {
  args: { orientation: "horizontal" },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    const { first, second } = firstTwoSlides(canvas);
    await expect(second.left).toBeCloseTo(first.right, 0);
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    const { first, second } = firstTwoSlides(canvas);
    await expect(second.top).toBeCloseTo(first.bottom, 0);
    await userEvent.click(next(canvas));
    await shows(canvas, 2);
  },
};

export const RightToLeft: Story = {
  args: { dir: "rtl", slideSize: "50%", slideGap: "md" },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    const { first, second } = firstTwoSlides(canvas);
    await expect(second.left).toBeLessThan(first.left);
  },
};

export const LargeControlsWithIcons: Story = {
  args: { controlSize: 48, controlsOffset: "xl", nextControlIcon: "→", previousControlIcon: "←" },
};

export const NamedControls: Story = {
  args: {
    withControls: true,
    previousControlProps: { "aria-label": "Earlier photo" },
    nextControlProps: { "aria-label": "Later photo" },
  },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await userEvent.click(canvas.getByRole("button", { name: "Later photo" }));
    await shows(canvas, 2);
    await userEvent.click(canvas.getByRole("button", { name: "Earlier photo" }));
    await shows(canvas, 1);
  },
};

export const NamedIndicators: Story = {
  args: { getIndicatorProps: (index) => ({ "aria-label": `Photo ${index + 1}` }) },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await userEvent.click(canvas.getByRole("button", { name: "Photo 3" }));
    await shows(canvas, 3);
  },
};

export const WithoutIndicators: Story = {
  args: { withIndicators: false },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await expect(canvas.queryByRole("group", { name: "Slides" })).toBeNull();
  },
};

export const WithoutControls: Story = {
  args: { withControls: false },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await expect(canvas.queryByRole("button", { name: "Next slide" })).toBeNull();
  },
};

export const KeysThatMoveTheSlides: Story = {
  args: { withKeyboardEvents: true },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    next(canvas).focus();
    await userEvent.keyboard("{End}");
    await shows(canvas, 6);
  },
};

export const WithoutKeyboardEvents: Story = {
  args: { withKeyboardEvents: false, onNextSlide: fn() },
  play: async ({ canvas, args }) => {
    await shows(canvas, 1);
    next(canvas).focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onNextSlide).not.toHaveBeenCalled();
  },
};

const stopControl = { name: "Stop automatic slide show" };

export const PlaysByItself: Story = {
  args: { autoplay: true },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await expect(canvas.getByRole("button", stopControl)).toBeVisible();
  },
};

export const WithoutAutoplay: Story = {
  args: { autoplay: false },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await expect(canvas.queryByRole("button", stopControl)).toBeNull();
  },
};

export const NamedPlayControl: Story = {
  args: {
    autoplay: true,
    getPlayControlProps: (isPlaying) => ({ "aria-label": isPlaying ? "Pause" : "Play" }),
  },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await userEvent.click(canvas.getByRole("button", { name: "Pause" }));
    await expect(canvas.getByRole("button", { name: "Play" })).toBeVisible();
  },
};

export const Autoplay: Story = {
  args: { autoplay: { delay: 2000 } },
  play: async ({ canvas }) => {
    await shows(canvas, 1);
    await userEvent.click(canvas.getByRole("button", stopControl));
    await expect(canvas.getByRole("button", { name: "Start automatic slide show" })).toBeVisible();
  },
};

export const AutoplayWithJump: Story = {
  args: { autoplay: { delay: 2000, jump: true } },
};
