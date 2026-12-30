import { Button, TableOfContents, type TableOfContentsProps } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const recipe = [
  { tag: "h2", id: "sushi-rice", text: "Sushi rice" },
  { tag: "h3", id: "wash-the-rice", text: "Wash the rice" },
  { tag: "h4", id: "how-often", text: "How often" },
  { tag: "h3", id: "season-the-rice", text: "Season the rice" },
] as const;

const scrollSpyOptions = {
  selector: ".recipe :is(h2, h3, h4)",
  getDepth: (heading: HTMLElement) => Number(heading.localName.slice(1)) - 1,
};

const meta = {
  component: TableOfContents,
  argTypes: argTypesOf(TableOfContents),
  args: { role: "navigation", "aria-label": "On this page", scrollSpyOptions },
  decorators: [
    (Story) => (
      <div style={{ display: "flex", gap: "2rem" }}>
        <div style={{ width: "14rem" }}>
          <Story />
        </div>
        <div class="recipe">
          <For each={recipe}>
            {({ tag, id, text }) =>
              tag === "h2" ? (
                <h2 id={id}>{text}</h2>
              ) : tag === "h3" ? (
                <h3 id={id}>{text}</h3>
              ) : (
                <h4 id={id}>{text}</h4>
              )
            }
          </For>
        </div>
      </div>
    ),
  ],
} satisfies ComponentMeta<typeof TableOfContents>;

export default meta;

type Story = ComponentStory<typeof meta>;

const partsIn = (element: HTMLElement) => {
  const root = element.querySelector<HTMLElement>(".osechi-TableOfContents-root");
  const active = element.querySelector<HTMLElement>("[data-active]");
  if (root === null || active === null) throw new Error("no control is active");
  return { root, active, controls: [...root.children] };
};

const textsOf = (controls: readonly Element[]) => controls.map((control) => control.textContent);
const styleOf = (element: Element, pseudo?: string) => getComputedStyle(element, pseudo);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { variant: "rail", withGuideline: true },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await waitFor(() => expect(partsIn(canvasElement).controls).toHaveLength(recipe.length));
    const { root, active, controls } = partsIn(canvasElement);
    await expect(textsOf(controls)).toEqual(recipe.map(({ text }) => text));
    await expect(active).toHaveAttribute("aria-current", "location");
    await expect(styleOf(active, "::before").width).toBe("2px");
    await expect(styleOf(root).backgroundImage).toMatch(/^linear-gradient\(.+ 1px, /);
    const heading = canvas.getByRole("heading", { name: "How often" });
    const scrollIntoView = fn();
    Object.assign(heading, { scrollIntoView });
    await userEvent.click(canvas.getByRole("button", { name: "How often" }));
    await expect(scrollIntoView).toHaveBeenCalledOnce();
  },
};

const everyVariant = everyValueOf(meta, "variant", { args: {} });
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

export const Sizes: Story = {
  render: (args: TableOfContentsProps) => (
    <div>
      <For each={sizes}>
        {(size) => <TableOfContents {...args} aria-label={size} size={size} />}
      </For>
    </div>
  ),
  play: async ({ canvas }) => {
    const heights = sizes.map((name) => canvas.getByRole("navigation", { name }).offsetHeight);
    await expect(heights).toEqual([...heights].sort((one, other) => one - other));
    await expect(new Set(heights).size).toBe(sizes.length);
  },
};

export const Coloured: Story = {
  args: { variant: "filled", color: "rgb(1, 119, 60)" },
  play: async ({ canvasElement }) => {
    const { active } = partsIn(canvasElement);
    await expect(styleOf(active).backgroundColor).toBe("rgb(1, 119, 60)");
  },
};

export const ContrastingText: Story = {
  args: { variant: "filled", color: "rgb(255, 255, 0)", autoContrast: true },
  play: async ({ canvasElement }) => {
    const { active } = partsIn(canvasElement);
    await expect(styleOf(active).color).not.toBe("rgb(255, 255, 255)");
  },
};

export const WithoutAutoContrast: Story = {
  args: { variant: "filled", color: "#767676", autoContrast: false },
  play: async ({ canvasElement }) => {
    const { active } = partsIn(canvasElement);
    await expect(styleOf(active).color).toBe("rgb(255, 255, 255)");
  },
};

export const Radius: Story = {
  args: { variant: "light", radius: "xs" },
  play: async ({ canvasElement }) => {
    const { active } = partsIn(canvasElement);
    await expect(styleOf(active).borderTopLeftRadius).toBe("2px");
    await expect(active).toHaveAttribute("data-variant", "light");
  },
};

export const WithoutALook: Story = {
  args: { variant: "none" },
  play: async ({ canvasElement }) => {
    const { active } = partsIn(canvasElement);
    await expect(active).toHaveAttribute("data-variant", "none");
  },
};

export const WithoutGuideline: Story = {
  args: { withGuideline: false },
  play: async ({ canvasElement }) => {
    const { root } = partsIn(canvasElement);
    await expect(styleOf(root).backgroundImage).toBe("none");
  },
};

export const Offsets: Story = {
  args: { depthOffset: 40, minDepthToOffset: 0 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(partsIn(canvasElement).controls).toHaveLength(recipe.length));
    const { controls } = partsIn(canvasElement);
    await expect(controls.map((control) => styleOf(control).paddingInlineStart)).toEqual([
      "12px",
      "52px",
      "92px",
      "52px",
    ]);
  },
};

export const InitialData: Story = {
  args: {
    initialData: recipe.map(({ id, text, tag }) => ({
      id,
      value: text,
      depth: Number(tag[1]) - 1,
    })),
  },
  play: async ({ canvasElement }) => {
    const { controls } = partsIn(canvasElement);
    await expect(textsOf(controls)).toEqual(recipe.map(({ text }) => text));
  },
};

export const LinksWithTheirOwnText: Story = {
  args: {
    getControlProps: ({ active, data }) => ({
      component: "a",
      href: `#${data.id}`,
      children: active ? `${data.value}, now` : data.value,
    }),
  },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("link", { name: "How often" })).toHaveAttribute("href", "#how-often"),
    );
    await expect(canvas.getAllByRole("link", { name: /, now$/ })).toHaveLength(1);
  },
};

export const ReadAgain: Story = {
  render: (args: TableOfContentsProps) => {
    const [more, setMore] = createSignal(false);
    let readAgain = () => {};
    return (
      <div class="recipe">
        <TableOfContents
          {...args}
          reinitializeRef={(reinitialize) => {
            readAgain = reinitialize;
          }}
        />
        <Button onClick={() => setMore(true)}>Add a heading</Button>
        <Button onClick={() => readAgain()}>Read again</Button>
        {more() ? <h3 id="serve">Serve</h3> : undefined}
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add a heading" }));
    await expect(canvas.queryByRole("button", { name: "Serve" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Read again" }));
    await expect(await canvas.findByRole("button", { name: "Serve" })).toBeVisible();
  },
};
