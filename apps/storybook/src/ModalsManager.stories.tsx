import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, waitFor, within } from "storybook/test";
import { watchOpening } from "../../../packages/modals/tests/watch-opening.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import {
  answers,
  headings,
  inside,
  nothingYet,
  openers,
} from "../../playground/src/sections/modals-manager-setups.ts";
import { ModalsManagerSection } from "../../playground/src/sections/ModalsManagerSection.tsx";

const meta = {
  title: "Modals manager",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
  render: (args) => (
    <Box {...args}>
      <ModalsManagerSection />
    </Box>
  ),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;
type PlayContext = Parameters<NonNullable<Story["play"]>>[0];

function manager({ canvas, canvasElement, userEvent }: PlayContext) {
  const page = within(canvasElement.ownerDocument.body);
  const named = (name: string) => page.findByRole("dialog", { name });
  return {
    open: (name: string) => userEvent.click(canvas.getByRole("button", { name })),
    press: async (heading: string, name: string) =>
      userEvent.click(within(await named(heading)).getByRole("button", { name })),
    shows: async (heading: string, text = heading) => {
      const dialog = await named(heading);
      const opening = watchOpening(() => dialog);
      try {
        await waitFor(() => expect(dialog).toBeVisible());
      } catch {
        throw new Error(`DIAGNOSTIC ${heading}: ${await opening}`);
      }
      await waitFor(() => expect(dialog).toHaveTextContent(text));
    },
    closed: () => waitFor(() => expect(page.queryByRole("dialog")).toBeNull()),
    told: (text: string) => expect(canvas.getByRole("status")).toHaveTextContent(text),
  };
}

export const Closed: Story = {
  play: async (context) => {
    const { closed, told } = manager(context);
    await closed();
    await told(nothingYet);
  },
};

export const Confirm: Story = {
  play: async (context) => {
    const { open, press, shows, closed, told } = manager(context);
    await open(openers.confirm);
    await press(headings.confirm, answers.confirm);
    await closed();
    await told("confirmed, closed");
    await open(openers.confirm);
    await shows(headings.confirm);
  },
};

export const OneOverAnother: Story = {
  play: async (context) => {
    const { open, press, shows, told } = manager(context);
    await open(openers.content);
    await press(headings.content, inside.another);
    await press(headings.confirm, answers.cancel);
    await told("canceled, closed");
    await shows(headings.content);
  },
};

export const Registered: Story = {
  play: async (context) => {
    const { open, press, shows } = manager(context);
    await open(openers.registered);
    await press(headings.registered, inside.greet);
    await shows(headings.registered, "Hello, Ren.");
  },
};

export const Updated: Story = {
  play: async (context) => {
    const { open, press, shows } = manager(context);
    await open(openers.updating);
    await press(headings.waiting, inside.finish);
    await shows(headings.done);
  },
};
