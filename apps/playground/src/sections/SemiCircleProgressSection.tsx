import { SemiCircleProgress } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  semiCircleProgressSectionId,
  type SemiCircleProgressToggle,
  semiCircleProgressToggles,
} from "#/src/sections/semi-circle-progress-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function SemiCircleProgressSection() {
  const { has, flip } = createToggles<SemiCircleProgressToggle>([]);
  const used = () => (has("Empty at 0") ? 0 : has("Fill 80%") ? 80 : 40);
  return (
    <section id={semiCircleProgressSectionId} aria-label="SemiCircleProgress">
      <h2>SemiCircleProgress</h2>
      <SemiCircleProgress
        ref={refOf("SemiCircleProgress")}
        aria-label={has("Decoration only") ? undefined : "Storage used"}
        withAria={!has("Decoration only")}
        value={used()}
        label={`${used()}%`}
        orientation={has("Hang down") ? "down" : "up"}
        fillDirection={has("Fill from the right") ? "right-to-left" : "left-to-right"}
        labelPosition={has("Label in the middle") ? "center" : "bottom"}
        thickness={has("Thick stroke") ? 28 : undefined}
        size={has("Larger") ? 280 : undefined}
        filledSegmentColor={has("Own colours") ? "rgb(192, 38, 38)" : undefined}
        emptySegmentColor={has("Own colours") ? "rgb(250, 214, 165)" : undefined}
        transitionDuration={has("Move for 800 ms") ? 800 : undefined}
      />
      <ToggleButtons names={semiCircleProgressToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(SemiCircleProgressSection, 56);
