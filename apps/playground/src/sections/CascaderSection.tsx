import { Cascader, type CascaderOption, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  cascaderNames,
  cascaderPortals,
  cascaderSectionId,
  cascaderToggles,
} from "#/src/sections/cascader-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const areas: readonly CascaderOption[] = [
  {
    value: "kanto",
    label: "Kanto",
    children: [
      {
        value: "tokyo",
        label: "Tokyo-to",
        children: [
          { value: "shibuya", label: "Shibuya" },
          { value: "ueno", label: "Ueno" },
        ],
      },
      {
        value: "kanagawa",
        label: "Kanagawa",
        children: [{ value: "yokohama", label: "Yokohama" }],
      },
    ],
  },
  {
    value: "kansai",
    label: "Kansai-chiho",
    children: [
      { value: "kobe", label: "Kobe" },
      { value: "wakayama", label: "Wakayama", disabled: true },
    ],
  },
  { value: "abroad", label: "Abroad" },
];

const shelves: readonly CascaderOption[] = [
  {
    value: "books",
    label: "Books",
    children: [
      { value: "novels", label: "Novels" },
      { value: "maps", label: "Maps" },
    ],
  },
  { value: "music", label: "Music", children: [{ value: "scores", label: "Scores" }] },
];

const departments: readonly CascaderOption[] = [
  { value: "design", children: [{ value: "web" }, { value: "print" }] },
  { value: "sales" },
];

const inThePortal = (id: string) => ({ portalProps: { id, reuseTargetNode: false } });

export function CascaderSection() {
  const { has, flip } = createToggles<(typeof cascaderToggles)[number]>([]);
  const [area, setArea] = createSignal<readonly string[] | null>(["kanto", "tokyo", "shibuya"]);
  const [shelf, setShelf] = createSignal("");
  const [asked, setAsked] = createSignal("nothing yet");
  return (
    <section id={cascaderSectionId} aria-label="Cascader">
      <h2>Cascader</h2>
      <ToggleButtons names={cascaderToggles} has={has} flip={flip} />
      <form style={{ "max-width": "24rem", "padding-bottom": "18rem" }}>
        <Stack>
          <Cascader
            rootRef={refOf("Cascader")}
            label={cascaderNames.live}
            description="Each column narrows the one before it"
            data={areas}
            value={area()}
            onChange={(path) => {
              setAsked(path?.join(", ") ?? "no area");
              if (!has("Refuse the area")) setArea(path);
            }}
            changeOnSelect={has("Choose any level")}
            closeOnSelect={has("Close once chosen")}
            allowDeselect={!has("Keep the area chosen")}
            expandTrigger={has("Open columns on hover") ? "hover" : "click"}
            maxDisplayedLevels={has("Show two columns at most") ? 2 : 3}
            clearable={has("Let the area be cleared")}
            clearButtonProps={{ title: "Clear the area" }}
            withColumns={!has("Show whole paths")}
            columnWidth={140}
            safeAreaPolygon={{ buffer: 8 }}
            previousLevelsControlLabel="Show previous levels"
            nextLevelsControlLabel="Show next levels"
            comboboxProps={inThePortal(cascaderPortals.live)}
          />
          <p>
            Area asked for: <output aria-label="Area asked for">{asked()}</output>
          </p>
          <Cascader
            searchable
            label={cascaderNames.search}
            data={shelves}
            separator=">"
            searchValue={shelf()}
            onSearchChange={(text) => setShelf(text)}
            filter={(query, path) =>
              path.some(({ value }) => value.includes(query.trim().toLowerCase()))
            }
            renderSearchOption={(_query, path) =>
              path.map(({ label }, level) => [level > 0 ? " > " : "", label])
            }
            chevronColor="blue"
            nothingFoundMessage="No shelf has this name"
            comboboxProps={inThePortal(cascaderPortals.search)}
          />
          <Cascader
            label={cascaderNames.form}
            name="department"
            hiddenInputProps={{ id: "department-path" }}
            checkIconPosition="left"
            data={departments}
            defaultValue={["design", "web"]}
            formatValue={({ value }) => value.toReversed().join(" in ")}
            renderOption={({ value }) => value.toUpperCase()}
            comboboxProps={inThePortal(cascaderPortals.form)}
          />
          <Cascader
            searchable
            label={cascaderNames.started}
            data={departments}
            defaultSearchValue="sal"
            withCheckIcon={false}
          />
        </Stack>
      </form>
    </section>
  );
}

placeOnPage(CascaderSection, 137);
