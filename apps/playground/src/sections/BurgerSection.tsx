import { Burger, Collapse } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Left arrow",
  "Extra large",
  "Thin lines",
  "Red lines",
  "Turn slowly",
  "Even pace",
] as const;

type Toggle = (typeof toggles)[number];

export function BurgerSection() {
  const [opened, setOpened] = createSignal(false);
  const { has, flip } = createToggles<Toggle>([]);
  return (
    <section id="burger" aria-label="Burger">
      <h2>Burger</h2>
      <Burger
        ref={refOf("Burger")}
        aria-label="Site menu"
        opened={opened()}
        onClick={() => setOpened((was) => !was)}
        closedState={has("Left arrow") ? "leftArrow" : undefined}
        size={has("Extra large") ? "xl" : undefined}
        lineSize={has("Thin lines") ? 1 : undefined}
        color={has("Red lines") ? "red" : undefined}
        transitionDuration={has("Turn slowly") ? 1000 : undefined}
        transitionTimingFunction={has("Even pace") ? "linear" : undefined}
      />
      <Collapse expanded={opened()}>
        <p>Home, Products and Contact</p>
      </Collapse>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(BurgerSection, 46);
