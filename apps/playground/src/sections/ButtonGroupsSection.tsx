import { Button, Group, IconButton } from "@osechi/core";
import { createCounter } from "@osechi/primitives";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Upright", "Thick borders", "Square corners", "Large"] as const;

type Toggle = (typeof toggles)[number];

export function ButtonGroupsSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const [guests, guestCounter] = createCounter(2, { min: 0, max: 8 });
  const [nights, nightCounter] = createCounter(3, { min: 1, max: 14 });
  const orientation = () => (has("Upright") ? "vertical" : "horizontal");
  const borderWidth = () => (has("Thick borders") ? 4 : undefined);
  const look = () => ({
    variant: "default" as const,
    size: has("Large") ? ("xl" as const) : undefined,
    radius: has("Square corners") ? 0 : undefined,
  });
  return (
    <section id="button-groups" aria-label="Button groups">
      <h2>Button groups</h2>
      <Group mb="md" gap="xl" align="flex-start">
        <Button.Group aria-label="Guests" orientation={orientation()} borderWidth={borderWidth()}>
          <Button {...look()} onClick={guestCounter.decrement}>
            Fewer
          </Button>
          <Button.GroupSection {...look()} miw={80}>
            <output aria-label="Number of guests">{guests()}</output>
          </Button.GroupSection>
          <Button {...look()} onClick={guestCounter.increment}>
            More
          </Button>
        </Button.Group>
        <IconButton.Group
          aria-label="Nights"
          orientation={orientation()}
          borderWidth={borderWidth()}
        >
          <IconButton {...look()} aria-label="One night fewer" onClick={nightCounter.decrement}>
            −
          </IconButton>
          <IconButton.GroupSection
            {...look()}
            miw={has("Upright") ? undefined : 60}
            px={has("Upright") ? 0 : undefined}
          >
            <output aria-label="Number of nights">{nights()}</output>
          </IconButton.GroupSection>
          <IconButton {...look()} aria-label="One night more" onClick={nightCounter.increment}>
            +
          </IconButton>
        </IconButton.Group>
      </Group>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ButtonGroupsSection, 39);
