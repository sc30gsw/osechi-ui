import { Box, Button, FloatingIndicator, Group, UnstyledButton } from "@osechi/core";
import { createSignal, For, type ComponentProps } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const ranges = ["Day", "Week", "Month", "Whole year"] as const;
type Range = (typeof ranges)[number];

function Ranges(props: {
  readonly args: ComponentProps<typeof FloatingIndicator>;
  readonly labelled?: Partial<Record<Range, string>>;
  readonly dir?: "rtl";
  readonly width?: string;
}) {
  const [parent, setParent] = createSignal<HTMLElement>();
  const [controls, setControls] = createSignal<Partial<Record<Range, HTMLElement>>>({});
  const [chosen, setChosen] = createSignal<Range>("Day");
  return (
    <Group
      ref={setParent}
      role="group"
      aria-label="Range"
      dir={props.dir}
      pos="relative"
      gap={4}
      p={4}
      w={props.width ?? "fit-content"}
      bg="var(--osechi-color-fill)"
      bdrs="md"
    >
      <FloatingIndicator
        data-testid="indicator"
        {...props.args}
        target={controls()[chosen()]}
        parent={parent()}
      />
      <For each={ranges}>
        {(range) => (
          <UnstyledButton
            ref={(control: HTMLElement) => {
              setControls((known) => ({ ...known, [range]: control }));
            }}
            aria-pressed={chosen() === range ? "true" : "false"}
            onClick={() => setChosen(range)}
            px="md"
            py="xs"
            pos="relative"
            style={{ "z-index": 1 }}
          >
            {props.labelled?.[range] ?? range}
          </UnstyledButton>
        )}
      </For>
    </Group>
  );
}

const meta = {
  component: FloatingIndicator,
  argTypes: argTypesOf(FloatingIndicator),
  args: {
    target: undefined,
    parent: undefined,
    bg: "var(--osechi-color-segment)",
    bdrs: "md",
  },
  render: (args) => <Ranges args={args} />,
} satisfies ComponentMeta<typeof FloatingIndicator>;

export default meta;

type Story = ComponentStory<typeof meta>;
type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

const boxOf = (element: HTMLElement) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left, top, width, height };
};

async function liesOver(canvas: Canvas, name: string) {
  const { left, top, width, height } = boxOf(canvas.getByRole("button", { name }));
  await waitFor(() =>
    expect(boxOf(canvas.getByTestId("indicator"))).toEqual({
      left: expect.closeTo(left, 0),
      top: expect.closeTo(top, 0),
      width: expect.closeTo(width, 0),
      height: expect.closeTo(height, 0),
    }),
  );
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { displayAfterTransitionEnd: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("indicator")).toBeVisible();
    await liesOver(canvas, "Day");
    const day = canvas.getByRole("button", { name: "Day" });
    const { left, top, width, height } = boxOf(day);
    await expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(day);
  },
};

export const SlidesToTheChosenOneCallingItsHandlersOnce: Story = {
  args: { transitionDuration: 600_000, onTransitionStart: fn(), onTransitionEnd: fn() },
  play: async ({ args, canvas }) => {
    await liesOver(canvas, "Day");
    await userEvent.click(canvas.getByRole("button", { name: "Whole year" }));
    const indicator = canvas.getByTestId("indicator");
    await waitFor(() => expect(indicator.getAnimations()).not.toHaveLength(0));
    await expect(args.onTransitionStart).toHaveBeenCalledOnce();
    await expect(args.onTransitionEnd).not.toHaveBeenCalled();
    await expect(boxOf(indicator).left).toBeLessThan(
      boxOf(canvas.getByRole("button", { name: "Whole year" })).left - 10,
    );
    for (const slide of indicator.getAnimations()) slide.finish();
    await liesOver(canvas, "Whole year");
    await waitFor(() => expect(args.onTransitionEnd).toHaveBeenCalledOnce());
  },
};

export const TransitionDuration: Story = {
  args: { transitionDuration: 400 },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("indicator")).transitionDuration).toBe("0.4s");
  },
};

export const WithTextInside: Story = {
  args: { children: "•" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("indicator")).toHaveTextContent("•");
  },
};

export const FollowsALabelThatGrows: Story = {
  render: (args) => {
    const [long, setLong] = createSignal(false);
    return (
      <Group>
        <Button onClick={() => setLong((shown) => !shown)}>Name the day</Button>
        <Ranges args={args} labelled={{ Day: long() ? "Wednesday" : "Day" }} />
      </Group>
    );
  },
  play: async ({ canvas }) => {
    await liesOver(canvas, "Day");
    await userEvent.click(canvas.getByRole("button", { name: "Name the day" }));
    await liesOver(canvas, "Wednesday");
  },
};

export const OverSeveralRows: Story = {
  render: (args) => <Ranges args={args} width="11rem" />,
  play: async ({ canvas }) => {
    await liesOver(canvas, "Day");
    await userEvent.click(canvas.getByRole("button", { name: "Whole year" }));
    await liesOver(canvas, "Whole year");
    await expect(boxOf(canvas.getByTestId("indicator")).top).toBeGreaterThan(
      boxOf(canvas.getByRole("button", { name: "Day" })).top + 10,
    );
  },
};

export const RightToLeft: Story = {
  render: (args) => <Ranges args={args} dir="rtl" />,
  play: async ({ canvas }) => {
    await liesOver(canvas, "Day");
    await userEvent.click(canvas.getByRole("button", { name: "Week" }));
    await liesOver(canvas, "Week");
    await expect(boxOf(canvas.getByTestId("indicator")).left).toBeLessThan(
      boxOf(canvas.getByRole("button", { name: "Day" })).left,
    );
  },
};

export const DisplayAfterTransitionEnd: Story = {
  args: { displayAfterTransitionEnd: true },
  render: (args) => {
    const [grown, setGrown] = createSignal(false);
    return (
      <>
        <Button onClick={() => setGrown((shown) => !shown)}>Grow</Button>
        <Box
          mt="md"
          data-testid="around"
          style={{
            transform: grown() ? "none" : "scale(0.8)",
            "transform-origin": "0 0",
            transition: "transform 600s",
          }}
        >
          <Ranges args={args} />
        </Box>
      </>
    );
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("indicator")).not.toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Grow" }));
    const around = canvas.getByTestId("around");
    await waitFor(() => expect(around.getAnimations()).not.toHaveLength(0));
    await expect(canvas.getByTestId("indicator")).not.toBeVisible();
    for (const growth of around.getAnimations()) growth.finish();
    await waitFor(() => expect(canvas.getByTestId("indicator")).toBeVisible());
    await liesOver(canvas, "Day");
  },
};

export const EveryDisplayAfterTransitionEnd: Story = {
  ...everyValueOf(meta, "displayAfterTransitionEnd"),
  play: everyValueOf(meta, "displayAfterTransitionEnd").play,
};
