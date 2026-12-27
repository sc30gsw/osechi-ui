import { Box, ScrollArea, TextInput } from "@osechi/core";
import { createMemo, createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const groceries = [
  "Apples",
  "Bananas",
  "Bread",
  "Butter",
  "Carrots",
  "Cheese",
  "Chicken",
  "Coffee",
  "Cucumbers",
  "Eggs",
  "Milk",
  "Onions",
  "Oranges",
  "Pasta",
  "Potatoes",
  "Rice",
  "Spinach",
  "Tea",
  "Tomatoes",
  "Yogurt",
];

const listId = "grocery-list";
const optionId = (index: number) => `grocery-${index}`;

export function ScrollAreaSearchSection() {
  const [query, setQuery] = createSignal("");
  const [active, setActive] = createSignal(-1);
  const [chosen, setChosen] = createSignal("nothing yet");
  let viewport: HTMLElement | undefined;
  const found = createMemo(() =>
    groceries.filter((name) => name.toLowerCase().includes(query().trim().toLowerCase())),
  );
  const moveTo = (index: number) => {
    if (index < 0 || index >= found().length) return;
    setActive(index);
    viewport?.querySelectorAll("[role=option]")[index]?.scrollIntoView({ block: "nearest" });
  };
  return (
    <section id="scroll-area-search" aria-label="ScrollArea search">
      <h2>Search a ScrollArea with the keyboard</h2>
      <TextInput
        label="Search groceries"
        w={320}
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={active() < 0 ? undefined : optionId(active())}
        value={query()}
        onInput={(event) => {
          setQuery(event.currentTarget.value);
          setActive(-1);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") setChosen((before) => found()[active()] ?? before);
          const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
          if (step === undefined) return;
          event.preventDefault();
          moveTo(active() + step);
        }}
      />
      <ScrollArea.Autosize
        mah={150}
        w={320}
        my="sm"
        bg="surface"
        bdrs="xl"
        type="always"
        viewportRef={(element) => (viewport = element)}
        viewportProps={{ role: "listbox", id: listId, "aria-label": "Groceries" }}
      >
        <For each={found()}>
          {(name, index) => (
            <Box
              role="option"
              id={optionId(index())}
              aria-selected={index() === active() ? "true" : "false"}
              px="md"
              py={5}
              bg={index() === active() ? "surface-tertiary" : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setActive(index());
                setChosen(name);
              }}
            >
              {name}
            </Box>
          )}
        </For>
      </ScrollArea.Autosize>
      <p>
        Chosen: <output aria-label="Chosen grocery">{chosen()}</output>
      </p>
    </section>
  );
}

placeOnPage(ScrollAreaSearchSection, 67);
