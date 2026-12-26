import { Pill } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const reachable = {
  "aria-hidden": "false",
  "aria-label": "Remove Green tea",
  tabindex: 0,
} as const;

/** The remove button is out of the tab order and hidden from assistive technology. Where nothing else on the page removes the pill, give it a name and a tab stop in `removeButtonProps`, as the stories do. */
const meta = {
  component: Pill,
  argTypes: argTypesOf(Pill),
  args: { children: "Green tea" },
} satisfies ComponentMeta<typeof Pill>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { variant: "default", disabled: false, withRemoveButton: false },
  play: async ({ canvas }) => {
    const pill = canvas.getByText("Green tea").parentElement;
    await expect(pill).toHaveAttribute("data-variant", "default");
    await expect(pill).not.toHaveAttribute("data-disabled");
    await expect(canvas.queryByRole("button", { hidden: true })).toBeNull();
  },
};

export const Contrast: Story = {
  args: { variant: "contrast" },
  play: async ({ canvas }) => {
    const pill = canvas.getByText("Green tea").parentElement;
    await expect(pill).toHaveAttribute("data-variant", "contrast");
  },
};

export const WithRemoveButton: Story = {
  args: { withRemoveButton: true, onRemove: fn(), removeButtonProps: reachable },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove Green tea" }));
    await expect(args.onRemove).toHaveBeenCalledTimes(1);
  },
};

export const Disabled: Story = {
  args: { withRemoveButton: true, disabled: true, removeButtonProps: reachable },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

const everyVariant = everyValueOf(meta, "variant");
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyRemoveButton = everyValueOf(meta, "withRemoveButton");
export const EveryRemoveButton: Story = { ...everyRemoveButton, play: everyRemoveButton.play };

export const SizeAndRadius: Story = {
  args: { size: "xl", radius: "md" },
  play: async ({ canvas }) => {
    const pill = canvas.getByText("Green tea").parentElement;
    if (pill === null) throw new Error("The label is in no pill.");
    await expect(pill.getBoundingClientRect().height).toBe(32);
    await expect(getComputedStyle(pill).borderTopLeftRadius).toBe("6px");
  },
};

export const RemovableList: Story = {
  render: () => {
    const [items, setItems] = createSignal<readonly string[]>(["Green tea", "Rice cakes"]);
    return (
      <Pill.Group>
        <For each={items()}>
          {(item) => (
            <Pill
              withRemoveButton
              onRemove={() => setItems((held) => held.filter((each) => each !== item))}
              removeButtonProps={{ ...reachable, "aria-label": `Remove ${item}` }}
            >
              {item}
            </Pill>
          )}
        </For>
      </Pill.Group>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove Green tea" }));
    await expect(canvas.queryByText("Green tea")).toBeNull();
    await expect(canvas.getByText("Rice cakes")).toBeVisible();
  },
};
