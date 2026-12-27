import { Box, Button, CopyButton } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Stay for 4 seconds", "Link to the drinks"] as const;

type Toggle = (typeof toggles)[number];

export function CopyButtonSection() {
  const { has, flip } = createToggles<Toggle>([]);
  return (
    <section id="copy-button" aria-label="CopyButton">
      <h2>CopyButton</h2>
      <Box mb="md">
        <CopyButton
          value={`https://example.com/${has("Link to the drinks") ? "drinks" : "menu"}`}
          timeout={has("Stay for 4 seconds") ? 4000 : undefined}
        >
          {({ copied, copy }) => (
            <Button color={copied() ? "teal" : undefined} onClick={copy}>
              {copied() ? "Copied" : "Copy link"}
            </Button>
          )}
        </CopyButton>
      </Box>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(CopyButtonSection, 68);
