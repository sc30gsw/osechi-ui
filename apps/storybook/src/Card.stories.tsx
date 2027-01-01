import { Box, Button, Card, type CardProps, Stack, Text, TextInput, Title } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const photo = (name: string) => (
  <Box bg="#115e59" c="white" h="100%" p="md">
    {name}
  </Box>
);

const flushWith = (card: Element, section: Element, edge: "top" | "right" | "bottom" | "left") =>
  Math.abs(card.getBoundingClientRect()[edge] - section.getBoundingClientRect()[edge]) < 0.5;

const meta = {
  component: Card,
  argTypes: argTypesOf(Card),
  args: { padding: "md" },
  render: (args: CardProps) => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Card {...args} data-testid="card">
        <Card.Section data-testid="photo">{photo("Uji tea fields")}</Card.Section>
        <Box data-testid="text" p="md">
          A half-day walk through the fields
        </Box>
        <Card.Section data-testid="price" withBorder inheritPadding>
          3,000 yen
        </Card.Section>
      </Card>
    </Box>
  ),
} satisfies ComponentMeta<typeof Card>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const card = canvas.getByTestId("card");
    await expect(getComputedStyle(card).boxShadow).not.toBe("none");
    await expect(flushWith(card, canvas.getByTestId("photo"), "top")).toBe(true);
    await expect(flushWith(card, canvas.getByTestId("price"), "bottom")).toBe(true);
  },
};

export const Shadow: Story = {
  args: { shadow: "md" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("card")).boxShadow).not.toBe("none");
  },
};

export const Radius: Story = {
  args: { radius: "sm" },
  play: async ({ canvas }) => {
    const radius = getComputedStyle(canvas.getByTestId("card")).borderTopLeftRadius;
    await expect(Number.parseFloat(radius)).toBeLessThan(10);
  },
};

export const WithBorder: Story = {
  args: { withBorder: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("card")).borderTopWidth).toBe("1px");
  },
};

export const Padding: Story = {
  args: { padding: "xl" },
  play: async ({ canvas }) => {
    const card = canvas.getByTestId("card");
    await expect(Number.parseFloat(getComputedStyle(card).paddingLeft)).toBeGreaterThan(16);
    await expect(flushWith(card, canvas.getByTestId("photo"), "left")).toBe(true);
  },
};

export const Horizontal: Story = {
  args: { orientation: "horizontal" },
  play: async ({ canvas }) => {
    const card = canvas.getByTestId("card");
    const section = canvas.getByTestId("photo");
    await expect(getComputedStyle(card).flexDirection).toBe("row");
    await expect(flushWith(card, section, "left")).toBe(true);
    await expect(flushWith(card, section, "bottom")).toBe(true);
  },
};

export const SectionsThatComeAndGo: Story = {
  render: () => {
    const [shown, setShown] = createSignal(false);
    return (
      <Box bg="var(--osechi-color-body)" p="xl">
        <Card data-testid="card">
          <Show when={shown()}>
            <Card.Section data-testid="notice" withBorder inheritPadding>
              New this week
            </Card.Section>
          </Show>
          <Card.Section data-testid="photo">{photo("Uji tea fields")}</Card.Section>
          <Box pt="md">
            <Button onClick={() => setShown((was) => !was)}>Notice</Button>
          </Box>
        </Card>
      </Box>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const card = canvas.getByTestId("card");
    const section = canvas.getByTestId("photo");
    const notice = canvas.getByRole("button", { name: "Notice" });
    await expect(flushWith(card, section, "top")).toBe(true);
    await userEvent.click(notice);
    await expect(flushWith(card, canvas.getByTestId("notice"), "top")).toBe(true);
    await expect(flushWith(card, section, "top")).toBe(false);
    await userEvent.click(notice);
    await expect(flushWith(card, section, "top")).toBe(true);
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Card component="a" href="#tour">
        <Card.Section>{photo("Uji tea fields")}</Card.Section>
        <Box pt="md">See the tour</Box>
      </Card>
    </Box>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: /See the tour/ });
    await expect(link).toHaveAttribute("href", "#tour");
  },
};

export const FieldsInACard: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl" maw={480}>
      <Card>
        <Title order={4}>Login</Title>
        <Text c="dimmed" size="sm">
          Enter your credentials to access your account
        </Text>
        <Stack mt="md">
          <TextInput label="Email" type="email" placeholder="email@example.com" />
          <TextInput type="password" label="Password" placeholder="••••••••" />
          <Button fullWidth>Sign In</Button>
        </Stack>
      </Card>
      <TextInput mt="md" label="On the page" placeholder="Kyoto" />
    </Box>
  ),
  play: async ({ canvas }) => {
    const shade = (name: string) =>
      getComputedStyle(canvas.getByLabelText(name, { selector: "input" })).backgroundColor;
    await expect(shade("Email")).toBe(shade("Password"));
    await expect(shade("Email")).not.toBe(shade("On the page"));
  },
};

export const RenderRoot: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Card renderRoot={(root) => <article aria-label="Tour" {...root} />}>
        <Card.Section>{photo("Uji tea fields")}</Card.Section>
        <Box pt="md">A half-day walk</Box>
      </Card>
    </Box>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("article", { name: "Tour" })).toHaveTextContent("half-day");
  },
};

export const EveryWithBorder: Story = {
  ...everyValueOf(meta, "withBorder"),
  play: everyValueOf(meta, "withBorder").play,
};

export const EveryOrientation: Story = {
  ...everyValueOf(meta, "orientation"),
  play: everyValueOf(meta, "orientation").play,
};
