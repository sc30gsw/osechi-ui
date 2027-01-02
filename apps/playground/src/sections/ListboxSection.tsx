import { Card, Listbox, type ListboxProps, Persona, SimpleGrid, Stack, Text } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const ferries = [
  { value: "morning", label: "Morning ferry" },
  { value: "noon", label: "Noon ferry" },
  { value: "evening", label: "Evening ferry" },
];

const ferrySetups = {
  "Tick on the right": { checkIconPosition: "right" },
  "Leave no room for a tick": { withAlignedLabels: false },
  "Hide the tick": { withCheckIcon: false },
  "Keep one chosen": { allowDeselect: false },
  "Large options": { size: "lg" },
  "Say what is wrong": { error: "This ferry is full" },
  "Only show the ferry": { readOnly: true },
  "Turn the ferries off": { disabled: true },
} as const satisfies Record<string, ListboxProps>;

const stops = [
  { group: "Islands", items: ["Naoshima", "Teshima", { value: "Inujima", disabled: true }] },
  { group: "Mainland", items: ["Takamatsu", "Uno", "Okayama"] },
];

const startsWith = (label: string, text: string) =>
  label.toLowerCase().startsWith(text.toLowerCase());

const stopSetups = {
  "Two stops at most": { maxValues: 2 },
  "A short list": { maxHeight: 160 },
  "Find by the first letters": {
    filter: ({ options, search }) =>
      options
        .map((entry) =>
          "group" in entry
            ? { ...entry, items: entry.items.filter(({ label }) => startsWith(label, search)) }
            : entry,
        )
        .filter((entry) =>
          "group" in entry ? entry.items.length > 0 : startsWith(entry.label, search),
        ),
  },
} as const satisfies Record<string, ListboxProps<string, true>>;

export function ListboxSection() {
  const ferry = createToggles<keyof typeof ferrySetups>([]);
  const stop = createToggles<keyof typeof stopSetups>([]);
  const [chosen, setChosen] = createSignal<string | null>("noon");
  const [visited, setVisited] = createSignal<readonly string[]>(["Uno"]);
  const [sought, setSought] = createSignal("");
  return (
    <section id="listbox" aria-label="Listbox">
      <h2>Listbox</h2>
      <Stack>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Card>
            <Stack>
              <Listbox
                ref={refOf("Listbox")}
                id="ferry"
                label="Ferry"
                description="Choose the one you take"
                data={ferries}
                value={chosen()}
                onChange={(next) => setChosen(next)}
                {...propsOf(ferrySetups, ferry.has)}
              />
              <Text>
                Takes: <output aria-label="Ferry taken">{chosen() ?? "no ferry"}</output>
              </Text>
            </Stack>
          </Card>
          <Card>
            <Stack>
              <Listbox
                label="Stops"
                data={stops}
                multiple
                value={visited()}
                onChange={(next) => setVisited(next)}
                searchable
                searchPlaceholder="Find a stop"
                searchValue={sought()}
                onSearchChange={(text) => setSought(text)}
                nothingFoundMessage="No stop has this name"
                {...propsOf(stopSetups, stop.has)}
              />
              <Text>
                Visits:{" "}
                <output aria-label="Stops visited">{visited().join(", ") || "no stop"}</output>
              </Text>
            </Stack>
          </Card>
        </SimpleGrid>
        <ToggleButtons names={namesOf(ferrySetups)} has={ferry.has} flip={ferry.flip} />
        <ToggleButtons names={namesOf(stopSetups)} has={stop.has} flip={stop.flip} />
        <form id="guides-form">
          <button type="submit">Send the guides</button>
        </form>
        <Card maw={360}>
          <Listbox
            aria-label="Guides"
            data={["Ume Sato", "Matsu Ito", "Take Kato"]}
            multiple
            defaultValue={["Ume Sato"]}
            searchable
            defaultSearchValue="a"
            name="guides"
            form="guides-form"
            hiddenInputValuesDivider=" + "
            hiddenInputProps={{ id: "guides-sent" }}
            wrapperProps={{ title: "The guides of today" }}
            renderOption={({ option, checked }) => (
              <Persona name={option.label} secondaryText={checked ? "Comes along" : "Stays home"} />
            )}
          />
        </Card>
      </Stack>
    </section>
  );
}

placeOnPage(ListboxSection, 135.9);
