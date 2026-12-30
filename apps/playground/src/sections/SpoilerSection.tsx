import { Button, Spoiler, Stack } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const steps = [
  "Rinse the rice three times, until the water runs clear.",
  "Leave it in fresh water for half an hour, then drain it.",
  "Cook it for twelve minutes, and let it stand for ten more.",
] as const;

const toggles = ["Show two lines", "Short recipe", "No label once open", "Refuse"] as const;

export function SpoilerSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [expanded, setExpanded] = createSignal(false);
  const [notesControl, setNotesControl] = createSignal<HTMLButtonElement>();
  return (
    <section id="spoiler" aria-label="Spoiler">
      <h2>Spoiler</h2>
      <Stack p="md" mih="14rem">
        <Spoiler
          ref={refOf("Spoiler")}
          data-testid="spoiler-recipe"
          maxHeight={has("Show two lines") ? 50 : 24}
          showLabel="Show the whole recipe"
          hideLabel={has("No label once open") ? null : "Show less"}
          expanded={expanded()}
          onExpandedChange={(next) => {
            if (!has("Refuse")) setExpanded(next);
          }}
        >
          <Show when={!has("Short recipe")} fallback={<div>{steps[0]}</div>}>
            <For each={steps}>{(step) => <div>{step}</div>}</For>
          </Show>
        </Spoiler>
        <p>What follows the recipe</p>
      </Stack>
      <Stack p="md">
        <Spoiler
          id="tea-notes"
          data-testid="spoiler-notes"
          maxHeight={24}
          showLabel="More"
          hideLabel="Less"
          showAriaLabel="More notes on tea"
          hideAriaLabel="Less of the notes on tea"
          defaultExpanded
          transitionDuration={0}
          controlRef={(element) => setNotesControl(element)}
        >
          <div>Warm the pot before the leaves go in.</div>
          <div>Pour the last drop, which holds the most taste.</div>
        </Spoiler>
        <Button onClick={() => notesControl()?.focus()}>Go to the control of the notes</Button>
      </Stack>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(SpoilerSection, 515);
