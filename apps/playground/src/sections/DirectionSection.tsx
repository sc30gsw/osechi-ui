import { Box, Button, createDirection, TextInput } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";

export function DirectionSection() {
  const { dir, toggleDirection } = createDirection();
  return (
    <Box component="section" id="direction" aria-label="Direction">
      <h2>Direction</h2>
      <p>
        The page is <output data-testid="direction-shown">{dir()}</output>. The toggle writes the
        other direction on the page's root, and every section mirrors.
      </p>
      <Button aria-pressed={dir() === "rtl" ? "true" : "false"} onClick={() => toggleDirection()}>
        Right to left
      </Button>
      <Button
        data-testid="direction-sections"
        leftSection={<span data-testid="direction-start">Start</span>}
        rightSection={<span data-testid="direction-end">End</span>}
      >
        Sections
      </Button>
      <TextInput label="Mirrored field" leftSection="@" />
    </Box>
  );
}

placeOnPage(DirectionSection, 380);
