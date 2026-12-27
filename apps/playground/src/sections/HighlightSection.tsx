import { Highlight, Stack, TextInput } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const dishes = [
  "Kuromame, sweet black beans",
  "Datemaki, a sweet rolled omelette",
  "Café-style kurikinton, a sweeter chestnut paste",
] as const;

const toggles = [
  "Teal marks",
  "Bold marks",
  "Whole words only",
  "The same case only",
  "The same accents only",
  "Gradient text",
] as const;

const layoutToggles = [
  "Clamp to one line",
  "Cut at the end",
  "Do not wrap",
  "Inline",
  "Inherit from the box",
  "As a span",
] as const;

export function HighlightSection() {
  const [search, setSearch] = createSignal("sweet");
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const layout = createToggles<(typeof layoutToggles)[number]>([]);
  return (
    <section id="highlight" aria-label="Highlight">
      <h2>Highlight</h2>
      <Stack>
        <TextInput
          label="Find a dish"
          value={search()}
          onInput={(event) => setSearch(event.currentTarget.value)}
        />
        <For each={dishes}>
          {(dish) => (
            <Highlight
              ref={refOf("Highlight")}
              data-dish={dish}
              highlight={search()}
              color={has("Teal marks") ? "teal" : undefined}
              highlightStyles={has("Bold marks") ? { "font-weight": "700" } : undefined}
              wholeWord={has("Whole words only")}
              caseInsensitive={!has("The same case only")}
              accentInsensitive={!has("The same accents only")}
              variant={has("Gradient text") ? "gradient" : undefined}
              gradient={{ from: "red", to: "blue", deg: 90 }}
              size="lg"
            >
              {dish}
            </Highlight>
          )}
        </For>
        <div style={{ width: "14rem", border: "1px solid", font: "italic 1.25rem/2rem serif" }}>
          <Highlight
            data-testid="highlight-terms"
            lineClamp={layout.has("Clamp to one line") ? 1 : undefined}
            truncate={layout.has("Cut at the end")}
            textWrap={layout.has("Do not wrap") ? "nowrap" : undefined}
            inline={layout.has("Inline")}
            inherit={layout.has("Inherit from the box")}
            span={layout.has("As a span")}
            highlight={[
              { text: "sold out", color: "red" },
              { text: "ready", color: "green" },
            ]}
          >
            Datemaki is sold out. Kuromame is ready.
          </Highlight>
        </div>
      </Stack>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <ToggleButtons names={layoutToggles} has={layout.has} flip={layout.flip} />
    </section>
  );
}

placeOnPage(HighlightSection, 502);
