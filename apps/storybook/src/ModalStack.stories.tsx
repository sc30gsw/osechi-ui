import { Button, createModalsStack, Modal, type ModalProps, ModalStack } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { entered, onPage } from "#/modal-plays.ts";

type Given = Pick<ModalProps, "centered" | "fullScreen">;

function Stacked(props: { readonly first?: Given; readonly second?: Given }) {
  const stack = createModalsStack(["first", "second", "third"]);
  return (
    <>
      <Button onClick={() => stack.open("first")}>Open first</Button>
      <Modal {...stack.register("first")} label="First" {...props.first}>
        <Button onClick={() => stack.open("second")}>Open second</Button>
      </Modal>
      <Modal {...stack.register("second")} label="Second" {...props.second}>
        <Button onClick={() => stack.open("third")}>Open third</Button>
      </Modal>
      <Modal {...stack.register("third")} label="Third">
        Third body
      </Modal>
    </>
  );
}

const meta = {
  component: ModalStack,
  argTypes: argTypesOf(ModalStack),
  args: { children: null },
  render: (args) => (
    <ModalStack {...args}>
      <Stacked />
    </ModalStack>
  ),
} satisfies ComponentMeta<typeof ModalStack>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const backdropOf = (dialog: HTMLElement) => {
  const backdrop = dialog.parentElement?.querySelector<HTMLElement>("[data-slot=dialog-backdrop]");
  if (backdrop === null || backdrop === undefined) throw new Error("the Modal has no backdrop");
  return backdrop;
};

const drawn = (dialog: HTMLElement) =>
  backdropOf(dialog).checkVisibility({ visibilityProperty: true });

async function bothOpened(canvas: ReturnType<typeof within>) {
  await userEvent.click(canvas.getByRole("button", { name: "Open first" }));
  const first = await onPage().findByRole("dialog", { name: "First" });
  await userEvent.click(within(first).getByRole("button", { name: "Open second" }));
  const second = await onPage().findByRole("dialog", { name: "Second" });
  return { first, second };
}

async function allOpened(canvas: ReturnType<typeof within>) {
  const { first, second } = await bothOpened(canvas);
  await userEvent.click(within(second).getByRole("button", { name: "Open third" }));
  const third = await onPage().findByRole("dialog", { name: "Third" });
  return { first, second, third };
}

const inSight = (dialog: HTMLElement) => dialog.checkVisibility({ opacityProperty: true });

const strip = (under: HTMLElement, over: HTMLElement) =>
  Math.round(over.getBoundingClientRect().top - under.getBoundingClientRect().top);

export const DrawsTheBackdropOfTheLowestModalOnly: Story = {
  play: async ({ canvas }) => {
    const { first, second } = await bothOpened(canvas);
    await waitFor(() => expect(drawn(second)).toBe(false));
    await expect(drawn(first)).toBe(true);
  },
};

export const ShowsTheCoveredModalsAsCards: Story = {
  play: async ({ canvas }) => {
    const { first, second, third } = await allOpened(canvas);
    await waitFor(() => expect([strip(second, third), strip(first, third)]).toEqual([9, 18]));
    await expect([first.inert, second.inert, third.inert]).toEqual([true, true, false]);
  },
};

export const HidesTheModalsDeeperThanMaxDepth: Story = {
  args: { maxDepth: 1 },
  play: async ({ canvas }) => {
    const { first, second, third } = await allOpened(canvas);
    await waitFor(() => expect([first, second, third].map(inSight)).toEqual([false, true, true]));
  },
};

export const ShowsOnlyTheTopModalWithoutStackTransform: Story = {
  args: { withStackTransform: false },
  play: async ({ canvas }) => {
    const { first, second, third } = await allOpened(canvas);
    await waitFor(() => expect([first, second, third].map(inSight)).toEqual([false, false, true]));
  },
};

export const ShowsCenteredModalsAsCards: Story = {
  render: (args) => (
    <ModalStack {...args}>
      <Stacked first={{ centered: true }} second={{ centered: true }} />
    </ModalStack>
  ),
  play: async ({ canvas }) => {
    const { first, second } = await bothOpened(canvas);
    await waitFor(() => expect(strip(first, second)).toBe(9));
  },
};

export const LeavesAFullScreenModalInItsPlace: Story = {
  render: (args) => (
    <ModalStack {...args}>
      <Stacked first={{ fullScreen: true }} />
    </ModalStack>
  ),
  play: async ({ canvas }) => {
    const { first } = await bothOpened(canvas);
    await waitFor(() => expect(first.inert).toBe(true));
    await entered(first);
    const { top, width, height } = first.getBoundingClientRect();
    await expect([top, width, height]).toEqual([0, innerWidth, innerHeight]);
  },
};

export const ClosesTheTopModalOnEscape: Story = {
  play: async ({ canvas }) => {
    const { first, second } = await bothOpened(canvas);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(second).not.toBeVisible());
    await entered(first);
    await expect(first).toBeVisible();
    await waitFor(() => expect(drawn(first)).toBe(true));
  },
};
