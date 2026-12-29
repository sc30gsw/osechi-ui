import { createSignal } from "solid-js";
import { Button, Group, Persona, type PersonaPresenceProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Persona.Presence,
  argTypes: argTypesOf(Persona.Presence),
  args: { presence: "available" },
  render: (args: PersonaPresenceProps) => (
    <Persona name="Ada Lovelace">
      <Persona.Avatar />
      <Persona.Presence {...args} />
      <Persona.Text>Ada Lovelace</Persona.Text>
    </Persona>
  ),
} satisfies ComponentMeta<typeof Persona.Presence>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Available").previousElementSibling).toHaveAttribute(
      "data-status",
      "available",
    );
  },
};

const statuses = {
  available: "Available",
  away: "Away",
  busy: "Busy",
  "do-not-disturb": "Do not disturb",
  offline: "Offline",
  "out-of-office": "Out of office",
  blocked: "Blocked",
  unknown: "Unknown",
} as const;

type Status = keyof typeof statuses;

export const Statuses: Story = {
  render: () => (
    <Group>
      {(Object.keys(statuses) as Status[]).map((status) => (
        <Persona name={statuses[status]} presence={status} />
      ))}
    </Group>
  ),
  play: async ({ canvas }) => {
    for (const label of Object.values(statuses)) {
      await expect(canvas.getAllByText(label)).toHaveLength(2);
    }
  },
};

export const OwnLabels: Story = {
  args: { presence: { status: "away", outOfOffice: true }, labels: { away: "Back soon" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Back soon, out of office")).toBeInTheDocument();
  },
};

export const ComesAndGoes: Story = {
  render: () => {
    const [isIn, setIsIn] = createSignal(false);
    return (
      <Group>
        <Persona name="Ada Lovelace">
          <Persona.Avatar />
          <Persona.Presence presence={isIn() ? "available" : "none"} />
          <Persona.Text>Ada Lovelace</Persona.Text>
        </Persona>
        <Button onClick={() => setIsIn((was) => !was)}>Come or go</Button>
      </Group>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByText("Available")).toBeNull();
    await userEvent.click(canvas.getByRole("button"));
    await expect(canvas.getByText("Available")).toBeInTheDocument();
  },
};

const everyPresence = everyValueOf(meta, "presence", {
  alike: [
    {
      values: ["offline", "unknown"],
      because: { kind: "design", reason: "offline differs from unknown only in the words it says" },
    },
  ],
});
export const EveryPresence: Story = { ...everyPresence, play: everyPresence.play };

const everyUnstyled = everyValueOf(meta, "unstyled");
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };
