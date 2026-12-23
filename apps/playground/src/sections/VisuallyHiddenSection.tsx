import { Box, Button, Group, VisuallyHidden } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { visuallyHiddenSectionId } from "#/src/sections/visually-hidden-setups.ts";

export function VisuallyHiddenSection() {
  return (
    <Box component="section" id={visuallyHiddenSectionId} aria-label="Visually hidden">
      <Group>
        <Button>
          <span aria-hidden="true">♥</span>
          <VisuallyHidden ref={refOf("VisuallyHidden")}>Like post</VisuallyHidden>
        </Button>
        <Button>
          <span aria-hidden="true">♥</span>
          <VisuallyHidden unstyled>Like post, shown</VisuallyHidden>
        </Button>
      </Group>
      <p>
        VisuallyHidden.classes.root: <code>{VisuallyHidden.classes.root}</code>
      </p>
    </Box>
  );
}

placeOnPage(VisuallyHiddenSection, 45);
