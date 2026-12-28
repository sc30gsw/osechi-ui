import { createScroller, createScrollIntoView, createScrollSpy } from "@osechi/primitives";
import { createSignal, For } from "solid-js";
import { ScrollSpyExample } from "#/src/hook-examples/ScrollSpyExample.tsx";
import { placeOnPage } from "#/src/section-order.ts";

const parts = ["Prepare", "Cook", "Serve"];
const rowHeight = 32;
const alignments = ["start", "center", "end"] as const;

function numbers(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1);
}

function CardStrip() {
  const [draggable, setDraggable] = createSignal(true);
  const [rightToLeft, setRightToLeft] = createSignal(false);
  const [cards, setCards] = createSignal(12);
  const [opened, setOpened] = createSignal<string[]>([]);
  const scroller = createScroller({ draggable });

  return (
    <div role="group" aria-label="createScroller">
      <label>
        <input
          type="checkbox"
          checked={draggable()}
          onChange={(event) => setDraggable(event.currentTarget.checked)}
        />
        draggable
      </label>
      <label>
        <input
          type="checkbox"
          checked={rightToLeft()}
          onChange={(event) => setRightToLeft(event.currentTarget.checked)}
        />
        right to left
      </label>
      <button type="button" onClick={() => setCards((count) => (count === 12 ? 2 : 12))}>
        Show 2 or 12 cards
      </button>
      <div>
        <button type="button" disabled={!scroller.canScrollStart()} onClick={scroller.scrollStart}>
          Back
        </button>
        <button type="button" disabled={!scroller.canScrollEnd()} onClick={scroller.scrollEnd}>
          Next
        </button>
      </div>
      <div
        ref={scroller.ref}
        {...scroller.dragHandlers}
        class="region"
        data-testid="scroller-strip"
        dir={rightToLeft() ? "rtl" : "ltr"}
        style={{
          display: "flex",
          gap: "8px",
          width: "480px",
          "max-width": "100%",
          "box-sizing": "border-box",
          overflow: "auto",
          cursor: scroller.isDragging() ? "grabbing" : "grab",
        }}
      >
        <For each={numbers(cards())}>
          {(card) => (
            <button
              type="button"
              style={{ flex: "none", width: "120px", height: "72px", cursor: "inherit" }}
              onClick={() => setOpened((names) => [...names, `Card ${card}`])}
            >
              Card {card}
            </button>
          )}
        </For>
      </div>
      <p>
        Dragging: <output data-testid="scroller-dragging">{String(scroller.isDragging())}</output>
      </p>
      <p>
        Cards opened: <output data-testid="scroller-opened">{opened().join(", ") || "none"}</output>
      </p>
    </div>
  );
}

function PartsList() {
  const [shown, setShown] = createSignal(parts);
  const spy = createScrollSpy({ selector: "[data-scroll-spy-part]", offset: 200 });

  return (
    <div role="group" aria-label="createScrollSpy" style={{ display: "flex", gap: "24px" }}>
      <nav
        aria-label="Parts"
        style={{ position: "sticky", top: "120px", "align-self": "start", width: "160px" }}
      >
        <For each={spy.data()}>
          {(part, index) => (
            <button
              type="button"
              aria-current={spy.active() === index() ? "location" : undefined}
              style={{
                display: "block",
                width: "100%",
                "font-weight": spy.active() === index() ? "bold" : "normal",
              }}
              onClick={() => part.getNode().scrollIntoView({ block: "center" })}
            >
              {spy.active() === index() ? "▶ " : ""}
              {part.value}
            </button>
          )}
        </For>
        <button type="button" onClick={() => setShown([...parts, "Store"])}>
          Add a part
        </button>
        <button type="button" onClick={spy.reinitialize}>
          Read the parts again
        </button>
      </nav>
      <div style={{ flex: "1", "padding-bottom": "480px" }}>
        <For each={shown()}>
          {(part) => (
            <div class="region" style={{ height: "360px", "box-sizing": "border-box" }}>
              <h3 data-scroll-spy-part>{part}</h3>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

function RowList() {
  const [cancelable, setCancelable] = createSignal(true);
  const [ended, setEnded] = createSignal("no scroll yet");
  const { scrollableRef, targetRef, scrollIntoView, cancel, scrolling } = createScrollIntoView({
    duration: 1000,
    cancelable,
    onScrollFinish: () => setEnded("it reached the row"),
    onScrollCancel: () => setEnded("the user stopped it"),
  });

  return (
    <div role="group" aria-label="createScrollIntoView">
      <label>
        <input
          type="checkbox"
          checked={cancelable()}
          onChange={(event) => setCancelable(event.currentTarget.checked)}
        />
        cancelable
      </label>
      <div>
        <For each={alignments}>
          {(alignment) => (
            <button type="button" onClick={() => scrollIntoView({ alignment })}>
              Row 30 at the {alignment}
            </button>
          )}
        </For>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
      <div
        ref={scrollableRef}
        class="region"
        role="region"
        aria-label="Rows"
        tabindex="0"
        style={{ height: "260px", overflow: "auto", padding: "0" }}
      >
        <For each={numbers(60)}>
          {(row) => (
            <div
              ref={row === 30 ? targetRef : undefined}
              class={{ danger: row === 30 }}
              style={{ height: `${rowHeight}px` }}
            >
              Row {row}
            </div>
          )}
        </For>
      </div>
      <p>
        Scrolling: <output data-testid="scroll-into-view-scrolling">{String(scrolling())}</output>
      </p>
      <p>
        Last scroll: <output data-testid="scroll-into-view-ended">{ended()}</output>
      </p>
    </div>
  );
}

export function ScrollHooksSection() {
  return (
    <section id="scroll-hooks" aria-labelledby="scroll-hooks-heading">
      <h2 id="scroll-hooks-heading">Scroll hooks</h2>
      <CardStrip />
      <RowList />
      <PartsList />
      <div role="group" aria-label="createScrollSpy with scrollHost">
        <ScrollSpyExample />
      </div>
    </section>
  );
}

placeOnPage(ScrollHooksSection, 410);
