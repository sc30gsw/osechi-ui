import { Button } from "@osechi/core";
import { HiddenDatesInput } from "@osechi/dates";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: HiddenDatesInput,
  argTypes: argTypesOf(HiddenDatesInput),
  args: { type: "default", value: "2026-03-14", name: "visit" },
  render: (args) => {
    const [sent, setSent] = createSignal("nothing yet");
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const text = new FormData(event.currentTarget).get(args.name ?? "");
          setSent(typeof text === "string" ? text : "nothing");
        }}
      >
        <HiddenDatesInput {...args} />
        <Button type="submit">Send the form</Button>
        <p>
          Sent: <output>{sent()}</output>
        </p>
      </form>
    );
  },
} satisfies ComponentMeta<typeof HiddenDatesInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

const sends =
  (text: string): Story["play"] =>
  async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Send the form" }));
    await expect(canvas.getByRole("status").textContent).toBe(text);
  };

export const Configurator: Story = configuratorOf(meta);

export const OneDate: Story = { play: sends("2026-03-14") };

export const SeveralDates: Story = {
  args: { type: "multiple", value: ["2026-03-14", "2026-03-20"] },
  play: sends("2026-03-14, 2026-03-20"),
};

export const ARange: Story = {
  args: { type: "range", value: ["2026-03-14", "2026-03-20"] },
  play: sends("2026-03-14 – 2026-03-20"),
};

export const WithTime: Story = {
  args: { value: "2026-03-14 09:30:00", withTime: true },
  play: sends("2026-03-14 09:30:00"),
};
