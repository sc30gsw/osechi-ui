import { Box, createDelayedHover, createHovered, createMatches } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const dishes = ["Kuromame", "Datemaki", "Kazunoko"];

export function CoreHooksSection() {
  const columns = createMatches({ base: 1, sm: 2, "1000px": 3, lg: 4 });
  const [hasDelays, setHasDelays] = createSignal(true);
  const [opened, setOpened] = createSignal(false);
  const { openDropdown, closeDropdown } = createDelayedHover({
    open: () => setOpened(true),
    close: () => setOpened(false),
    openDelay: () => (hasDelays() ? 500 : 0),
    closeDelay: () => (hasDelays() ? 1000 : 0),
  });
  const [hovered, { setHovered, resetHovered }] = createHovered();

  return (
    <Box component="section" id="core-hooks" aria-labelledby="core-hooks-heading">
      <h2 id="core-hooks-heading">Core hooks</h2>
      <div role="group" aria-label="createMatches">
        <p>
          Columns at this width: <output data-testid="core-hooks-columns">{columns()}</output>
        </p>
        <div style={{ display: "grid", "grid-template-columns": `repeat(${columns()}, 1fr)` }}>
          <For each={["One", "Two", "Three", "Four"]}>
            {(name) => (
              <Box bd="1px solid gray" p="xs">
                {name}
              </Box>
            )}
          </For>
        </div>
      </div>
      <div role="group" aria-label="createDelayedHover">
        <label>
          <input
            type="checkbox"
            checked={hasDelays()}
            onChange={(event) => setHasDelays(event.currentTarget.checked)}
          />
          Open after 500 ms and close after 1000 ms
        </label>
        <div>
          <button
            type="button"
            aria-expanded={opened() ? "true" : "false"}
            onMouseEnter={openDropdown}
            onMouseLeave={closeDropdown}
            onFocus={openDropdown}
            onBlur={closeDropdown}
          >
            Opening hours
          </button>
          <Show when={opened()}>
            <p data-testid="core-hooks-hours">Every day from 10 to 18</p>
          </Show>
        </div>
      </div>
      <div role="group" aria-label="createHovered">
        <ul onMouseLeave={resetHovered}>
          <For each={dishes}>
            {(dish, index) => (
              <Box
                component="li"
                onMouseEnter={() => setHovered(index())}
                fw={hovered() === index() ? 700 : 400}
              >
                {dish}
              </Box>
            )}
          </For>
        </ul>
        <p>
          Hovered index: <output data-testid="core-hooks-hovered">{hovered()}</output>
        </p>
      </div>
    </Box>
  );
}

placeOnPage(CoreHooksSection, 410);
