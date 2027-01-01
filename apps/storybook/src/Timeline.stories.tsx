import { Button, Stack, Timeline, type TimelineProps } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { expect, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Timeline,
  argTypes: argTypesOf(Timeline),
  args: { active: 1 },
  render: (args: TimelineProps) => (
    <Timeline {...args}>
      <Timeline.Item title="Ordered">At nine</Timeline.Item>
      <Timeline.Item title="Packed" lineVariant="dashed">
        At noon
      </Timeline.Item>
      <Timeline.Item title="Delivered">Tomorrow</Timeline.Item>
    </Timeline>
  ),
} satisfies ComponentMeta<typeof Timeline>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = ReturnType<typeof within>;

const reachedIn = (canvas: Canvas) =>
  canvas.getAllByRole("listitem").map((item: HTMLElement) => item.hasAttribute("data-active"));

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { reverseActive: false },
  play: async ({ canvas }) => {
    await expect(reachedIn(canvas)).toEqual([true, true, false]);
    await expect(canvas.getByText("Packed").closest("[role=listitem]")).toHaveAttribute(
      "aria-current",
      "step",
    );
  },
};

export const NextStep: Story = {
  render: (args) => {
    const [active, setActive] = createSignal(-1);
    return (
      <Stack>
        <Timeline {...args} active={active()}>
          <Timeline.Item title="Ordered">At nine</Timeline.Item>
          <Timeline.Item title="Packed">At noon</Timeline.Item>
        </Timeline>
        <Button onClick={() => setActive((now) => now + 1)}>Next step</Button>
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    await expect(reachedIn(canvas)).toEqual([false, false]);
    await userEvent.click(canvas.getByRole("button", { name: "Next step" }));
    await expect(reachedIn(canvas)).toEqual([true, false]);
  },
};

function Extra(props: { readonly shown: boolean }) {
  const item: JSX.Element = <Timeline.Item title="Rated">Five stars</Timeline.Item>;
  return <Show when={props.shown}>{item}</Show>;
}

export const ChangingItems: Story = {
  args: { active: 0, reverseActive: true },
  render: (args) => {
    const [steps, setSteps] = createSignal<readonly string[]>(["Ordered", "Packed", "Delivered"]);
    const [isRated, setRated] = createSignal(false);
    return (
      <Stack>
        <Timeline {...args}>
          <For each={steps()}>{(step) => <Timeline.Item title={step} />}</For>
          <Extra shown={isRated()} />
        </Timeline>
        <Button onClick={() => setSteps((now) => now.toReversed())}>Turn round</Button>
        <Button onClick={() => setSteps((now) => now.slice(0, -1))}>Drop the last</Button>
        <Button onClick={() => setRated((now) => !now)}>Rate</Button>
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    const press = (name: string) => userEvent.click(canvas.getByRole("button", { name }));
    const current = () =>
      canvas
        .getAllByRole("listitem")
        .filter((item) => item.getAttribute("aria-current") === "step")
        .map((item) => item.textContent);
    await expect(current()).toEqual(["Delivered"]);
    await press("Turn round");
    await waitFor(() => expect(current()).toEqual(["Ordered"]));
    await press("Drop the last");
    await waitFor(() => expect(current()).toEqual(["Packed"]));
    await press("Rate");
    await waitFor(() => expect(current()).toEqual(["RatedFive stars"]));
    await press("Rate");
    await waitFor(() => expect(current()).toEqual(["Packed"]));
  },
};

export const FromTheEnd: Story = {
  args: { active: 0, reverseActive: true },
  play: async ({ canvas }) => {
    await expect(reachedIn(canvas)).toEqual([false, false, true]);
  },
};

const withBullets = (args: TimelineProps) => (
  <Timeline {...args}>
    <Timeline.Item bullet="1" title="Ordered">
      At nine
    </Timeline.Item>
    <Timeline.Item bullet="2" title="Packed">
      At noon
    </Timeline.Item>
    <Timeline.Item bullet="3" title="Delivered">
      Tomorrow
    </Timeline.Item>
  </Timeline>
);

export const Bullets: Story = {
  args: { bulletSize: 32, lineWidth: 2, radius: "md", color: "green" },
  render: withBullets,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1").getBoundingClientRect().width).toBe(32);
  },
};

export const BothSides: Story = {
  render: (args) => (
    <Timeline {...args}>
      <Timeline.Item title="Ordered" opposite="9:00">
        On the phone
      </Timeline.Item>
      <Timeline.Item title="Packed" opposite="12:00" alternate>
        By the shop
      </Timeline.Item>
      <Timeline.Item title="Delivered" opposite="17:30">
        To the door
      </Timeline.Item>
    </Timeline>
  ),
  play: async ({ canvas }) => {
    const leftOf = (text: string) => canvas.getByText(text).getBoundingClientRect().left;
    await expect(leftOf("9:00")).toBeLessThan(leftOf("Ordered"));
    await expect(leftOf("12:00")).toBeGreaterThan(leftOf("Packed"));
  },
};

const everyAutoContrast = everyValueOf({ ...meta, render: withBullets }, "autoContrast", {
  args: { bulletSize: 32, color: "yellow" },
  observe: {
    name: "the colour of the text in a reached bullet",
    of: (container) => {
      const bullet = container.querySelector("[data-with-child][data-active]");
      return [[bullet === null ? "none" : getComputedStyle(bullet).color]];
    },
  },
});

export const EveryAutoContrast: Story = {
  ...everyAutoContrast,
  play: everyAutoContrast.play,
};

const everyAlign = everyValueOf(meta, "align", {
  observe: {
    name: "the side the texts are turned to",
    of: (container) => {
      const title = container.querySelector("[role=listitem] > :last-child");
      return [[title === null ? "none" : getComputedStyle(title).textAlign]];
    },
  },
});

export const EveryAlign: Story = { ...everyAlign, play: everyAlign.play };
