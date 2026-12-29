import { Box, Button, Kbd } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { kbdSectionId } from "#/src/sections/kbd-setups.ts";

export function KbdSection() {
  const [large, setLarge] = createSignal(false);
  const [plain, setPlain] = createSignal(false);
  const size = () => (large() ? "xl" : undefined);
  return (
    <Box component="section" id={kbdSectionId} aria-label="Kbd">
      <h2>Kbd</h2>
      <p>
        Press{" "}
        <Kbd ref={refOf("Kbd")} size={size()} unstyled={plain()}>
          Ctrl
        </Kbd>{" "}
        +{" "}
        <Kbd size={size()} unstyled={plain()}>
          Page Down
        </Kbd>{" "}
        to open the next tab.
      </p>
      <Button onClick={() => setLarge((on) => !on)}>
        {large() ? "Show the default size" : "Show the largest size"}
      </Button>
      <Button onClick={() => setPlain((on) => !on)}>
        {plain() ? "Style the keys" : "Unstyle the keys"}
      </Button>
      <p>
        Kbd.classes.root: <code>{Kbd.classes.root}</code>
      </p>
    </Box>
  );
}

placeOnPage(KbdSection, 502);
