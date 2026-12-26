import { Box, Mark, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

const colors = ["yellow", "teal", "orange.9", "#000080"] as const;

const schemes = ["light", "dark"] as const;

export function MarkSection() {
  const [color, setColor] = createSignal<(typeof colors)[number]>("yellow");
  return (
    <section id="mark" aria-label="Mark">
      <h2>Mark</h2>
      <Stack>
        <p>
          A sentence with <Mark ref={refOf("Mark")}>marked text</Mark> in it.
        </p>
        {schemes.map((scheme) => (
          <Box
            data-osechi-color-scheme={scheme}
            bg="var(--osechi-color-body)"
            c="var(--osechi-color-text)"
            p="md"
          >
            In the {scheme} scheme, <Mark color={color()}>{`${scheme} mark`}</Mark> stands out.
          </Box>
        ))}
      </Stack>
      <div>
        {colors.map((each) => (
          <button
            type="button"
            aria-pressed={color() === each ? "true" : "false"}
            onClick={() => setColor(each)}
          >
            {each}
          </button>
        ))}
      </div>
    </section>
  );
}

placeOnPage(MarkSection, 501);
