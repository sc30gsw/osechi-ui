import { Button, TableOfContents } from "@osechi/core";
import { dynamic } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Filled",
  "Light",
  "Plain",
  "Red",
  "White text",
  "Large",
  "Square",
  "No guideline",
  "Wide steps",
  "Fewer steps",
  "Own text",
  "Serving",
] as const;

type Toggle = (typeof toggles)[number];

const recipe = [
  { depth: 1, value: "Sushi rice", id: "toc-rice" },
  { depth: 2, value: "Wash the rice", id: "toc-wash" },
  { depth: 3, value: "How often", id: "toc-often" },
  { depth: 2, value: "Season the rice", id: "toc-season" },
];

const serving = { depth: 2, value: "Serve the rice", id: "toc-serve" };
const stickyTop = 96;

export function TableOfContentsSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const [readAgain, setReadAgain] = createSignal<() => void>();
  const variant = () =>
    has("Filled") ? "filled" : has("Light") ? "light" : has("Plain") ? "none" : undefined;
  return (
    <section id="table-of-contents" aria-label="TableOfContents">
      <h2>TableOfContents</h2>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <Button onClick={() => readAgain()?.()}>Read again</Button>
      <div
        style={{
          display: "grid",
          "grid-template-columns": "minmax(0, 14rem) minmax(8rem, 1fr)",
          gap: "2rem",
          "margin-top": "1rem",
        }}
      >
        <nav
          aria-label="On this page"
          style={{ position: "sticky", top: `${stickyTop}px`, "align-self": "start" }}
        >
          <TableOfContents
            ref={refOf("TableOfContents")}
            initialData={recipe}
            scrollSpyOptions={{
              selector: "#toc-recipe :is(h3, h4, h5)",
              getDepth: (heading) => Number(heading.localName.slice(1)) - 2,
              offset: stickyTop,
            }}
            reinitializeRef={(reinitialize) => setReadAgain(() => reinitialize)}
            variant={variant()}
            color={has("Red") ? "red" : undefined}
            autoContrast={has("White text") ? false : undefined}
            size={has("Large") ? "xl" : undefined}
            radius={has("Square") ? 0 : undefined}
            withGuideline={!has("No guideline")}
            depthOffset={has("Wide steps") ? 40 : undefined}
            minDepthToOffset={has("Fewer steps") ? 2 : undefined}
            getControlProps={
              has("Own text")
                ? ({ active, data }) => ({
                    component: "a",
                    href: `#${data.id}`,
                    children: active ? `${data.value}, now` : data.value,
                  })
                : undefined
            }
          />
        </nav>
        <div id="toc-recipe" style={{ "padding-bottom": "100vh" }}>
          <For each={recipe}>
            {(heading) => <Step depth={heading.depth} id={heading.id} value={heading.value} />}
          </For>
          <Show when={has("Serving")}>
            <Step {...serving} />
          </Show>
        </div>
      </div>
    </section>
  );
}

function Step(props: { depth: number; value: string; id: string }) {
  const style = { "scroll-margin-top": `${stickyTop}px`, margin: 0 };
  const Heading = dynamic(() => `h${props.depth + 2}`);
  return (
    <div style={{ "min-height": "14rem" }}>
      <Heading id={props.id} style={style}>
        {props.value}
      </Heading>
      <p>Take your time over this part.</p>
    </div>
  );
}

placeOnPage(TableOfContentsSection, 51);
