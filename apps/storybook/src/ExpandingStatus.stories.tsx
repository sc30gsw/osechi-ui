import { ExpandingStatus } from "@osechi/animated";
import { Button, Group, Loader, Progress, Stack, Text, Timer } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import type { within } from "storybook/test";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const stage = { "min-height": "14rem", "padding-block": "1rem", "text-align": "center" } as const;

function CallCard() {
  return (
    <Stack gap="sm">
      <Text fw={600}>Front desk</Text>
      <Text size="sm">A question about the delivery of Monday</Text>
      <Group gap="xs" grow>
        <Button variant="default">Mute</Button>
        <Button color="red">Hang up</Button>
      </Group>
    </Stack>
  );
}

const meta = {
  component: ExpandingStatus,
  argTypes: argTypesOf(ExpandingStatus),
  args: { onOpenedChange: fn() },
  render: (args) => (
    <div style={stage}>
      <ExpandingStatus {...args}>
        <ExpandingStatus.Target>
          <span aria-hidden="true">●</span> Call 2:14
        </ExpandingStatus.Target>
        <ExpandingStatus.Details>
          <CallCard />
        </ExpandingStatus.Details>
      </ExpandingStatus>
      <p>The page below stays where it is.</p>
    </div>
  ),
} satisfies ComponentMeta<typeof ExpandingStatus>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

type Canvas = ReturnType<typeof within>;

const target = (canvas: Canvas) => canvas.getByRole("button", { name: /Call 2:14/ });
const card = (canvas: Canvas) => canvas.findByRole("region", { name: /Call 2:14/ });

const closed = (canvas: Canvas) =>
  waitFor(() => expect(target(canvas)).toHaveAttribute("aria-expanded", "false"));

export const Default: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(target(canvas));
    await expect(await card(canvas)).toBeVisible();
    await expect(args.onOpenedChange).toHaveBeenLastCalledWith(true);
  },
};

export const Opened: Story = {
  args: { defaultOpened: true },
  play: async ({ canvas }) => {
    await expect(await card(canvas)).toBeVisible();
  },
};

export const ClosedByEscape: Story = {
  args: { defaultOpened: true },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Mute" }));
    await userEvent.keyboard("{Escape}");
    await closed(canvas);
    await expect(target(canvas)).toHaveFocus();
  },
};

export const ClosedByAPressOfTheCard: Story = {
  args: { defaultOpened: true },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByText("Front desk"));
    await closed(canvas);
  },
};

export const KeptOpenByAPressOutside: Story = {
  args: { closeOnClickOutside: false, defaultOpened: true },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText(/The page below/));
    await expect(target(canvas)).toHaveAttribute("aria-expanded", "true");
  },
};

export const KeptOpenByEscape: Story = {
  args: { closeOnEscape: false, defaultOpened: true },
  play: async ({ canvas }) => {
    target(canvas).focus();
    await userEvent.keyboard("{Escape}");
    await expect(target(canvas)).toHaveAttribute("aria-expanded", "true");
  },
};

export const AtTheTopOfTheScreen: Story = {
  args: { position: "top", defaultOpened: true },
};

export const AtTheBottomOfTheScreen: Story = {
  args: { position: "bottom", defaultOpened: true },
};

export const ExtraSmall: Story = { args: { size: "xs" } };

export const ExtraLarge: Story = { args: { size: "xl" } };

export const SquareCorners: Story = { args: { radius: "sm", defaultOpened: true } };

export const Coloured: Story = { args: { color: "green" } };

export const ColouredWithWhiteText: Story = { args: { color: "#4527a0", autoContrast: false } };

export const SlowMovement: Story = { args: { transitionDuration: 1200 } };

export const ATimer: Story = {
  render: (args) => (
    <div style={stage}>
      <ExpandingStatus {...args}>
        <ExpandingStatus.Target aria-label="Bread in the oven">
          Bread <Timer countdown startMs={1_500_000} />
        </ExpandingStatus.Target>
        <ExpandingStatus.Details>
          <Stack gap="sm">
            <Text fw={600}>Bread in the oven</Text>
            <Text size="sm">Take it out when the timer ends.</Text>
            <Button variant="default">Add five minutes</Button>
          </Stack>
        </ExpandingStatus.Details>
      </ExpandingStatus>
    </div>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Bread in the oven" }));
    await expect(await canvas.findByText(/Take it out/)).toBeVisible();
  },
};

export const AnUpload: Story = {
  args: { position: "bottom" },
  render: (args) => {
    const [opened, setOpened] = createSignal(false);
    return (
      <div style={stage}>
        <ExpandingStatus {...args} opened={opened()} onOpenedChange={(next) => setOpened(next)}>
          <ExpandingStatus.Target>
            <Loader size="xs" aria-hidden="true" /> 3 of 8 photos
          </ExpandingStatus.Target>
          <ExpandingStatus.Details>
            <Stack gap="sm" w={260}>
              <Text fw={600}>Uploading to the garden album</Text>
              <Progress value={38} aria-label="Uploaded" />
              <Button variant="default" onClick={() => setOpened(false)}>
                Done reading
              </Button>
            </Stack>
          </ExpandingStatus.Details>
        </ExpandingStatus>
      </div>
    );
  },
  play: async ({ canvas }) => {
    const status = canvas.getByRole("button", { name: /3 of 8 photos/ });
    await userEvent.click(status);
    await userEvent.click(await canvas.findByRole("button", { name: "Done reading" }));
    await waitFor(() => expect(status).toHaveAttribute("aria-expanded", "false"));
    await expect(status).toHaveFocus();
  },
};
