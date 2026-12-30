import { Breadcrumbs, type BreadcrumbsEllipsisProps, Link, Text } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Breadcrumbs.Ellipsis,
  argTypes: argTypesOf(Breadcrumbs.Ellipsis),
  args: {},
  render: (args: BreadcrumbsEllipsisProps) => (
    <Breadcrumbs>
      <Link href="#home">Home</Link>
      <Breadcrumbs.Ellipsis {...args} data-testid="target" />
      <Link href="#data">Data</Link>
      <Text span inherit aria-current="page">
        2026
      </Text>
    </Breadcrumbs>
  ),
} satisfies ComponentMeta<typeof Breadcrumbs.Ellipsis>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const target = canvas.getByTestId("target");
    await expect(target).toHaveAttribute("aria-hidden", "true");
    await expect(target.querySelector("svg")).toBeVisible();
    await expect(canvas.getAllByRole("link")).toHaveLength(2);
  },
};

export const OwnMark: Story = {
  args: { children: "[more]" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("target")).toHaveTextContent("[more]");
  },
};
