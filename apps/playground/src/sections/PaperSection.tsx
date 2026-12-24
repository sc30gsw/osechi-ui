import { Paper } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Shadow", "Border", "Square corners"] as const;

type Toggle = (typeof toggles)[number];

export function PaperSection() {
  const { has, flip } = createToggles<Toggle>([]);
  return (
    <section id="paper" aria-label="Paper">
      <h2>Paper</h2>
      <Paper
        ref={refOf("Paper")}
        data-testid="paper-live"
        shadow={has("Shadow") ? "md" : undefined}
        radius={has("Square corners") ? 0 : undefined}
        withBorder={has("Border")}
        maw="24rem"
        my="lg"
        p="lg"
      >
        Your order is on its way.
        <Paper component="a" href="#paper" data-testid="paper-link" p="md">
          See your order
        </Paper>
      </Paper>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(PaperSection, 62);
