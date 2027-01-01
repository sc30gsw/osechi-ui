import { CustomParts } from "#/src/custom-parts.tsx";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Locked"] as const;

export function CustomPartsSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  return (
    <section id="custom-parts" aria-label="Custom parts">
      <h2>Custom parts</h2>
      <CustomParts locked={has("Locked")} />
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(CustomPartsSection, 530);
