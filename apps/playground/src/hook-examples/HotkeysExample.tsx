import { Button, Group, Stack, Text, TextInput } from "@osechi/core";
import { createHotkeys, getHotkeyHandler } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

export function HotkeysExample() {
  const [whileTyping, setWhileTyping] = createSignal(false);
  const [last, setLast] = createSignal("none");
  createHotkeys(
    [
      ["mod+J", () => setLast("search")],
      ["alt+K", () => setLast("keyboard help"), { usePhysicalKeys: true }],
    ],
    () => (whileTyping() ? [] : ["INPUT", "TEXTAREA", "SELECT"]),
    whileTyping,
  );
  const sendFromField = getHotkeyHandler([["mod+Enter", () => setLast("message sent")]]);

  return (
    <Stack gap="sm">
      <Text>
        Ctrl or ⌘ with J opens the search. Alt or ⌥ with the key K opens the keyboard help, on any
        keyboard layout. In the message, Ctrl or ⌘ with Enter sends it.
      </Text>
      <Group>
        <Button
          variant="default"
          aria-pressed={whileTyping() ? "true" : "false"}
          onClick={() => setWhileTyping((current) => !current)}
        >
          Listen while I type too
        </Button>
      </Group>
      <TextInput label="Message" onKeyDown={sendFromField} />
      <div
        contenteditable="plaintext-only"
        role="textbox"
        aria-label="Note"
        style={{ border: "1px solid", padding: "8px" }}
      >
        A note you can edit
      </div>
      <Readout label="Last shortcut" value={last()} />
    </Stack>
  );
}
