import { Blockquote, Box } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  blockquoteSectionId,
  blockquoteText,
  blockquoteToggles,
} from "#/src/sections/blockquote-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function BlockquoteSection() {
  const { has, flip } = createToggles<(typeof blockquoteToggles)[number]>(["Icon", "Source"]);
  return (
    <Box component="section" id={blockquoteSectionId} aria-label="Blockquote">
      <Blockquote
        ref={refOf("Blockquote")}
        maw={320}
        mb="md"
        icon={has("Icon") ? "❝" : undefined}
        iconPosition={has("Icon on top") ? "top" : has("Icon on the line") ? "line" : undefined}
        iconSize={has("Large icon") ? 48 : undefined}
        color={has("Red") ? "red" : undefined}
        cite={has("Source") ? "A cook in Kyoto" : undefined}
        textWrap={has("Balanced lines") ? "balance" : undefined}
        unstyled={has("Unstyled")}
      >
        {blockquoteText}
      </Blockquote>
      <ToggleButtons names={blockquoteToggles} has={has} flip={flip} />
    </Box>
  );
}

placeOnPage(BlockquoteSection, 504);
