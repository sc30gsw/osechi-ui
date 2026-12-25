import { Box, Stack, Textarea } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { notesLimit, textareaNames, textareaSectionId } from "#/src/sections/textarea-setups.ts";

export function TextareaSection() {
  const [notes, setNotes] = createSignal("");
  return (
    <Box component="section" id={textareaSectionId} aria-label="Textarea">
      <form>
        <Stack>
          <Textarea label={textareaNames.fixed} rootRef={refOf("Textarea")} />
          <Textarea label={textareaNames.autosize} autosize />
          <Textarea label={textareaNames.bounded} autosize minRows={2} maxRows={4} />
          <Textarea
            label={textareaNames.counted}
            autosize
            minRows={2}
            maxlength={notesLimit}
            value={notes()}
            onInput={(event) => setNotes(event.currentTarget.value)}
            bottomSection={`${notes().length}/${notesLimit}`}
          />
          <Textarea
            label={textareaNames.resizable}
            resize="vertical"
            bottomSection="Drag the corner"
          />
        </Stack>
        <button type="reset">Clear the textareas</button>
      </form>
    </Box>
  );
}

placeOnPage(TextareaSection, 132);
