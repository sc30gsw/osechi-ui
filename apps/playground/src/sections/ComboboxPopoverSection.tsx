import { Badge, Button, ComboboxPopover, Group, Stack } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  comboboxPopoverNames,
  comboboxPopoverPortals,
  comboboxPopoverSectionId,
  comboboxPopoverToggles,
  issueLabels,
  rooms,
  roomsButtonId,
} from "#/src/sections/combobox-popover-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const plans = [
  { value: 0, label: "Free" },
  {
    group: "Paid",
    items: [
      { value: 12, label: "Team" },
      { value: 40, label: "Company" },
    ],
  },
];

const roomsForm = "rooms-form";

const inThePortal = (id: string) => ({ width: 260, portalProps: { id, reuseTargetNode: false } });

export function ComboboxPopoverSection() {
  const { has, flip } = createToggles<(typeof comboboxPopoverToggles)[number]>([]);
  const [labels, setLabels] = createSignal<readonly string[]>(["Bug"]);
  const [areRoomsShown, setRoomsShown] = createSignal(false);
  const [room, setRoom] = createSignal("Room 2");
  const [pressed, setPressed] = createSignal("nothing");
  const [asked, setAsked] = createSignal("nothing");
  return (
    <section id={comboboxPopoverSectionId} aria-label="ComboboxPopover">
      <h2>ComboboxPopover</h2>
      <ToggleButtons names={comboboxPopoverToggles} has={has} flip={flip} />
      <form style={{ "max-width": "24rem", "padding-bottom": "18rem" }}>
        <Stack>
          <Group>
            <ComboboxPopover
              multiple
              aria-label={comboboxPopoverNames.labels}
              data={issueLabels}
              value={labels()}
              onChange={(next) => {
                setAsked(next.join(", ") || "no label");
                if (!has("Refuse the labels")) setLabels(next);
              }}
              searchable={!has("Drop the search")}
              searchPlaceholder="Find a label"
              nothingFoundMessage="No label has this name"
              checkIconPosition={has("Tick the labels at the end") ? "right" : "left"}
              withAlignedLabels={has("Line the labels up")}
              name="labels"
              comboboxProps={inThePortal(comboboxPopoverPortals.labels)}
            >
              <ComboboxPopover.Target>
                <Button type="button" variant="outline">
                  Edit the labels
                </Button>
              </ComboboxPopover.Target>
            </ComboboxPopover>
            <For each={labels()}>{(label) => <Badge>{label}</Badge>}</For>
          </Group>
          <p>
            Labels asked for: <output aria-label="Labels asked for">{asked()}</output>
          </p>
          <ComboboxPopover
            data={plans}
            defaultValue={12}
            name="plan"
            allowDeselect={!has("Keep a plan chosen")}
            selectFirstOptionOnDropdownOpen={has("Mark the first plan")}
            renderOption={
              has("Write the plans with a price")
                ? ({ option }) => `${option.label}, $${option.value}`
                : undefined
            }
            aria-label={comboboxPopoverNames.plan}
            comboboxProps={inThePortal(comboboxPopoverPortals.plan)}
          >
            <ComboboxPopover.Target>
              <Button type="button" variant="light">
                Change the plan
              </Button>
            </ComboboxPopover.Target>
          </ComboboxPopover>
          <ComboboxPopover
            multiple
            searchable
            data={rooms}
            defaultValue={["Room 2", "Room 21"]}
            searchValue={room()}
            onSearchChange={(next) => setRoom(next)}
            filter={({ options, search, limit }) =>
              options
                .filter((option) => "label" in option && option.label.startsWith(search))
                .slice(0, limit)
            }
            limit={8}
            dropdownOpened={areRoomsShown()}
            onDropdownOpen={() => setRoomsShown(true)}
            onDropdownClose={() => setRoomsShown(false)}
            onOptionSubmit={(value) => setPressed(value)}
            maxDropdownHeight={140}
            withScrollArea={!has("Let the rooms scroll with the list")}
            scrollAreaProps={{ type: "always" }}
            scrollBehavior="smooth"
            withCheckIcon={has("Tick the rooms")}
            name="rooms"
            form={roomsForm}
            hiddenInputValuesDivider=" and "
            hiddenInputProps={{ title: "The rooms that are sent" }}
            aria-label={comboboxPopoverNames.rooms}
            comboboxProps={inThePortal(comboboxPopoverPortals.rooms)}
          >
            <ComboboxPopover.Target>
              <Button type="button" id={roomsButtonId}>
                Book the rooms
              </Button>
            </ComboboxPopover.Target>
          </ComboboxPopover>
          <p>
            Room pressed: <output aria-label="Room pressed">{pressed()}</output>
          </p>
          <ComboboxPopover
            searchable
            defaultSearchValue="ha"
            data={["Haru", "Natsu", "Aki", "Fuyu"]}
            aria-label={comboboxPopoverNames.reviewer}
            comboboxProps={inThePortal(comboboxPopoverPortals.reviewer)}
          >
            <ComboboxPopover.Target>
              <Button type="button" variant="outline">
                Ask for a review
              </Button>
            </ComboboxPopover.Target>
          </ComboboxPopover>
        </Stack>
      </form>
      <form id={roomsForm} />
    </section>
  );
}

placeOnPage(ComboboxPopoverSection, 136);
