import { Stack, TextInput } from "@osechi/core";
import { createInputState, createPrevious } from "@osechi/primitives";
import { Readout } from "#/src/Readout.tsx";

export function PreviousExample() {
  const [text, onTextInput] = createInputState("");
  const previous = createPrevious(text);

  return (
    <Stack gap="sm">
      <TextInput label="Type something" value={text()} onInput={onTextInput} />
      <Readout label="Now" value={text()} />
      <Readout label="Before the last change" value={previous() ?? "no earlier text"} />
    </Stack>
  );
}
