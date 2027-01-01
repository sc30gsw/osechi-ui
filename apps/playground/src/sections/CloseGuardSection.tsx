import { createSignal, Show } from "solid-js";
import {
  Box,
  Button,
  createDrawerCloseGuard,
  createModalCloseGuard,
  Drawer,
  Group,
  Modal,
  TextInput,
} from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";

type NoteProps = {
  readonly saved: string;
  readonly onSave: (text: string) => void;
};

function NoteInModal(props: NoteProps) {
  const [text, setText] = createSignal(() => props.saved);
  const [asks, setAsks] = createSignal(false);
  let answered: ((leaves: boolean) => void) | undefined;
  const requestClose = createModalCloseGuard(
    () =>
      text() === props.saved ||
      new Promise<boolean>((resolve) => {
        answered = resolve;
        setAsks(true);
      }),
  );
  const answer = (leaves: boolean) => {
    setAsks(false);
    answered?.(leaves);
  };
  return (
    <>
      <TextInput
        label="Note"
        value={text()}
        onInput={(event) => setText(event.currentTarget.value)}
      />
      <Group mt="md">
        <Button onClick={() => props.onSave(text())}>Save the note</Button>
        <Button variant="default" onClick={requestClose}>
          Done with the note
        </Button>
      </Group>
      <Modal
        opened={asks()}
        onClose={() => answer(false)}
        label="Leave without saving?"
        size="sm"
        centered
        portalProps={{ id: "close-guard-question", reuseTargetNode: false }}
      >
        <Group>
          <Button onClick={() => answer(false)}>Keep writing</Button>
          <Button variant="default" onClick={() => answer(true)}>
            Leave
          </Button>
        </Group>
      </Modal>
    </>
  );
}

function NoteInDrawer(props: NoteProps) {
  const [text, setText] = createSignal(() => props.saved);
  const [refused, setRefused] = createSignal(false);
  const requestClose = createDrawerCloseGuard(() => {
    const allows = text() === props.saved;
    setRefused(!allows);
    return allows;
  });
  return (
    <>
      <TextInput
        label="Note"
        value={text()}
        onInput={(event) => setText(event.currentTarget.value)}
      />
      <p role="status">
        <Show when={refused()}>Save the note first, then close it.</Show>
      </p>
      <Group>
        <Button
          onClick={() => {
            props.onSave(text());
            setRefused(false);
          }}
        >
          Save the note
        </Button>
        <Button variant="default" onClick={requestClose}>
          Done with the note
        </Button>
      </Group>
    </>
  );
}

export function CloseGuardSection() {
  const [shown, setShown] = createSignal<"modal" | "drawer">();
  const [saved, setSaved] = createSignal("Buy lotus root");
  const close = () => setShown();

  return (
    <Box component="section" id="close-guard" aria-label="Asked before it closes">
      <h2>Asked before it closes</h2>
      <Group>
        <Button onClick={() => setShown("modal")}>Edit in a Modal</Button>
        <Button onClick={() => setShown("drawer")}>Edit in a Drawer</Button>
      </Group>
      <p>
        The app shows {shown() ?? "nothing"} and has saved “{saved()}”.
      </p>
      <Modal
        opened={shown() === "modal"}
        onClose={close}
        label="Edit the note"
        portalProps={{ id: "close-guard-modal", reuseTargetNode: false }}
      >
        <NoteInModal saved={saved()} onSave={(text) => setSaved(text)} />
      </Modal>
      <Drawer
        opened={shown() === "drawer"}
        onClose={close}
        position="right"
        label="Edit the note"
        portalProps={{ id: "close-guard-drawer", reuseTargetNode: false }}
      >
        <NoteInDrawer saved={saved()} onSave={(text) => setSaved(text)} />
      </Drawer>
    </Box>
  );
}

placeOnPage(CloseGuardSection, 199);
