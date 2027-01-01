import { Group, Pagination } from "@osechi/core";
import { createPagination } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Edges",
  "No arrows",
  "No numbers",
  "Two siblings",
  "Two boundaries",
  "Start at 5",
  "One page",
  "Hide one page",
  "Off",
  "Large",
  "Square",
  "Wide gap",
  "Yellow",
  "White text",
  "Own icons",
  "Names in Japanese",
  "Links",
  "Narrow",
  "Own label",
  "Right to left",
] as const;

type Toggle = (typeof toggles)[number];

const japaneseNames = {
  first: "最初のページ",
  previous: "前のページ",
  next: "次のページ",
  last: "最後のページ",
} as const;

type Has = (toggle: Toggle) => boolean;

const iconsOf = (has: Has) => (glyph: string) => (has("Own icons") ? glyph : undefined);

function ComposedPaginations(props: { readonly has: Has }) {
  const [composed, setComposed] = createSignal(1);
  const icon = iconsOf((toggle) => props.has(toggle));
  return (
    <>
      <Pagination.Root
        ref={refOf("PaginationRoot")}
        aria-label="Steps"
        total={3}
        value={composed()}
        onChange={(page) => setComposed(page)}
        layout="responsive"
        w={360}
      >
        <Group gap={4}>
          <Pagination.First
            ref={refOf("PaginationFirst")}
            icon={icon("«")}
            disabled={props.has("Off") || undefined}
          />
          <Pagination.Previous ref={refOf("PaginationPrevious")} />
          <Pagination.Items ref={refOf("PaginationItems")} />
          <Pagination.Label
            ref={refOf("PaginationLabel")}
            formatLabel={
              props.has("Own label")
                ? ({ page: current, totalPages }) => `${current} / ${totalPages}`
                : undefined
            }
          />
          <Pagination.Next ref={refOf("PaginationNext")} />
          <Pagination.Last ref={refOf("PaginationLast")} />
          <Pagination.Dots ref={refOf("PaginationDots")} icon={icon("…")} />
          <Pagination.Control
            ref={refOf("PaginationControl")}
            withPadding
            disabled={props.has("Off")}
            active={composed() === 3}
            onClick={() => setComposed(3)}
          >
            Finish
          </Pagination.Control>
        </Group>
      </Pagination.Root>
      <Pagination.Root
        aria-label="Albums"
        total={20}
        defaultValue={10}
        getItemProps={(page) => ({ children: <b>{page}</b> })}
      >
        <Group gap={4}>
          <Pagination.Items dotsIcon={icon("…")} />
        </Group>
      </Pagination.Root>
    </>
  );
}

export function PaginationSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const [page, setPage] = createSignal(1);
  const [heard, setHeard] = createSignal("nothing");
  const total = () => (has("One page") ? 1 : 20);
  const shared = createPagination({ total: 3, initialPage: 2 });
  const icon = iconsOf(has);
  return (
    <section id="pagination" aria-label="Pagination">
      <h2>Pagination</h2>
      <Pagination
        ref={refOf("Pagination")}
        aria-label="Search results"
        dir={has("Right to left") ? "rtl" : "ltr"}
        total={total()}
        value={has("One page") ? 1 : has("Start at 5") ? Math.max(page(), 5) : page()}
        onChange={(page) => setPage(page)}
        startValue={has("Start at 5") ? 5 : undefined}
        withEdges={has("Edges")}
        withControls={!has("No arrows")}
        withPages={!has("No numbers")}
        siblings={has("Two siblings") ? 2 : undefined}
        boundaries={has("Two boundaries") ? 2 : undefined}
        hideWithOnePage={has("Hide one page")}
        disabled={has("Off")}
        size={has("Large") ? "xl" : undefined}
        radius={has("Square") ? 0 : undefined}
        gap={has("Wide gap") ? "md" : undefined}
        color={has("Yellow") ? "yellow" : undefined}
        autoContrast={!has("White text")}
        firstIcon={icon("«")}
        previousIcon={icon("‹")}
        nextIcon={icon("›")}
        lastIcon={icon("»")}
        dotsIcon={icon("…")}
        getItemProps={(number) => (has("Links") ? { component: "a", href: `#page-${number}` } : {})}
        getControlProps={(control) =>
          has("Names in Japanese") ? { "aria-label": japaneseNames[control] } : {}
        }
        layout={has("Narrow") ? "responsive" : undefined}
        formatLabel={
          has("Own label")
            ? ({ page: current, totalPages }) => `${current} / ${totalPages}`
            : undefined
        }
        w={has("Narrow") ? 320 : undefined}
        onFirstPage={() => setHeard("first")}
        onPreviousPage={() => setHeard("previous")}
        onNextPage={() => setHeard("next")}
        onLastPage={() => setHeard("last")}
      />
      <p>
        Page {page()}, last arrow: {heard()}
      </p>
      <Pagination controller={shared} aria-label="Chapters" />
      <p>Chapter {shared.active()}</p>
      <ComposedPaginations has={has} />
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(PaginationSection, 48);
