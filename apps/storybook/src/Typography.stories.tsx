import { Typography, type TypographyProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Typography,
  argTypes: argTypesOf(Typography),
  render: (args: TypographyProps) => (
    <Typography {...args}>
      <h2>Brewing green tea</h2>
      <p>
        Use <a href="#water">fresh water</a>, cooled to about <strong>70 degrees</strong>. Press{" "}
        <kbd>Enter</kbd> to start the <mark>timer</mark>, or run <code>brew</code>.
      </p>
      <ul>
        <li>A small pot</li>
        <li>Two spoons of leaves</li>
      </ul>
      <blockquote>
        A cup is a pause.
        <cite>A guest</cite>
      </blockquote>
      <pre>
        <code>brew(3)</code>
      </pre>
      <table>
        <thead>
          <tr>
            <th>Tea</th>
            <th>Minutes</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Green</td>
            <td>2</td>
          </tr>
          <tr>
            <td>Black</td>
            <td>4</td>
          </tr>
        </tbody>
      </table>
      <details>
        <summary>Cleaning the pot</summary>
        <p>Rinse it with hot water only.</p>
      </details>
    </Typography>
  ),
} satisfies ComponentMeta<typeof Typography>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const heading = canvas.getByRole("heading", { name: "Brewing green tea" });
    await expect(getComputedStyle(heading).fontWeight).toBe("600");
    await expect(getComputedStyle(canvas.getByRole("table")).borderCollapse).toBe("collapse");
  },
};

export const Unstyled: Story = {
  args: { unstyled: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("table")).borderCollapse).toBe("separate");
  },
};
