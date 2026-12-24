import { Badge, Box, Card, type CardSectionProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: Card.Section,
  argTypes: argTypesOf(Card.Section),
  args: { withBorder: true, children: "3,000 yen" },
  render: (args: CardSectionProps) => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Card data-testid="card">
        <Box pb="md">A half-day walk through the fields</Box>
        <Card.Section {...args} data-testid="section" />
        <Box pt="md">Tea at the end</Box>
      </Card>
    </Box>
  ),
} satisfies ComponentMeta<typeof Card.Section>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const { borderTopWidth, borderBottomWidth, paddingLeft } = getComputedStyle(
      canvas.getByTestId("section"),
    );
    await expect([borderTopWidth, borderBottomWidth, paddingLeft]).toEqual(["1px", "1px", "0px"]);
    await expect(canvas.getByTestId("section").getBoundingClientRect().left).toBe(
      canvas.getByTestId("card").getBoundingClientRect().left,
    );
  },
};

export const WithoutBorder: Story = {
  args: { withBorder: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("section")).borderTopWidth).toBe("0px");
  },
};

export const InheritPadding: Story = {
  args: { inheritPadding: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("section")).paddingLeft).toBe("16px");
  },
};

export const SideBySide: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Card>
        <Card.Section withBorder inheritPadding>
          Morning walk
        </Card.Section>
        <Card.Section data-testid="second" withBorder inheritPadding>
          Evening walk
        </Card.Section>
        <Box pt="md">Tea at the end of both</Box>
      </Card>
    </Box>
  ),
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("second")).borderTopWidth).toBe("0px");
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Card>
        <Box pb="md">A half-day walk through the fields</Box>
        <Card.Section component="a" href="#tour" withBorder inheritPadding>
          See the tour
        </Card.Section>
      </Card>
    </Box>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "See the tour" })).toHaveAttribute(
      "href",
      "#tour",
    );
  },
};

export const FocusRingOverPositionedContent: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Card>
        <Card.Section component="a" href="#tour">
          <Box pos="relative" bg="#115e59" c="white" h={120} p="md">
            Uji tea fields
            <Badge pos="absolute" top="1rem" right="1rem">
              New
            </Badge>
          </Box>
        </Card.Section>
        <Box pt="md">A half-day walk through the fields</Box>
      </Card>
    </Box>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const link = canvas.getByRole("link", { name: /Uji tea fields/ });
    await expect(link).toHaveFocus();
    await expect(getComputedStyle(link, "::after").outlineStyle).toBe("solid");
  },
};

export const RenderRoot: Story = {
  render: () => (
    <Box bg="var(--osechi-color-body)" p="xl">
      <Card>
        <Card.Section
          inheritPadding
          renderRoot={(root) => <footer aria-label="Price" data-testid="price" {...root} />}
        >
          3,000 yen
        </Card.Section>
      </Card>
    </Box>
  ),
  play: async ({ canvas }) => {
    const price = canvas.getByTestId("price");
    await expect(price.localName).toBe("footer");
    await expect(getComputedStyle(price).paddingLeft).toBe("16px");
  },
};

export const EveryWithBorder: Story = {
  ...everyValueOf(meta, "withBorder"),
  play: everyValueOf(meta, "withBorder").play,
};

export const EveryInheritPadding: Story = {
  ...everyValueOf(meta, "inheritPadding"),
  play: everyValueOf(meta, "inheritPadding").play,
};
