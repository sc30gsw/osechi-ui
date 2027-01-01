import { Box, Button, JsonInput, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { jsonInputSectionId, jsonNames, notJsonMessage } from "#/src/sections/json-input-setups.ts";

const splitTags = (text: string) => {
  const tags = text.split(",").map((tag) => tag.trim());
  if (tags.includes("")) throw new Error("A tag is empty.");
  return tags;
};

const joinTags = (tags: unknown) => (tags as string[]).join(", ");

export function JsonInputSection() {
  const [body, setBody] = createSignal("");
  return (
    <Box component="section" id={jsonInputSectionId} aria-label="JsonInput">
      <Stack>
        <JsonInput
          label={jsonNames.checked}
          defaultValue={'{ "scheme": "dark" }'}
          validationError={notJsonMessage}
          rootRef={refOf("JsonInput")}
        />
        <JsonInput
          label={jsonNames.laidOut}
          formatOnBlur
          indentSpaces={4}
          autosize
          minRows={2}
          maxRows={8}
          resize="vertical"
          value={body()}
          onChange={(next) => setBody(next)}
          bottomSection={
            <Button size="xs" variant="subtle" onClick={() => setBody("")}>
              {jsonNames.clear}
            </Button>
          }
          bottomSectionPointerEvents="all"
        />
        <JsonInput
          label={jsonNames.own}
          formatOnBlur
          deserialize={splitTags}
          serialize={joinTags}
        />
      </Stack>
    </Box>
  );
}

placeOnPage(JsonInputSection, 135);
