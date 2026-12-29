import { Button, Chip, Group, Stack } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  chipClasses,
  chipSides,
  chipExtras,
  chipLooks,
  chipMeals,
  chipNames,
  chipSectionId,
  chipTitles,
} from "#/src/sections/chip-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function ChipSection() {
  const { has, flip } = createToggles<(typeof chipLooks)[number]>([]);
  const [meal, setMeal] = createSignal<string>(chipMeals[0]);
  const [askedMeal, setAskedMeal] = createSignal("nothing");
  const [askedPlan, setAskedPlan] = createSignal("nothing");
  const [extras, setExtras] = createSignal<string[]>([chipExtras[1]]);
  const variant = () => {
    if (has("Draw the chips with a line")) return "outline";
    return has("Draw the chips lightly") ? "light" : "filled";
  };
  const size = () => (has("Enlarge the chips") ? "xl" : "sm");
  return (
    <section id={chipSectionId} aria-label="Chip">
      <h2>Chip</h2>
      <form>
        <Stack>
          <Group>
            <Chip
              rootRef={refOf("Chip")}
              defaultChecked
              variant={variant()}
              color={has("Colour the chips olive") ? "olive" : undefined}
              autoContrast={!has("Keep the olive text white")}
              size={size()}
              radius={has("Square the chips") ? 0 : undefined}
              icon={has("Mark the chips with a star") ? "★" : undefined}
              readOnly={has("Lock the seat chip")}
              disabled={has("Disable the seat chip")}
              wrapperProps={{ title: chipTitles.seat }}
            >
              {chipNames.seat}
            </Chip>
            <Chip checked={false} onChange={(next) => setAskedPlan(next ? "on" : "off")}>
              {chipNames.held}
            </Chip>
          </Group>
          <Group>
            <Chip.Group
              ref={refOf("ChipGroup")}
              aria-label={chipNames.meals}
              name="meal"
              value={meal()}
              onChange={(next) => {
                setAskedMeal(next);
                if (!has("Refuse the meal")) setMeal(next);
              }}
            >
              <For each={chipMeals}>
                {(each) => (
                  <Chip value={each} size={size()} variant={variant()}>
                    {each}
                  </Chip>
                )}
              </For>
            </Chip.Group>
          </Group>
          <p>
            Asked for: <output aria-label="Meal asked for">{askedMeal()}</output>
          </p>
          <Group>
            <Chip.Group
              aria-label={chipNames.extras}
              multiple
              value={extras()}
              onChange={(next) => setExtras(next)}
            >
              <For each={chipExtras}>
                {(each) => (
                  <Chip value={each} size={size()} variant={variant()}>
                    {each}
                  </Chip>
                )}
              </For>
            </Chip.Group>
          </Group>
          <Group>
            <Chip.Group aria-label={chipNames.classes} defaultValue={chipClasses[1]}>
              <For each={chipClasses}>{(each) => <Chip value={each}>{each}</Chip>}</For>
            </Chip.Group>
            <For each={chipSides}>
              {(side, index) => (
                <Chip type="radio" name="side" value={side} defaultChecked={index() === 0}>
                  {side}
                </Chip>
              )}
            </For>
          </Group>
          <p>
            Asked of the plan: <output aria-label="Asked of the plan">{askedPlan()}</output>
          </p>
          <p>
            Bringing: <output aria-label="Things brought">{extras().join(", ")}</output>
          </p>
          <Button type="reset">Bring the seat chip back</Button>
        </Stack>
      </form>
      <ToggleButtons names={chipLooks} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ChipSection, 141);
