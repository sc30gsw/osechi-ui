import { Avatar, Group, Persona, Stack } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const photo =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2240%22%20height%3D%2240%22%3E%3Crect%20width%3D%2240%22%20height%3D%2240%22%20fill%3D%22%230b7285%22%2F%3E%3C%2Fsvg%3E";

const meta = {
  component: Persona,
  argTypes: argTypesOf(Persona),
  args: { name: "Ada Lovelace", secondaryText: "Mathematician", presence: "available" },
} satisfies ComponentMeta<typeof Persona>;

export default meta;

type Story = ComponentStory<typeof meta>;

const placeOf = (element: Element) => element.getBoundingClientRect();

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("AL")).toBeVisible();
    await expect(canvas.getByText("Available")).toBeInTheDocument();
    await expect(placeOf(canvas.getByText("Ada Lovelace")).left).toBeGreaterThan(
      placeOf(canvas.getByText("AL")).right,
    );
  },
};

export const FourLines: Story = {
  args: { tertiaryText: "In a meeting", quaternaryText: "London", size: "xl" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("London")).toHaveAttribute("data-level", "4");
  },
};

export const Picture: Story = {
  args: { avatar: { src: photo, alt: "Ada at her desk" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: "Ada at her desk" })).toHaveAttribute(
      "src",
      photo,
    );
  },
};

export const OwnAvatar: Story = {
  render: () => (
    <Persona name="Support" avatar={<Avatar color="teal">24h</Avatar>} presence="available" />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("24h")).toBeVisible();
    await expect(canvas.queryByText("S")).toBeNull();
  },
};

const sizes = { xs: 24, sm: 32, md: 40, lg: 48, xl: 56 } as const;

type Size = keyof typeof sizes;

export const Sizes: Story = {
  render: () => (
    <Stack>
      {(Object.keys(sizes) as Size[]).map((size) => (
        <Persona name={size} size={size} avatar={{ children: `${size} avatar` }} />
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const [size, length] of Object.entries(sizes)) {
      await expect(canvas.getByText(`${size} avatar`).parentElement?.offsetWidth).toBe(length);
    }
  },
};

const everySize = everyValueOf(meta, "size");
export const EverySize: Story = { ...everySize, play: everySize.play };

export const TextBefore: Story = {
  args: { textPosition: "before" },
  play: async ({ canvas }) => {
    await expect(placeOf(canvas.getByText("Ada Lovelace")).right).toBeLessThan(
      placeOf(canvas.getByText("AL")).left,
    );
  },
};

export const TextBelow: Story = {
  args: { textPosition: "below", textAlignment: "center" },
  play: async ({ canvas }) => {
    const [avatar, line] = [
      placeOf(canvas.getByText("AL")),
      placeOf(canvas.getByText("Ada Lovelace")),
    ];
    await expect(line.top).toBeGreaterThan(avatar.bottom);
    await expect(
      Math.abs((line.left + line.right) / 2 - (avatar.left + avatar.right) / 2),
    ).toBeLessThan(2);
  },
};

const everyTextPosition = everyValueOf(meta, "textPosition");
export const EveryTextPosition: Story = { ...everyTextPosition, play: everyTextPosition.play };

const everyTextAlignment = everyValueOf(meta, "textAlignment");
export const EveryTextAlignment: Story = { ...everyTextAlignment, play: everyTextAlignment.play };

export const PresenceOnly: Story = {
  args: { name: "Payments", secondaryText: "Up for 30 days", presenceOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("P")).toBeNull();
    await expect(canvas.getByText("Available")).toBeInTheDocument();
  },
};

const everyPresenceOnly = everyValueOf(meta, "presenceOnly");
export const EveryPresenceOnly: Story = { ...everyPresenceOnly, play: everyPresenceOnly.play };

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

export const OutOfOffice: Story = {
  args: {
    presence: { status: "available", outOfOffice: true, processing: true },
    labels: { available: "Free", outOfOffice: "travelling" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Free, travelling")).toBeInTheDocument();
  },
};

export const Radius: Story = {
  args: { radius: "md" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("AL")).borderTopLeftRadius).toBe("6px");
  },
};

export const AsALink: Story = {
  render: () => (
    <Persona
      component="a"
      href="#ada"
      name="Ada Lovelace"
      secondaryText="Mathematician"
      presence="busy"
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link")).toHaveAccessibleName("Ada Lovelace Mathematician Busy");
  },
};

export const RenderedAsAButton: Story = {
  args: { renderRoot: (root) => <button type="button" {...root} /> },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Ada Lovelace Mathematician Available" });
    await expect(getComputedStyle(button).borderTopWidth).toBe("0px");
  },
};

export const NoBadge: Story = {
  args: { presence: "none" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Ada Lovelace")).toBeVisible();
    await expect(canvas.queryByText("Available")).toBeNull();
  },
};

export const FromItsParts: Story = {
  render: () => (
    <Persona name="Grace Hopper" size="lg">
      <Persona.Avatar />
      <Persona.Presence presence="away" />
      <Persona.Text>Grace Hopper</Persona.Text>
      <Persona.Text level={2}>Rear admiral</Persona.Text>
    </Persona>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("GH").offsetWidth).toBe(48);
    await expect(canvas.getByText("Away")).toBeInTheDocument();
  },
};

const everyUnstyled = everyValueOf(meta, "unstyled");
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };
