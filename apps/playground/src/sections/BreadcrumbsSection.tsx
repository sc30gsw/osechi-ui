import { Breadcrumbs, Button, Link, Text } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const folders = ["Home", "Library", "Data", "2026"] as const;

const toggles = ["Arrows", "Dots", "Wide margins", "All folders"] as const;

type Toggle = (typeof toggles)[number];

function Dot() {
  return (
    <svg width="4" height="4" viewBox="0 0 4 4" fill="currentColor" aria-hidden="true">
      <circle cx="2" cy="2" r="2" />
    </svg>
  );
}

export function BreadcrumbsSection() {
  const [depth, setDepth] = createSignal(2);
  const { has, flip } = createToggles<Toggle>([]);
  const parents = () => folders.slice(0, depth() - 1);
  const separator = () => {
    if (has("Dots")) return () => <Dot />;
    return has("Arrows") ? "→" : undefined;
  };
  return (
    <section id="breadcrumbs" aria-label="Breadcrumbs">
      <h2>Breadcrumbs</h2>
      <Breadcrumbs
        ref={refOf("Breadcrumbs")}
        aria-label="Path"
        separator={separator()}
        separatorMargin={has("Wide margins") ? "md" : undefined}
      >
        <For each={parents()}>
          {(folder, index) => (
            <Link href="#breadcrumbs" onClick={() => setDepth(index() + 1)}>
              {folder}
            </Link>
          )}
        </For>
        <Text span inherit aria-current="page">
          {folders[depth() - 1]}
        </Text>
      </Breadcrumbs>
      <Breadcrumbs aria-label="Short path">
        <Link href="#breadcrumbs">Home</Link>
        <Show
          when={has("All folders")}
          fallback={<Breadcrumbs.Ellipsis ref={refOf("BreadcrumbsEllipsis")} />}
        >
          <Link href="#breadcrumbs">Library</Link>
          <Link href="#breadcrumbs">Data</Link>
        </Show>
        <Text span inherit aria-current="page">
          2026
        </Text>
      </Breadcrumbs>
      <Button
        disabled={depth() === folders.length}
        onClick={() => setDepth((last) => Math.min(last + 1, folders.length))}
      >
        Open the next folder
      </Button>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(BreadcrumbsSection, 48);
