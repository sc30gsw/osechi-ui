import { Button, Group, type ModalCloseGuard, TextInput } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { afterOpening } from "#/modal-plays.ts";

type GuardedNoteProps = {
  readonly guard: (allows: ModalCloseGuard) => () => void;
};

export function GuardedNote(props: GuardedNoteProps) {
  const [text, setText] = createSignal("");
  const [refused, setRefused] = createSignal(false);
  const requestClose = props.guard(() => {
    const allows = text() === "";
    setRefused(!allows);
    return allows;
  });
  return (
    <>
      <TextInput
        label="Message"
        value={text()}
        onInput={(event) => setText(event.currentTarget.value)}
      />
      <p role="status">
        <Show when={refused()}>Send or clear the message first.</Show>
      </p>
      <Group>
        <Button onClick={() => setText("")}>Clear</Button>
        <Button variant="default" onClick={requestClose}>
          Done
        </Button>
      </Group>
    </>
  );
}

export const asksBeforeItCloses = afterOpening(async (dialog) => {
  const inside = within(dialog);
  await userEvent.type(inside.getByRole("textbox", { name: "Message" }), "Happy new year");
  await userEvent.keyboard("{Escape}");
  await waitFor(() =>
    expect(inside.getByRole("status")).toHaveTextContent("Send or clear the message first."),
  );
  await userEvent.click(inside.getByRole("button", { name: "Done" }));
  await expect(dialog).toBeVisible();
  await userEvent.click(inside.getByRole("button", { name: "Clear" }));
  await userEvent.click(inside.getByRole("button", { name: "Done" }));
  await waitFor(() => expect(dialog).not.toBeVisible());
});
