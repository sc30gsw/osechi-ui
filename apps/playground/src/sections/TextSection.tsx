import { Text } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { textSectionId, textToggles, type TextToggle } from "#/src/sections/text-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function TextSection() {
  const { has, flip } = createToggles<TextToggle>([]);
  const truncate = () => (has("Cut at the start") ? "start" : has("Cut at the end"));
  return (
    <section id={textSectionId} aria-label="Text">
      <h2>Text</h2>
      <div
        style={{
          width: "20rem",
          padding: "0.75rem",
          border: "1px solid",
          font: "italic 700 1.375rem/2.5rem Georgia, serif",
        }}
      >
        <Text
          ref={refOf("Text")}
          data-testid="text-live"
          size={has("Size xl") ? "xl" : undefined}
          truncate={truncate()}
          lineClamp={has("Clamp to two lines") ? 2 : undefined}
          inline={has("Inline")}
          inherit={has("Inherit from the box")}
          variant={has("Gradient") ? "gradient" : undefined}
          gradient={{ from: "red", to: "blue", deg: 90 }}
          textWrap={has("Balance the lines") ? "balance" : undefined}
          span={has("As a span")}
        >
          Osechi is served in stacked boxes at the New Year, and each dish in them stands for a wish
          for the year to come.
        </Text>
      </div>
      <ToggleButtons names={textToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(TextSection, 11);
