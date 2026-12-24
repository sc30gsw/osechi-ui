import { OsechiProvider, Title } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  themedHeadings,
  titleSectionId,
  titleToggles,
  type TitleToggle,
} from "#/src/sections/title-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function TitleSection() {
  const { has, flip } = createToggles<TitleToggle>([]);
  const size = () => (has("Size h4") ? "h4" : has("Size 48") ? 48 : undefined);
  return (
    <section id={titleSectionId} aria-label="Title">
      <h2>Title</h2>
      <OsechiProvider
        cssVariablesSelector={`#${titleSectionId}`}
        theme={has("Theme the headings") ? { headings: themedHeadings } : undefined}
      >
        <div style={{ width: "26rem", padding: "0.75rem", border: "1px solid" }}>
          <Title
            ref={refOf("Title")}
            data-testid="title-live"
            order={has("Order 3") ? 3 : undefined}
            size={size()}
            lineClamp={has("Clamp to one line") ? 1 : undefined}
            textWrap={has("Balance the lines") ? "balance" : undefined}
          >
            Dishes for the New Year, each a wish for the year to come
          </Title>
        </div>
      </OsechiProvider>
      <ToggleButtons names={titleToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(TitleSection, 12);
