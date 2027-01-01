import { StatusIcon, type WorkStatus } from "@osechi/animated";
import { Button, Group, Stack, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { expect, userEvent, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: StatusIcon,
  argTypes: argTypesOf(StatusIcon),
  args: { status: "running", label: "Upload", size: "xl" },
} satisfies ComponentMeta<typeof StatusIcon>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: "Upload" })).toBeVisible();
  },
};

export const EveryStatus: Story = {
  ...everyValueOf(meta, "status"),
  play: everyValueOf(meta, "status").play,
};

const sizes = ["xs", "sm", "md", "lg", "xl", 64] as const;

export const EverySize: Story = {
  render: (args) => (
    <Group>
      <For each={sizes}>
        {(size) => <StatusIcon {...args} status="done" label={`Size ${size}`} size={size} />}
      </For>
    </Group>
  ),
  play: async ({ canvas }) => {
    const widths = canvas
      .getAllByRole("img")
      .map((icon) => Math.round(icon.getBoundingClientRect().width));
    await expect(widths).toEqual([12, 16, 24, 32, 40, 64]);
  },
};

export const FillsToAValue: Story = {
  args: { value: 60 },
  play: async ({ canvas }) => {
    const progress = canvas.getByRole("progressbar", { name: "Upload" });
    await expect(progress).toHaveAttribute("aria-valuenow", "60");
  },
};

const colours = {
  waiting: "var(--osechi-color-muted)",
  running: "blue",
  done: "green",
  failed: "red",
  cancelled: "var(--osechi-color-muted)",
} as const satisfies Record<WorkStatus, string>;

const statuses = ["waiting", "running", "done", "failed", "cancelled"] as const;

export const AColourForEachStatus: Story = {
  render: (args) => (
    <Group>
      <For each={statuses}>
        {(status) => (
          <StatusIcon {...args} status={status} label={status} color={colours[status]} />
        )}
      </For>
    </Group>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("img")).toHaveLength(statuses.length);
  },
};

export const RunsToDone: Story = {
  render: (args) => {
    const [status, setStatus] = createSignal<WorkStatus>("waiting");
    return (
      <Stack>
        <StatusIcon {...args} status={status()} label={`Upload ${status()}`} />
        <Group>
          <For each={statuses}>
            {(each) => <Button onClick={() => setStatus(each)}>{each}</Button>}
          </For>
        </Group>
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "running" }));
    await expect(canvas.getByRole("img", { name: "Upload running" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "done" }));
    const icon = canvas.getByRole("img", { name: "Upload done" });
    await waitFor(() =>
      expect(
        icon.getAnimations({ subtree: true }).filter((each) => each instanceof CSSTransition),
      ).toEqual([]),
    );
  },
};

const tasks = [
  ["Book the train", "done"],
  ["Pack the bags", "running"],
  ["Water the plants", "waiting"],
  ["Rent a car", "cancelled"],
  ["Order the tickets", "failed"],
] as const satisfies readonly (readonly [string, WorkStatus])[];

const isOver = (status: WorkStatus) => status === "done" || status === "cancelled";

export const AListOfTasks: Story = {
  args: { label: undefined, size: "md" },
  render: (args) => (
    <Stack>
      <For each={tasks}>
        {([task, status]) => (
          <Group>
            <StatusIcon {...args} status={status} />
            <Text td={isOver(status) ? "line-through" : undefined}>{`${task}: ${status}`}</Text>
          </Group>
        )}
      </For>
    </Stack>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Pack the bags: running")).toBeVisible();
    await expect(canvas.queryByRole("img")).toBeNull();
  },
};
