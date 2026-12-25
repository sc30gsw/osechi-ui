import { Carousel } from "@osechi/carousel";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Carousel.Slide,
  argTypes: argTypesOf(Carousel.Slide),
  args: { children: "The garden" },
  render: (args) => (
    <Carousel aria-label="Photos" slideSize="50%" slideGap="md">
      <Carousel.Slide {...args} />
      <Carousel.Slide>The kitchen</Carousel.Slide>
      <Carousel.Slide>The hall</Carousel.Slide>
    </Carousel>
  ),
} satisfies ComponentMeta<typeof Carousel.Slide>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("The garden")).toHaveAttribute("aria-roledescription", "slide");
  },
};

export const Named: Story = {
  args: { "aria-label": "The garden in spring" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "The garden in spring" })).toBeVisible();
  },
};

export const OfItsOwnWidth: Story = {
  args: { w: 120 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("The garden").getBoundingClientRect().width).toBe(120);
  },
};
