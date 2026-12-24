import { OsechiProvider, Title } from "@osechi/core";
import { For } from "solid-js";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { textWrapsAlike } from "#/text-wrap-values.ts";

const heading = "Dishes for the New Year, each a wish for the year to come";

const meta = {
  component: Title,
  argTypes: argTypesOf(Title),
  args: { children: heading, maw: 320 },
} satisfies ComponentMeta<typeof Title>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const title = canvas.getByRole("heading", { level: 1, name: heading });
    await expect(getComputedStyle(title).fontSize).toBe("36px");
  },
};

const orders = [1, 2, 3, 4, 5, 6] as const;

export const Orders: Story = {
  render: () => <For each={orders}>{(order) => <Title order={order}>Order {order}</Title>}</For>,
  play: async ({ canvas }) => {
    const sizes = orders.map(
      (level) => getComputedStyle(canvas.getByRole("heading", { level })).fontSize,
    );
    await expect(sizes).toEqual(["36px", "30px", "24px", "20px", "18px", "16px"]);
  },
};

export const SizeOfAnotherHeading: Story = {
  args: { size: "h4" },
  play: async ({ canvas }) => {
    const title = canvas.getByRole("heading", { level: 1 });
    await expect(getComputedStyle(title).fontSize).toBe("20px");
  },
};

export const SizeInPixels: Story = {
  args: { size: 48 },
  play: async ({ canvas }) => {
    const { fontSize, lineHeight } = getComputedStyle(canvas.getByRole("heading"));
    await expect(fontSize).toBe("48px");
    await expect(Number.parseFloat(lineHeight)).toBeCloseTo(53.33, 1);
  },
};

export const LineClamp: Story = {
  args: { lineClamp: 2 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading").getBoundingClientRect().height).toBeCloseTo(80, 0);
  },
};

export const ThemedHeadings: Story = {
  render: (args) => (
    <OsechiProvider
      cssVariablesSelector="#themed-headings"
      getRootElement={() => document.getElementById("themed-headings") ?? undefined}
      theme={{
        headings: {
          fontFamily: "Georgia, serif",
          fontWeight: "400",
          sizes: { h2: { fontSize: "2.5rem", lineHeight: "1.4", fontWeight: "700" } },
        },
      }}
    >
      <div id="themed-headings">
        <Title {...args} />
        <Title {...args} order={2} />
      </div>
    </OsechiProvider>
  ),
  play: async ({ canvas }) => {
    const first = getComputedStyle(canvas.getByRole("heading", { level: 1 }));
    const second = getComputedStyle(canvas.getByRole("heading", { level: 2 }));
    await expect([first.fontSize, first.fontWeight]).toEqual(["36px", "400"]);
    await expect([second.fontSize, second.fontWeight]).toEqual(["40px", "700"]);
  },
};

export const EveryOrder: Story = {
  ...everyValueOf(meta, "order"),
  play: everyValueOf(meta, "order").play,
};

const everyTextWrap = everyValueOf(meta, "textWrap", { alike: textWrapsAlike });

export const EveryTextWrap: Story = { ...everyTextWrap, play: everyTextWrap.play };
